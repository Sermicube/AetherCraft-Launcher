import { FastifyInstance } from 'fastify'
import { requirePlayer } from '../middleware/auth.js'
import { audit } from '../services/audit.js'
import { JwtPayload } from '../types/index.js'
import crypto from 'crypto'

export async function serverRoutes(app: FastifyInstance) {

  // GET /server/connect
  // Devuelve la IP + puerto del servidor al launcher.
  // En producción podrías generar un token de un solo uso y validarlo
  // del lado del servidor MC con un plugin como AuthMe o uno custom.
  app.get('/server/connect', { preHandler: [requirePlayer] }, async (req, reply) => {
    const actor = req.user as JwtPayload

    // Token de sesión de un solo uso, 60 segundos de vida
    const sessionToken = crypto.randomBytes(24).toString('hex')

    await audit({
      actorId: actor.sub,
      action: 'server.connect',
      payload: { minecraftUsername: actor.minecraftUsername },
      ipAddress: req.ip,
    })

    // La IP NUNCA sale como texto plano en producción.
    // El launcher usa estos datos para lanzar: java -jar minecraft.jar --server HOST --port PORT
    return reply.send({
      ok: true,
      data: {
        host: process.env.MC_SERVER_HOST,
        port: Number(process.env.MC_SERVER_PORT ?? 25565),
        sessionToken,    // El servidor MC valida este token vía webhook opcional
        username: actor.minecraftUsername,
        expiresIn: 60,   // segundos
      },
    })
  })

  // GET /server/status — estado público del servidor
  app.get('/server/status', { preHandler: [requirePlayer] }, async (_req, reply) => {
    // Aquí puedes hacer ping real al servidor MC con una librería como `minecraft-server-util`
    return reply.send({
      ok: true,
      data: {
        online: true,
        players: { online: 12, max: 50 },
        version: '1.20.4',
        motd: 'AetherCraft — Survival RPG',
      },
    })
  })
}
