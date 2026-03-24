import { prisma } from '../db/prisma.js'

type AuditAction =
  | 'user.login'
  | 'user.login_denied'
  | 'whitelist.add'
  | 'whitelist.remove'
  | 'admin.promoted'
  | 'admin.demoted'
  | 'file.upload'
  | 'file.delete'
  | 'server.connect'

export async function audit(params: {
  actorId: string
  action: AuditAction
  payload?: Record<string, unknown>
  ipAddress?: string
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        payload: params.payload ?? {},
        ipAddress: params.ipAddress,
      },
    })
  } catch (err) {
    // No dejar que un fallo de auditoría rompa el flujo principal
    console.error('[Audit] Failed to write log:', err)
  }
}
