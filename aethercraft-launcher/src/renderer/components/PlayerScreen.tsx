import React, { useState } from 'react'
import { Profile } from '../hooks/useAuth'
import { useServer } from '../hooks/useServer'
import { serverApi } from '../services/api'

interface Props {
  profile: Profile
}

const TYPE_LABELS: Record<string, string> = {
  mod: 'MOD', pack: 'PACK', map: 'MAPA', patch: 'PARCHE', config: 'CONFIG',
}

const TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  mod:    { bg: 'rgba(147,197,253,0.10)', color: '#93c5fd' },
  pack:   { bg: 'rgba(251,191,36,0.10)',  color: '#fbbf24' },
  map:    { bg: 'rgba(200,245,200,0.10)', color: '#c8f5c8' },
  patch:  { bg: 'rgba(200,245,200,0.10)', color: '#c8f5c8' },
  config: { bg: 'rgba(148,163,184,0.10)', color: '#94a3b8' },
}

export function PlayerScreen({ profile }: Props) {
  const { serverStatus, files, syncState, syncAndPlay } = useServer()
  const [playing, setPlaying] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)

  const handlePlay = async () => {
    setConnectError(null)
    setPlaying(false)

    await syncAndPlay(async () => {
      // Una vez sincronizado, pedimos los datos de conexión al backend
      try {
        const { data: res } = await serverApi.connect()
        const { host, port } = res.data
        // En Electron real: ipcRenderer.invoke('mc:launch', { host, port, username })
        // Por ahora mostramos el estado de éxito
        console.log(`[Launcher] Conectando a ${host}:${port} como ${profile.minecraftUsername}`)
        setPlaying(true)
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          'No se pudo conectar al servidor'
        setConnectError(msg)
      }
    })
  }

  const isSyncing = syncState.status === 'syncing'
  const isChecking = syncState.status === 'checking'
  const syncProgress = isSyncing
    ? Math.round(((syncState.progress) / syncState.total) * 100)
    : 0

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 24, gap: 18, overflowY: 'auto' }}>

      {/* Header del jugador */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img
            src={`https://crafatar.com/avatars/${profile.minecraftUuid}?size=48&overlay`}
            style={{ width: 48, height: 48, borderRadius: 8, border: '0.5px solid rgba(255,255,255,0.13)' }}
            alt="skin"
          />
          <div>
            <div style={{ fontSize: 17, fontWeight: 500, color: '#e8eaf0' }}>
              {profile.minecraftUsername}
            </div>
            <div style={{ fontSize: 10, color: '#6b7280', fontFamily: 'monospace', marginTop: 2 }}>
              {profile.minecraftUuid}
            </div>
          </div>
        </div>

        {/* Estado del servidor */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 11, fontFamily: 'monospace',
          padding: '4px 12px', borderRadius: 20,
          border: `0.5px solid ${serverStatus?.online ? '#c8f5c8' : '#6b7280'}`,
          color: serverStatus?.online ? '#c8f5c8' : '#6b7280',
          background: serverStatus?.online ? 'rgba(200,245,200,0.08)' : 'transparent',
        }}>
          {serverStatus?.online && (
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: '#c8f5c8',
              animation: 'pulse 2s infinite',
            }} />
          )}
          {isChecking
            ? 'Verificando...'
            : serverStatus?.online
              ? `En línea · ${serverStatus.players.online} / ${serverStatus.players.max} jugadores`
              : 'Servidor desconectado'
          }
        </div>
      </div>

      {/* Card del servidor */}
      <div style={{
        background: '#13161b', border: '0.5px solid rgba(255,255,255,0.07)',
        borderRadius: 10, padding: '16px 18px',
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{
          width: 42, height: 42, borderRadius: 8,
          background: 'rgba(200,245,200,0.10)', border: '0.5px solid #c8f5c8',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, flexShrink: 0,
        }}>⚡</div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>AetherCraft — Survival RPG</div>
          <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', marginTop: 3 }}>
            {serverStatus?.version ?? '1.20.4'} Forge · Conecta automáticamente al jugar
          </div>
        </div>
      </div>

      {/* Lista de archivos */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 10, color: '#6b7280', letterSpacing: '0.07em', textTransform: 'uppercase', fontWeight: 500 }}>
          Archivos del servidor ({files.length})
        </div>

        {isChecking && (
          <div style={{ fontSize: 12, color: '#6b7280', fontFamily: 'monospace', padding: '12px 0' }}>
            Verificando archivos...
          </div>
        )}

        {files.length === 0 && !isChecking && (
          <div style={{ fontSize: 12, color: '#6b7280', fontFamily: 'monospace', padding: '12px 0' }}>
            No hay archivos configurados aún
          </div>
        )}

        {files.map(file => {
          const typeStyle = TYPE_COLORS[file.type] ?? TYPE_COLORS.config
          const isCurrent = isSyncing && syncState.file === file.filename
          return (
            <div key={file.id} style={{
              background: isCurrent ? 'rgba(200,245,200,0.05)' : '#13161b',
              border: `0.5px solid ${isCurrent ? 'rgba(200,245,200,0.2)' : 'rgba(255,255,255,0.07)'}`,
              borderRadius: 8, padding: '11px 14px',
              display: 'flex', alignItems: 'center', gap: 10,
              transition: 'all 0.2s',
            }}>
              <span style={{
                fontSize: 10, fontFamily: 'monospace', padding: '2px 6px',
                borderRadius: 4, fontWeight: 500, flexShrink: 0,
                background: typeStyle.bg, color: typeStyle.color,
              }}>
                {TYPE_LABELS[file.type] ?? file.type.toUpperCase()}
              </span>
              <span style={{ flex: 1, fontSize: 13 }}>{file.filename}</span>
              <span style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace' }}>
                {(file.sizeBytes / (1024 * 1024)).toFixed(1)} MB
              </span>
              {isCurrent && (
                <span style={{ fontSize: 10, color: '#c8f5c8', fontFamily: 'monospace' }}>
                  descargando...
                </span>
              )}
            </div>
          )
        })}
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Barra de progreso de sync */}
      {isSyncing && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ height: 3, background: 'rgba(255,255,255,0.07)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%', background: '#c8f5c8', borderRadius: 2,
              width: `${syncProgress}%`, transition: 'width 0.3s ease',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6b7280', fontFamily: 'monospace' }}>
            <span>{syncState.file}</span>
            <span>{syncProgress}%</span>
          </div>
        </div>
      )}

      {/* Error de conexión */}
      {connectError && (
        <div style={{
          background: 'rgba(248,113,113,0.10)', border: '0.5px solid #f87171',
          borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#f87171',
        }}>
          {connectError}
        </div>
      )}

      {/* Botón jugar */}
      {playing ? (
        <div style={{
          background: 'rgba(200,245,200,0.08)', border: '0.5px solid #c8f5c8',
          borderRadius: 8, padding: 14, textAlign: 'center',
          fontSize: 14, fontWeight: 600, color: '#c8f5c8',
        }}>
          ✓ &nbsp;Conectado · Minecraft iniciando...
        </div>
      ) : (
        <button
          onClick={handlePlay}
          disabled={isSyncing || isChecking}
          style={{
            background: isSyncing || isChecking ? 'rgba(200,245,200,0.05)' : '#c8f5c8',
            color: isSyncing || isChecking ? '#c8f5c8' : '#071507',
            border: `0.5px solid ${isSyncing || isChecking ? '#c8f5c8' : 'transparent'}`,
            borderRadius: 8, padding: 14,
            fontFamily: 'inherit', fontSize: 14, fontWeight: 600,
            cursor: isSyncing || isChecking ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s', width: '100%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            opacity: isSyncing || isChecking ? 0.6 : 1,
          }}
          onMouseEnter={e => { if (!isSyncing && !isChecking) e.currentTarget.style.filter = 'brightness(1.08)' }}
          onMouseLeave={e => { e.currentTarget.style.filter = 'none' }}
        >
          {isSyncing
            ? `Sincronizando ${syncState.progress + 1} / ${syncState.total}...`
            : isChecking
              ? 'Verificando...'
              : '▶  Descargar y jugar'
          }
        </button>
      )}
    </div>
  )
}