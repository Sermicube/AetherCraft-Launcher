import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import crypto from 'crypto'

export const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.S3_ENDPOINT!,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },
})

const BUCKET = process.env.S3_BUCKET_NAME!
const PUBLIC_URL = process.env.S3_PUBLIC_URL!

// ── Subir archivo al bucket ───────────────────────────────────────
export async function uploadFile(params: {
  key: string
  buffer: Buffer
  contentType: string
  metadata?: Record<string, string>
}): Promise<{ key: string; checksum: string }> {
  const checksum = crypto
    .createHash('sha256')
    .update(params.buffer)
    .digest('hex')

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: params.key,
      Body: params.buffer,
      ContentType: params.contentType,
      ChecksumSHA256: checksum,
      Metadata: {
        ...params.metadata,
        checksum,
      },
    })
  )

  return { key: params.key, checksum }
}

// ── Eliminar archivo del bucket ───────────────────────────────────
export async function deleteFile(key: string): Promise<void> {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    })
  )
}

// ── URL pública permanente ────────────────────────────────────────
export function getPublicUrl(key: string): string {
  return `${PUBLIC_URL}/${key}`
}

// ── URL firmada temporal (para descargas privadas) ────────────────
export async function getSignedDownloadUrl(
  key: string,
  expiresInSeconds = 3600
): Promise<string> {
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key })
  return getSignedUrl(s3, command, { expiresIn: expiresInSeconds })
}

// ── Genera una clave S3 organizada ────────────────────────────────
export function buildS3Key(params: {
  type: string
  filename: string
}): string {
  const timestamp = Date.now()
  const safe = params.filename.replace(/[^a-zA-Z0-9._-]/g, '_')
  return `${params.type}/${timestamp}_${safe}`
}
