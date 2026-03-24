import { app, BrowserWindow, ipcMain, shell, session } from 'electron'
import path from 'path'
import { URL } from 'url'

const isDev = process.env.NODE_ENV === 'development'
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000'
const REDIRECT_URI = 'aethercraft://auth/callback'

let mainWindow: BrowserWindow | null = null

// ── Ventana principal ─────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    minWidth: 860,
    minHeight: 560,
    frame: false,           // Usamos titlebar custom
    backgroundColor: '#0d0f12',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    icon: path.join(process.resourcesPath ?? __dirname, 'icon.png'),
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => { mainWindow = null })
}

// ── Protocolo custom para el OAuth callback ───────────────────────
// Microsoft redirige a aethercraft://auth/callback?code=xxx
// Electron intercepta esa URL antes de que el OS la maneje
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('aethercraft', process.execPath, [
      path.resolve(process.argv[1]),
    ])
  }
} else {
  app.setAsDefaultProtocolClient('aethercraft')
}

// ── Manejo del deep link en Windows (open-url llega diferente) ────
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, commandLine) => {
    // Windows manda la URL como argumento de segunda instancia
    const url = commandLine.find((arg) => arg.startsWith('aethercraft://'))
    if (url) handleOAuthCallback(url)
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

// macOS
app.on('open-url', (_event, url) => {
  handleOAuthCallback(url)
})

function handleOAuthCallback(url: string) {
  console.log('[OAuth Callback] URL recibida:', url.slice(0, 80))
  try {
    const parsed = new URL(url)
    const code = parsed.searchParams.get('code')
    const state = parsed.searchParams.get('state')
    const error = parsed.searchParams.get('error')

    if (error) {
      mainWindow?.webContents.send('oauth:error', { error })
      return
    }

    if (code && state) {
      mainWindow?.webContents.send('oauth:callback', { code, state })
    }
  } catch (e) {
    console.error('[OAuth] Failed to parse callback URL:', e)
  }
}

// ── IPC handlers ──────────────────────────────────────────────────

// Renderer pide la URL de OAuth → main la abre en el browser del OS
ipcMain.handle('auth:open-oauth', async (_event, url: string) => {
  await shell.openExternal(url)
})

// Renderer pide cerrar/minimizar/maximizar (frame custom)
ipcMain.on('window:minimize', () => mainWindow?.minimize())
ipcMain.on('window:maximize', () => {
  mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow?.maximize()
})
ipcMain.on('window:close', () => mainWindow?.close())

// Leer/escribir token de sesión en el storage seguro de Electron
// (en producción usa electron-store o safeStorage)
const store: Record<string, string> = {}
ipcMain.handle('store:get', (_e, key: string) => store[key] ?? null)
ipcMain.handle('store:set', (_e, key: string, value: string) => { store[key] = value })
ipcMain.handle('store:delete', (_e, key: string) => { delete store[key] })

// ── App lifecycle ─────────────────────────────────────────────────
app.whenReady().then(() => {
  createMainWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
