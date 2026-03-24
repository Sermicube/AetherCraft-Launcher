import axios from 'axios'
import {
  MicrosoftTokenResponse,
  XboxLiveResponse,
  MinecraftAuthResponse,
  MinecraftProfile,
} from '../types/index.js'

const MS_TOKEN_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token'
const XBL_URL = 'https://user.auth.xboxlive.com/user/authenticate'
const XSTS_URL = 'https://xsts.auth.xboxlive.com/xsts/authorize'
const MC_AUTH_URL = 'https://api.minecraftservices.com/authentication/login_with_xbox'
const MC_PROFILE_URL = 'https://api.minecraftservices.com/minecraft/profile'

// ── 1. Intercambiar authorization_code por MS access token ────────
export async function exchangeCodeForTokens(code: string): Promise<MicrosoftTokenResponse> {
  const params = new URLSearchParams({
    client_id: process.env.MS_CLIENT_ID!,
    // client_secret: process.env.MS_CLIENT_SECRET!,  ← quitar esta línea
    code,
    grant_type: 'authorization_code',
    redirect_uri: process.env.MS_REDIRECT_URI!,
    scope: 'XboxLive.signin offline_access',
  })

  console.log('[OAuth] Enviando a Microsoft:', {
    client_id: process.env.MS_CLIENT_ID,
    redirect_uri: process.env.MS_REDIRECT_URI,
    code_length: code.length,
  })

  try {
    const { data } = await axios.post<MicrosoftTokenResponse>(MS_TOKEN_URL, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    return data
  } catch (err: any) {
    console.error('[OAuth] Error de Microsoft:', err.response?.data)
    throw err
  }
}

// ── 2. MS token → Xbox Live token ────────────────────────────────
async function getXboxLiveToken(msAccessToken: string): Promise<{ token: string; uhs: string }> {
  const { data } = await axios.post<XboxLiveResponse>(XBL_URL, {
    Properties: {
      AuthMethod: 'RPS',
      SiteName: 'user.auth.xboxlive.com',
      RpsTicket: `d=${msAccessToken}`,
    },
    RelyingParty: 'http://auth.xboxlive.com',
    TokenType: 'JWT',
  })

  return {
    token: data.Token,
    uhs: data.DisplayClaims.xui[0].uhs,
  }
}

// ── 3. Xbox Live token → XSTS token ──────────────────────────────
async function getXSTSToken(xblToken: string): Promise<string> {
  try {
    const { data } = await axios.post<XboxLiveResponse>(XSTS_URL, {
      Properties: {
        SandboxId: 'RETAIL',
        UserTokens: [xblToken],
      },
      RelyingParty: 'rp://api.minecraftservices.com/',
      TokenType: 'JWT',
    })
    return data.Token
  } catch (err: any) {
    console.error('[XSTS] Error:', err.response?.data)
    throw err
  }
}

// ── 4. XSTS → Minecraft access token ─────────────────────────────
async function getMinecraftToken(xstsToken: string, uhs: string): Promise<string> {
  try {
    const { data } = await axios.post<MinecraftAuthResponse>(MC_AUTH_URL, {
      identityToken: `XBL3.0 x=${uhs};${xstsToken}`,
    })
    return data.access_token
  } catch (err: any) {
    console.error('[MC Auth] Error:', err.response?.data)
    throw err
  }
}

// ── 5. Minecraft token → perfil del jugador ───────────────────────
async function getMinecraftProfile(mcToken: string): Promise<MinecraftProfile> {
  const { data } = await axios.get<MinecraftProfile>(MC_PROFILE_URL, {
    headers: { Authorization: `Bearer ${mcToken}` },
  })

  return data
}

// ── Flujo completo: code → perfil de Minecraft ────────────────────
export async function getMojangProfileFromCode(code: string): Promise<{
  minecraftUuid: string
  minecraftUsername: string
  skinUrl: string | null
}> {
   console.log('[Chain] 1. Intercambiando code por MS token...')
  const msTokens = await exchangeCodeForTokens(code)
  console.log('[Chain] 2. Obteniendo Xbox Live token...')
  const { token: xblToken, uhs } = await getXboxLiveToken(msTokens.access_token)
  console.log('[Chain] 3. Obteniendo XSTS token...')
  const xstsToken = await getXSTSToken(xblToken)
  console.log('[Chain] 4. Obteniendo Minecraft token...')
  const mcToken = await getMinecraftToken(xstsToken, uhs)
  console.log('[Chain] 5. Obteniendo perfil Minecraft...')
  const profile = await getMinecraftProfile(mcToken)
  console.log('[Chain] Perfil obtenido:', profile.name)
  // UUID con guiones para consistencia
  const raw = profile.id
  const uuid = [
    raw.slice(0, 8),
    raw.slice(8, 12),
    raw.slice(12, 16),
    raw.slice(16, 20),
    raw.slice(20),
  ].join('-')

  const skinUrl = profile.skins?.find((s) => s.state === 'ACTIVE')?.url ?? null

  return {
    minecraftUuid: uuid,
    minecraftUsername: profile.name,
    skinUrl,
  }
}

// ── Lookup por username (para whitelist del admin) ─────────────────
export async function lookupMojangByUsername(username: string): Promise<{
  uuid: string
  username: string
} | null> {
  try {
    const { data } = await axios.get<{ id: string; name: string }>(
      `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(username)}`
    )

    const raw = data.id
    const uuid = [
      raw.slice(0, 8),
      raw.slice(8, 12),
      raw.slice(12, 16),
      raw.slice(16, 20),
      raw.slice(20),
    ].join('-')

    return { uuid, username: data.name }
  } catch {
    return null
  }
}

// ── URL de autorización de Microsoft (se abre en el OS) ───────────
export function getMicrosoftAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.MS_CLIENT_ID!,
    response_type: 'code',
    redirect_uri: process.env.MS_REDIRECT_URI!,
    scope: 'XboxLive.signin offline_access',
    state,
    prompt: 'select_account',
  })

  const url = `https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize?${params}`
  console.log('[OAuth URL]', url)
  return url
}
