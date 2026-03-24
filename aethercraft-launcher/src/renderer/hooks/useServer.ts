import { useState, useEffect, useCallback } from 'react'
import { serverApi, filesApi } from '../services/api'

export interface ServerStatus {
  online: boolean
  players: { online: number; max: number }
  version: string
  motd: string
}

export interface ServerFile {
  id: string
  filename: string
  type: 'mod' | 'pack' | 'map' | 'patch' | 'config'
  sizeBytes: number
  checksum: string
  downloadUrl: string
  createdAt: string
}

export type SyncState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'syncing'; file: string; progress: number; total: number }
  | { status: 'ready' }
  | { status: 'error'; message: string }

export function useServer() {
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null)
  const [files, setFiles] = useState<ServerFile[]>([])
  const [syncState, setSyncState] = useState<SyncState>({ status: 'idle' })

  // Cargar estado del servidor y manifiesto de archivos
  const fetchData = useCallback(async () => {
    setSyncState({ status: 'checking' })
    try {
      const [statusRes, filesRes] = await Promise.all([
        serverApi.status(),
        filesApi.manifest(),
      ])
      setServerStatus(statusRes.data.data)
      setFiles(filesRes.data.data)
      setSyncState({ status: 'ready' })
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'No se pudo conectar con el servidor'
      setSyncState({ status: 'error', message })
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // Simulación de descarga progresiva — en producción esto sería
  // una descarga real comparando checksums locales vs remotos
  const syncAndPlay = useCallback(async (onDone: () => void) => {
    const pendingFiles = files.filter(f => f.type === 'mod' || f.type === 'pack' || f.type === 'patch')
    if (pendingFiles.length === 0) { onDone(); return }

    for (let i = 0; i < pendingFiles.length; i++) {
      const file = pendingFiles[i]
      setSyncState({ status: 'syncing', file: file.filename, progress: i, total: pendingFiles.length })
      // Simula tiempo de descarga proporcional al tamaño
      await new Promise(r => setTimeout(r, Math.min(600 + file.sizeBytes / 10000, 1500)))
    }

    setSyncState({ status: 'ready' })
    onDone()
  }, [files])

  return { serverStatus, files, syncState, fetchData, syncAndPlay }
}