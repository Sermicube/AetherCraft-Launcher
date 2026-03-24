/// <reference types="vite/client" />
import axios from 'axios'

const BACKEND = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:3000'

export const api = axios.create({
  baseURL: BACKEND,
  timeout: 15000,
})

// Inyectar JWT en cada request automáticamente
api.interceptors.request.use(async (config) => {
  const token = await window.electron.store.get('jwt')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Si el token expiró, limpiar sesión
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      await window.electron.store.delete('jwt')
      await window.electron.store.delete('profile')
      window.location.hash = '#login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────────────
export const authApi = {
  getOAuthUrl: () =>
    api.get<{ ok: true; data: { url: string; state: string } }>('/auth/url'),

  callback: (code: string, state: string) =>
    api.post<{
      ok: true
      data: {
        token: string
        profile: {
          id: string
          minecraftUuid: string
          minecraftUsername: string
          role: 'owner' | 'admin' | 'player'
          skinUrl: string | null
        }
      }
    }>('/auth/callback', { code, state }),

  logout: () => api.post('/auth/logout'),
}

// ── Whitelist ─────────────────────────────────────────────────────
export const whitelistApi = {
  list: () => api.get('/whitelist'),
  lookup: (username: string) => api.get(`/whitelist/lookup?username=${username}`),
  add: (username: string) => api.post('/whitelist', { username }),
  remove: (uuid: string) => api.delete(`/whitelist/${uuid}`),
  listAdmins: () => api.get('/whitelist/admins'),
  promoteAdmin: (username: string) => api.post('/whitelist/admins', { username }),
  demoteAdmin: (uuid: string) => api.delete(`/whitelist/admins/${uuid}`),
}

// ── Files ─────────────────────────────────────────────────────────
export const filesApi = {
  manifest: () => api.get('/files'),
  delete: (id: string) => api.delete(`/files/${id}`),
}

// ── Server ────────────────────────────────────────────────────────
export const serverApi = {
  connect: () => api.get('/server/connect'),
  status: () => api.get('/server/status'),
}
