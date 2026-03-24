import { FastifyInstance } from 'fastify'
import { prisma } from '../db/prisma.js'
import { cache } from '../db/redis.js'
import { lookupMojangByUsername } from '../services/mojang.js'
import { audit } from '../services/audit.js'
import { requireAdmin, requireOwner } from '../middleware/auth.js'
import { JwtPayload } from '../types/index.js'

export async function whitelistRoutes(app: FastifyInstance) {

  // GET /whitelist
  // Lista todos los jugadores (admin y owner)
  app.get('/whitelist', { preHandler: [requireAdmin] }, async (req, reply) => {
    const cached = await cache.get<unknown[]>('whitelist:all')
    if (cached) return reply.send({ ok: true, data: cached })

    const players = await prisma.user.findMany({
      where: { role: 'player', active: true },
      select: {
        id: true,
        minecraftUuid: true,
        minecraftUsername: true,
        role: true,
        active: true,
        lastLogin: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    await cache.set('whitelist:all', players, 30)
    return reply.send({ ok: true, data: players })
  })

  // GET /whitelist/lookup?username=Steve
  // Busca un jugador en Mojang antes de agregarlo (admin y owner)
  app.get<{ Querystring: { username: string } }>(
    '/whitelist/lookup',
    { preHandler: [requireAdmin] },
    async (req, reply) => {
      const { username } = req.query
      if (!username?.trim()) {
        return reply.code(400).send({ ok: false, error: 'Falta el username' })
      }

      const cacheKey = `mojang:lookup:${username.toLowerCase()}`
      const cached = await cache.get(cacheKey)
      if (cached) return reply.send({ ok: true, data: cached })

      const profile = await lookupMojangByUsername(username)
      if (!profile) {
        return reply.code(404).send({
          ok: false,
          error: `"${username}" no existe en Mojang`,
          code: 'PLAYER_NOT_FOUND',
        })
      }

      // ¿Ya está en la whitelist?
      const existing = await prisma.user.findUnique({
        where: { minecraftUuid: profile.uuid },
        select: { role: true, active: true },
      })

      const result = {
        ...profile,
        alreadyWhitelisted: !!existing,
        currentRole: existing?.role ?? null,
      }

      await cache.set(cacheKey, result, 300) // 5 minutos
      return reply.send({ ok: true, data: result })
    }
  )

  // POST /whitelist
  // Agregar jugador a la whitelist (admin y owner)
  app.post<{ Body: { username: string } }>(
    '/whitelist',
    {
      preHandler: [requireAdmin],
      schema: {
        body: {
          type: 'object',
          required: ['username'],
          properties: { username: { type: 'string', minLength: 3, maxLength: 16 } },
        },
      },
    },
    async (req, reply) => {
      const actor = req.user as JwtPayload
      const { username } = req.body

      const profile = await lookupMojangByUsername(username)
      if (!profile) {
        return reply.code(404).send({
          ok: false,
          error: `"${username}" no existe en Mojang`,
          code: 'PLAYER_NOT_FOUND',
        })
      }

      // Upsert: si ya existe, reactivar; si no, crear
      const user = await prisma.user.upsert({
        where: { minecraftUuid: profile.uuid },
        update: { active: true, minecraftUsername: profile.username },
        create: {
          // microsoftId se llena en el primer login del jugador
          microsoftId: `pending_${profile.uuid}`,
          minecraftUuid: profile.uuid,
          minecraftUsername: profile.username,
          role: 'player',
          active: true,
        },
      })

      await cache.del('whitelist:all')
      await audit({
        actorId: actor.sub,
        action: 'whitelist.add',
        payload: { targetUuid: profile.uuid, targetUsername: profile.username },
        ipAddress: req.ip,
      })

      return reply.code(201).send({ ok: true, data: user })
    }
  )

  // DELETE /whitelist/:uuid
  // Remover jugador de la whitelist (admin y owner)
  // Los admins no pueden remover a otros admins — solo el owner puede
  app.delete<{ Params: { uuid: string } }>(
    '/whitelist/:uuid',
    { preHandler: [requireAdmin] },
    async (req, reply) => {
      const actor = req.user as JwtPayload
      const { uuid } = req.params

      const target = await prisma.user.findUnique({
        where: { minecraftUuid: uuid },
      })

      if (!target) {
        return reply.code(404).send({ ok: false, error: 'Jugador no encontrado' })
      }

      // Un admin no puede remover a otro admin u owner
      if (
        actor.role === 'admin' &&
        (target.role === 'admin' || target.role === 'owner')
      ) {
        return reply.code(403).send({
          ok: false,
          error: 'No puedes remover a un admin. Solo el owner puede.',
          code: 'INSUFFICIENT_ROLE',
        })
      }

      await prisma.user.update({
        where: { id: target.id },
        data: { active: false },
      })

      await cache.del('whitelist:all')
      await audit({
        actorId: actor.sub,
        action: 'whitelist.remove',
        payload: { targetUuid: uuid, targetUsername: target.minecraftUsername },
        ipAddress: req.ip,
      })

      return reply.send({ ok: true, data: { message: `${target.minecraftUsername} removido de la whitelist` } })
    }
  )

  // ── ADMIN MANAGEMENT (solo owner) ────────────────────────────────

  // GET /whitelist/admins — lista admins (solo owner)
  app.get('/whitelist/admins', { preHandler: [requireOwner] }, async (req, reply) => {
    const admins = await prisma.user.findMany({
      where: { role: 'admin', active: true },
      select: {
        id: true,
        minecraftUuid: true,
        minecraftUsername: true,
        lastLogin: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    })
    return reply.send({ ok: true, data: admins })
  })

  // POST /whitelist/admins — promover jugador a admin (solo owner)
  app.post<{ Body: { username: string } }>(
    '/whitelist/admins',
    {
      preHandler: [requireOwner],
      schema: {
        body: {
          type: 'object',
          required: ['username'],
          properties: { username: { type: 'string' } },
        },
      },
    },
    async (req, reply) => {
      const actor = req.user as JwtPayload
      const { username } = req.body

      const target = await prisma.user.findFirst({
        where: { minecraftUsername: { equals: username, mode: 'insensitive' }, active: true },
      })

      if (!target) {
        return reply.code(404).send({
          ok: false,
          error: `"${username}" no está en la whitelist. Agrégalo primero.`,
        })
      }

      if (target.role === 'owner') {
        return reply.code(400).send({ ok: false, error: 'No puedes modificar al owner' })
      }

      const updated = await prisma.user.update({
        where: { id: target.id },
        data: { role: 'admin' },
      })

      await cache.del('whitelist:all')
      await audit({
        actorId: actor.sub,
        action: 'admin.promoted',
        payload: { targetId: target.id, targetUsername: username },
        ipAddress: req.ip,
      })

      return reply.send({ ok: true, data: updated })
    }
  )

  // DELETE /whitelist/admins/:uuid — degradar admin a player (solo owner)
  app.delete<{ Params: { uuid: string } }>(
    '/whitelist/admins/:uuid',
    { preHandler: [requireOwner] },
    async (req, reply) => {
      const actor = req.user as JwtPayload
      const { uuid } = req.params

      const target = await prisma.user.findUnique({ where: { minecraftUuid: uuid } })
      if (!target || target.role === 'owner') {
        return reply.code(404).send({ ok: false, error: 'Admin no encontrado' })
      }

      await prisma.user.update({
        where: { id: target.id },
        data: { role: 'player' },
      })

      await cache.del('whitelist:all')
      await audit({
        actorId: actor.sub,
        action: 'admin.demoted',
        payload: { targetId: target.id, targetUsername: target.minecraftUsername },
        ipAddress: req.ip,
      })

      return reply.send({ ok: true, data: { message: `${target.minecraftUsername} degradado a jugador` } })
    }
  )
}
