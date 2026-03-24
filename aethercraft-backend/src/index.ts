import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'

import { authRoutes } from './routes/auth.js'
import { whitelistRoutes } from './routes/whitelist.js'
import { filesRoutes } from './routes/files.js'
import { serverRoutes } from './routes/server.js'

const app = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
    transport: process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
})

async function bootstrap() {
  // ── Plugins ───────────────────────────────────────────────────
  await app.register(cors, {
    origin: process.env.NODE_ENV === 'production'
      ? false           // El launcher es una app de escritorio, no un browser
      : true,
    credentials: true,
  })

  await app.register(jwt, {
    secret: process.env.JWT_SECRET!,
    sign: { expiresIn: process.env.JWT_EXPIRES_IN ?? '24h' },
  })

  await app.register(multipart, {
    limits: { fileSize: 128 * 1024 * 1024 }, // 128 MB
  })

  await app.register(rateLimit, {
    max: 60,
    timeWindow: '1 minute',
    // Más estricto para el endpoint de auth
    keyGenerator: (req) => req.ip,
  })

  // ── Health check ──────────────────────────────────────────────
  app.get('/health', async () => ({
    ok: true,
    data: {
      status: 'healthy',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    },
  }))

  // ── Rutas ─────────────────────────────────────────────────────
  await app.register(authRoutes,      { prefix: '/auth' })
  await app.register(whitelistRoutes, { prefix: '/whitelist' })
  await app.register(filesRoutes,     { prefix: '/files' })
  await app.register(serverRoutes,    { prefix: '/server' })


  // ── Error handler global ──────────────────────────────────────
  app.setErrorHandler((error, req, reply) => {
    app.log.error(error)

    if (error.validation) {
      return reply.code(400).send({
        ok: false,
        error: 'Datos inválidos',
        details: error.validation,
      })
    }

    if (error.statusCode === 429) {
      return reply.code(429).send({
        ok: false,
        error: 'Demasiadas solicitudes. Espera un momento.',
      })
    }

    return reply.code(error.statusCode ?? 500).send({
      ok: false,
      error: process.env.NODE_ENV === 'production'
        ? 'Error interno del servidor'
        : error.message,
    })
  })

  // ── Start ─────────────────────────────────────────────────────
  const port = Number(process.env.PORT ?? 3000)
  await app.listen({ port, host: '0.0.0.0' })
  console.log(`\n🚀 AetherCraft Backend corriendo en http://0.0.0.0:${port}\n`)
}

bootstrap().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
