import { Role } from '@prisma/client'

// ── JWT Payload ───────────────────────────────────────────────────
export interface JwtPayload {
  sub: string          // user.id (UUID)
  role: Role
  minecraftUuid: string
  minecraftUsername: string
  iat?: number
  exp?: number
}

// ── Fastify type augmentation ─────────────────────────────────────
declare module 'fastify' {
  interface FastifyRequest {
    user?: JwtPayload
  }
}

// ── Microsoft OAuth responses ─────────────────────────────────────
export interface MicrosoftTokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  scope: string
}

export interface XboxLiveResponse {
  Token: string
  DisplayClaims: {
    xui: Array<{ uhs: string }>
  }
}

export interface MinecraftAuthResponse {
  access_token: string
  token_type: string
  expires_in: number
}

export interface MinecraftProfile {
  id: string         // UUID sin guiones
  name: string       // Username
  skins: Array<{
    id: string
    state: string
    url: string
    variant: string
  }>
}

// ── Mojang API ────────────────────────────────────────────────────
export interface MojangProfile {
  id: string
  name: string
}

// ── API Response wrappers ─────────────────────────────────────────
export interface ApiSuccess<T> {
  ok: true
  data: T
}

export interface ApiError {
  ok: false
  error: string
  code?: string
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError

// ── File upload ───────────────────────────────────────────────────
export interface UploadedFile {
  id: string
  filename: string
  type: string
  sizeBytes: number
  checksum: string
  downloadUrl: string
  createdAt: Date
}
