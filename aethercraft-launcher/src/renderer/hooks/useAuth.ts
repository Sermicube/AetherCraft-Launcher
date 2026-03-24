import { useState, useEffect, useCallback } from 'react'
import { authApi } from '../services/api'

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
  | { status: 'loading'; step: string }
  | { status: 'authenticated'; profile: Profile }
  | { status: 'error'; message: string }

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: 'idle' })

  // Al montar, revisar si hay sesión guardada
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
        } catch {
          await window.electron.store.delete('jwt')
          await window.electron.store.delete('profile')
        }
      }
    }
    restoreSession()
  }, [])

  const login = useCallback(async () => {
    setState({ status: 'loading', step: 'Conectando con Microsoft...' })

    try {
      // 1. Pedir URL de OAuth al backend
      const { data: urlRes } = await authApi.getOAuthUrl()
      const { url, state: oauthState } = urlRes.data

      // 2. Abrir el browser del OS con la URL de Microsoft
      setState({ status: 'loading', step: 'Esperando login en Microsoft...' })
      await window.electron.openOAuth(url)

      // 3. Esperar el callback (llega por el deep link aethercraft://)
      const { code } = await new Promise<{ code: string; state: string }>(
        (resolve, reject) => {
          const timeout = setTimeout(() => {
            window.electron.removeOAuthListeners()
            reject(new Error('Tiempo de espera agotado. Intenta de nuevo.'))
          }, 5 * 60 * 1000) // 5 minutos

          window.electron.onOAuthCallback((data) => {
            clearTimeout(timeout)
            window.electron.removeOAuthListeners()
            if (data.state !== oauthState) {
              reject(new Error('Estado OAuth inválido. Posible ataque CSRF.'))
            } else {
              resolve(data)
            }
          })

          window.electron.onOAuthError(({ error }) => {
            clearTimeout(timeout)
            window.electron.removeOAuthListeners()
            reject(new Error(`Microsoft rechazó el login: ${error}`))
          })
        }
      )

      // 4. Intercambiar code por JWT en nuestro backend
      setState({ status: 'loading', step: 'Verificando cuenta de Minecraft...' })
      const { data: callbackRes } = await authApi.callback(code, oauthState)
      const { token, profile } = callbackRes.data

      // 5. Guardar sesión
      setState({ status: 'loading', step: 'Consultando whitelist...' })
      await window.electron.store.set('jwt', token)
      await window.electron.store.set('profile', JSON.stringify(profile))

      setState({ status: 'authenticated', profile })
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        (err instanceof Error ? err.message : 'Error desconocido')
      setState({ status: 'error', message })
    }
  }, [])

  const logout = useCallback(async () => {
    try { await authApi.logout() } catch { /* ignorar si falla */ }
    await window.electron.store.delete('jwt')
    await window.electron.store.delete('profile')
    setState({ status: 'idle' })
  }, [])

  const clearError = useCallback(() => setState({ status: 'idle' }), [])

  return { state, login, logout, clearError }
}
