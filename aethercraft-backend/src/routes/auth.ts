import { FastifyInstance } from 'fastify'
import crypto from 'crypto'
import { prisma } from '../db/prisma.js'
import { cache } from '../db/redis.js'
import { getMicrosoftAuthUrl, getMojangProfileFromCode } from '../services/mojang.js'
import { audit } from '../services/audit.js'

export async function authRoutes(app: FastifyInstance) {

  console.log('Auth plugin loaded, registering routes...')
  // GET /auth/url
  // El launcher pide la URL de Microsoft para abrir en el navegador del OS
  app.get('/auth/url', async (req, reply) => {
    console.log('HIT /auth/url')
    const state = crypto.randomBytes(16).toString('hex')

    // Guardamos el state en Redis 10 minutos para prevenir CSRF
    await cache.set(`oauth:state:${state}`, true, 600)

    const url = getMicrosoftAuthUrl(state)
    return reply.send({ ok: true, data: { url, state } })
  })

  // POST /auth/callback
  // El launcher manda el code que recibió de Microsoft
  app.post<{
    Body: { code: string; state: string }
  }>('/auth/callback', {
    schema: {
      body: {
        type: 'object',
        required: ['code', 'state'],
        properties: {
          code: { type: 'string' },
          state: { type: 'string' },
        },
      },
    },
  }, async (req, reply) => {
    const { code, state } = req.body
    console.log('[Callback] code length:', code?.length, 'state:', state?.slice(0, 8))
    const ip = req.ip

    // Verificar state (anti-CSRF)
    const validState = await cache.get(`oauth:state:${state}`)
    if (!validState) {
      return reply.code(400).send({ ok: false, error: 'Estado OAuth inválido o expirado' })
    }
    await cache.del(`oauth:state:${state}`)

    // Flujo completo MS → Xbox → Mojang
    let minecraftProfile: { minecraftUuid: string; minecraftUsername: string; skinUrl: string | null }
    try {
      minecraftProfile = await getMojangProfileFromCode(code)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error desconocido'
      console.error('[Auth] OAuth chain failed:', message)
      return reply.code(401).send({
        ok: false,
        error: 'No se pudo verificar tu cuenta de Minecraft',
        code: 'MOJANG_AUTH_FAILED',
      })
    }

    const { minecraftUuid, minecraftUsername } = minecraftProfile

    // ¿Existe el usuario en la BD?
    let user = await prisma.user.findUnique({
      where: { minecraftUuid },
    })

    // Si no existe → no está en la whitelist
    if (!user) {
      await audit({
        actorId: 'system',
        action: 'user.login_denied',
        payload: { minecraftUuid, minecraftUsername },
        ipAddress: ip,
      })

      return reply.code(403).send({
        ok: false,
        error: `"${minecraftUsername}" no está en la whitelist del servidor`,
        code: 'NOT_WHITELISTED',
      })
    }

    // Si existe pero está desactivado
    if (!user.active) {
      return reply.code(403).send({
        ok: false,
        error: 'Tu cuenta ha sido suspendida. Contacta al administrador.',
        code: 'ACCOUNT_DISABLED',
      })
    }

    // Actualizar username (puede haber cambiado en Mojang)
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        minecraftUsername,
        lastLogin: new Date(),
      },
    })

    // Generar JWT firmado
    const token = app.jwt.sign({
      sub: user.id,
      role: user.role,
      minecraftUuid: user.minecraftUuid!,
      minecraftUsername: user.minecraftUsername!,
    })

    // Guardar hash de sesión en BD
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    await prisma.session.create({
      data: {
        userId: user.id,
        jwtTokenHash: tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    })

    await audit({
      actorId: user.id,
      action: 'user.login',
      payload: { minecraftUsername, role: user.role },
      ipAddress: ip,
    })

    return reply.send({
      ok: true,
      data: {
        token,
        profile: {
          id: user.id,
          minecraftUuid: user.minecraftUuid,
          minecraftUsername: user.minecraftUsername,
          role: user.role,
          skinUrl: minecraftProfile.skinUrl,
        },
      },
    })
  })

  // POST /auth/logout
  app.post('/auth/logout', {
    preHandler: [async (req, reply) => {
      try { await req.jwtVerify() } catch { reply.code(401).send({ ok: false, error: 'No autenticado' }) }
    }],
  }, async (req, reply) => {
    const payload = req.user as { sub: string }
    await prisma.session.deleteMany({ where: { userId: payload.sub } })
    return reply.send({ ok: true, data: { message: 'Sesión cerrada' } })
  })

  // ── DEV LOGIN — solo en desarrollo, sin OAuth ─────────────────────
  if (process.env.ENABLE_DEV_LOGIN === 'true') {
    app.post<{ Body: { minecraftUsername: string; minecraftUuid: string } }>(
      '/dev-login',
      async (req, reply) => {
        const { minecraftUsername, minecraftUuid } = req.body

        let user = await prisma.user.findUnique({
          where: { minecraftUuid },
        })

        if (!user) {
          return reply.code(403).send({
            ok: false,
            error: `"${minecraftUsername}" no está en la whitelist`,
            code: 'NOT_WHITELISTED',
          })
        }

        if (!user.active) {
          return reply.code(403).send({
            ok: false,
            error: 'Tu cuenta ha sido suspendida.',
            code: 'ACCOUNT_DISABLED',
          })
        }

        user = await prisma.user.update({
          where: { id: user.id },
          data: { lastLogin: new Date() },
        })

        const token = app.jwt.sign({
          sub: user.id,
          role: user.role,
          minecraftUuid: user.minecraftUuid!,
          minecraftUsername: user.minecraftUsername!,
        })

        return reply.send({
          ok: true,
          data: {
            token,
            profile: {
              id: user.id,
              minecraftUuid: user.minecraftUuid,
              minecraftUsername: user.minecraftUsername,
              role: user.role,
              skinUrl: `https://crafatar.com/avatars/${user.minecraftUuid}`,
            },
          },
        })
      }
    )
  }
}
