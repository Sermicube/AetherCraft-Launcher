import { FastifyRequest, FastifyReply } from 'fastify'
import { Role } from '@prisma/client'
import { JwtPayload } from '../types/index.js'

// ── Verifica que el request tenga JWT válido ──────────────────────
export async function authenticate(
  req: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    await req.jwtVerify()
  } catch {
    reply.code(401).send({ ok: false, error: 'Token inválido o expirado' })
  }
}

// ── Fábrica de middleware por rol mínimo requerido ────────────────
export function requireRole(...roles: Role[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    await authenticate(req, reply)
    if (reply.sent) return

    const payload = req.user as JwtPayload
    if (!roles.includes(payload.role)) {
      reply.code(403).send({
        ok: false,
        error: 'No tienes permisos para esta acción',
        code: 'FORBIDDEN',
      })
    }
  }
}

// ── Shortcuts listos para usar en rutas ──────────────────────────
export const requireAdmin = requireRole('admin', 'owner')
export const requireOwner = requireRole('owner')
export const requirePlayer = requireRole('player', 'admin', 'owner')
