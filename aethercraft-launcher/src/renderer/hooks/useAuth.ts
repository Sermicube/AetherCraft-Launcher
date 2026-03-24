import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'

export type Role = 'owner' | 'admin' | 'player'

export interface Profile {
  id: string
  minecraftUuid: string
  minecraftUsername: string
  role: Role
  skinUrl: string | null
}

type AuthState =
  | { status: 'idle' }
  | { status: 'restoring' }        // ← agrega esta línea
  | { status: 'dev-form' }
  | { status: 'loading'; step: string }
  | { status: 'authenticated'; profile: Profile }
  | { status: 'error'; message: string }

export function useAuth() {
  // Estado inicial: restoring en lugar de idle
  const [state, setState] = useState<AuthState>({ status: 'restoring' })

  useEffect(() => {
    async function restoreSession() {
      const [jwt, profileRaw] = await Promise.all([
        window.electron.store.get('jwt'),
        window.electron.store.get('profile'),
      ])
      if (jwt && profileRaw) {
        try {
          const profile = JSON.parse(profileRaw) as Profile
          setState({ status: 'authenticated', profile })
          return
        } catch {
          await window.electron.store.delete('jwt')
          await window.electron.store.delete('profile')
        }
      }
      setState({ status: 'idle' })  // ← solo va a idle si no hay sesión
    }
    restoreSession()
  }, [])

  const login = useCallback(() => {
    setState({ status: 'dev-form' })
  }, [])

  const devLogin = useCallback(async (minecraftUsername: string, minecraftUuid: string) => {
    console.log('[devLogin] iniciando...')
    setState({ status: 'loading', step: 'Verificando cuenta Minecraft...' })
    try {
      const { data: res } = await api.post('/auth/dev-login', {
        minecraftUsername,
        minecraftUuid,
      })
      console.log('[devLogin] respuesta del backend:', res)
      const { token, profile } = res.data
      console.log('[devLogin] guardando token...')
      await window.electron.store.set('jwt', token)
      await window.electron.store.set('profile', JSON.stringify(profile))
      console.log('[devLogin] setState authenticated, profile:', profile)
      setState({ status: 'authenticated', profile })
      console.log('[devLogin] listo')
    } catch (err: unknown) {
      console.error('[devLogin] error:', err)
      const message =
        (err as any)?.response?.data?.error ??
        (err instanceof Error ? err.message : 'Error desconocido')
      setState({ status: 'error', message })
    }
  }, [])

  const clearError = useCallback(() => setState({ status: 'idle' }), [])
  const logout = useCallback(async () => {
  await window.electron.store.delete('jwt')
  await window.electron.store.delete('profile')
  setState({ status: 'idle' })
}, [])

  return { state, login, devLogin, logout, clearError }
}