export {}

declare global {
  interface Window {
    electron: {
      openOAuth: (url: string) => Promise<void>
      onOAuthCallback: (cb: (data: { code: string; state: string }) => void) => void
      onOAuthError: (cb: (data: { error: string }) => void) => void
      removeOAuthListeners: () => void
      minimize: () => void
      maximize: () => void
      close: () => void
      store: {
        get: (key: string) => Promise<string | null>
        set: (key: string, value: string) => Promise<void>
        delete: (key: string) => Promise<void>
      }
    }
  }
}
