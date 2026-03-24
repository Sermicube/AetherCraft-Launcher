import { contextBridge, ipcRenderer } from 'electron'

// Exponemos una API segura al renderer — sin exponer Node ni Electron completo
contextBridge.exposeInMainWorld('electron', {
  // Auth
  openOAuth: (url: string) => ipcRenderer.invoke('auth:open-oauth', url),
  onOAuthCallback: (cb: (data: { code: string; state: string }) => void) => {
    ipcRenderer.on('oauth:callback', (_event, data) => cb(data))
  },
  onOAuthError: (cb: (data: { error: string }) => void) => {
    ipcRenderer.on('oauth:error', (_event, data) => cb(data))
  },
  removeOAuthListeners: () => {
    ipcRenderer.removeAllListeners('oauth:callback')
    ipcRenderer.removeAllListeners('oauth:error')
  },

  // Ventana custom
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close:    () => ipcRenderer.send('window:close'),

  // Store seguro
  store: {
    get:    (key: string)                => ipcRenderer.invoke('store:get', key),
    set:    (key: string, value: string) => ipcRenderer.invoke('store:set', key, value),
    delete: (key: string)                => ipcRenderer.invoke('store:delete', key),
  },
})

// Tipos globales para TypeScript en el renderer
export {}
