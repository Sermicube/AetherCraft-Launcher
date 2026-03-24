import { FastifyInstance } from 'fastify'
import crypto from 'crypto'
import { prisma } from '../db/prisma.js'
import { cache } from '../db/redis.js'
import { uploadFile, deleteFile, getPublicUrl, buildS3Key } from '../services/storage.js'
import { audit } from '../services/audit.js'
import { requireAdmin, requirePlayer } from '../middleware/auth.js'
import { JwtPayload } from '../types/index.js'
import { FileType } from '@prisma/client'

const ALLOWED_TYPES: Record<string, FileType> = {
  '.jar':  'mod',
  '.zip':  'pack',
  '.json': 'config',
  '.patch': 'patch',
}

const MAX_SIZE_BYTES = 128 * 1024 * 1024 // 128 MB

export async function filesRoutes(app: FastifyInstance) {

  // GET /files
  // Lista todos los archivos activos con checksum — lo usa el launcher para saber qué descargar
  app.get('/files', { preHandler: [requirePlayer] }, async (req, reply) => {
    const cached = await cache.get('files:manifest')
    if (cached) return reply.send({ ok: true, data: cached })

    const files = await prisma.serverFile.findMany({
      where: { active: true },
      select: {
        id: true,
        filename: true,
        type: true,
        s3Key: true,
        sizeBytes: true,
        checksum: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const manifest = files.map((f) => ({
      ...f,
      sizeBytes: Number(f.sizeBytes),
      downloadUrl: getPublicUrl(f.s3Key),
    }))

    await cache.set('files:manifest', manifest, 60)
    return reply.send({ ok: true, data: manifest })
  })

  // POST /files
  // Sube un nuevo archivo (admin y owner)
  app.post('/files', { preHandler: [requireAdmin] }, async (req, reply) => {
    const actor = req.user as JwtPayload
    const data = await req.file()

    if (!data) {
      return reply.code(400).send({ ok: false, error: 'No se recibió ningún archivo' })
    }

    // Validar extensión
    const ext = '.' + data.filename.split('.').pop()?.toLowerCase()
    const fileType = ALLOWED_TYPES[ext]
    if (!fileType) {
      return reply.code(400).send({
        ok: false,
        error: `Tipo de archivo no permitido: ${ext}. Usa .jar, .zip, .json o .patch`,
      })
    }

    // Leer buffer completo
    const buffer = await data.toBuffer()

    if (buffer.byteLength > MAX_SIZE_BYTES) {
      return reply.code(413).send({ ok: false, error: 'El archivo supera el límite de 128 MB' })
    }

    const checksum = crypto.createHash('sha256').update(buffer).digest('hex')
    const s3Key = buildS3Key({ type: fileType, filename: data.filename })

    await uploadFile({
      key: s3Key,
      buffer,
      contentType: data.mimetype,
      metadata: { uploader: actor.minecraftUsername, filename: data.filename },
    })

    const file = await prisma.serverFile.create({
      data: {
        filename: data.filename,
        type: fileType,
        s3Key,
        sizeBytes: buffer.byteLength,
        checksum,
        uploadedById: actor.sub,
      },
    })

    await cache.del('files:manifest')
    await audit({
      actorId: actor.sub,
      action: 'file.upload',
      payload: { filename: data.filename, type: fileType, size: buffer.byteLength },
      ipAddress: req.ip,
    })

    return reply.code(201).send({
      ok: true,
      data: {
        ...file,
        sizeBytes: Number(file.sizeBytes),
        downloadUrl: getPublicUrl(s3Key),
      },
    })
  })

  // DELETE /files/:id
  // Desactiva un archivo (admin y owner)
  app.delete<{ Params: { id: string } }>(
    '/files/:id',
    { preHandler: [requireAdmin] },
    async (req, reply) => {
      const actor = req.user as JwtPayload
      const { id } = req.params

      const file = await prisma.serverFile.findUnique({ where: { id } })
      if (!file) {
        return reply.code(404).send({ ok: false, error: 'Archivo no encontrado' })
      }

      // Desactivar en BD (no borrar de S3 para tener historial)
      await prisma.serverFile.update({
        where: { id },
        data: { active: false },
      })

      await cache.del('files:manifest')
      await audit({
        actorId: actor.sub,
        action: 'file.delete',
        payload: { fileId: id, filename: file.filename },
        ipAddress: req.ip,
      })

      return reply.send({ ok: true, data: { message: `${file.filename} desactivado` } })
    }
  )
}
