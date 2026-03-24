import React from 'react'
import { useAuth } from './hooks/useAuth'
import { TitleBar } from './components/TitleBar'
import { LoginScreen } from './components/LoginScreen'

export default function App() {
  const { state, logout } = useAuth()

  const isAuthenticated = state.status === 'authenticated'
  const profile = isAuthenticated ? state.profile : null

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#0d0f12',
      color: '#e8eaf0',
      fontFamily: "'Sora', 'Segoe UI', sans-serif",
      overflow: 'hidden',
      borderRadius: 8,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0d0f12; overflow: hidden; }
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
      `}</style>

      <TitleBar subtitle={profile ? `v1.0.0 · MC 1.20.4` : 'v1.0.0'} />

      {/* Nav — solo visible cuando está autenticado */}
      {isAuthenticated && profile && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '9px 20px',
          borderBottom: '0.5px solid rgba(255,255,255,0.07)',
          background: '#13161b',
        }}>
          <NavBtn active>Jugar</NavBtn>
          {(profile.role === 'admin' || profile.role === 'owner') && (
            <NavBtn>Admin</NavBtn>
          )}
          <div style={{ flex: 1 }} />

          {/* Role pill */}
          {profile.role !== 'player' && (
            <div style={{
              fontSize: 10,
              fontFamily: 'monospace',
              padding: '3px 9px',
              borderRadius: 20,
              border: '0.5px solid',
              borderColor: profile.role === 'owner' ? '#e9b8ff' : '#c8f5c8',
              color: profile.role === 'owner' ? '#e9b8ff' : '#c8f5c8',
              background: profile.role === 'owner'
                ? 'rgba(233,184,255,0.10)'
                : 'rgba(200,245,200,0.10)',
              marginRight: 8,
            }}>
              {profile.role === 'owner' ? '👑 owner' : '🛡 admin'}
            </div>
          )}

          <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', marginRight: 12 }}>
            MC 1.20.4
          </div>

          <button
            onClick={logout}
            style={{
              fontSize: 11,
              color: '#6b7280',
              background: 'transparent',
              border: '0.5px solid rgba(255,255,255,0.07)',
              borderRadius: 6,
              padding: '4px 10px',
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = '#f87171'
              e.currentTarget.style.borderColor = '#f87171'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = '#6b7280'
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'
            }}
          >
            Cerrar sesión
          </button>
        </div>
      )}

      {/* Contenido principal */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!isAuthenticated
          ? <LoginScreen />
          : <PlayerPlaceholder profile={profile!} />
        }
      </div>

      {/* Status bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 20px',
        borderTop: '0.5px solid rgba(255,255,255,0.07)',
        background: '#13161b',
      }}>
        <div style={{
          width: 5, height: 5, borderRadius: '50%',
          background: '#c8f5c8', flexShrink: 0,
        }} />
        <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', flex: 1 }}>
          {isAuthenticated
            ? `Sesión activa · ${profile?.minecraftUsername} · rol: ${profile?.role}`
            : 'Listo · Inicia sesión con Microsoft para continuar'}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.1)', fontFamily: 'monospace' }}>
          forge-1.20.4-49.0.14
        </div>
      </div>
    </div>
  )
}

function NavBtn({ children, active }: { children: React.ReactNode; active?: boolean }) {
  return (
    <button style={{
      fontSize: 12,
      padding: '5px 12px',
      borderRadius: 6,
      border: active ? '0.5px solid rgba(255,255,255,0.13)' : 'none',
      background: active ? '#1a1e25' : 'transparent',
      color: active ? '#e8eaf0' : '#6b7280',
      cursor: 'pointer',
      fontFamily: 'inherit',
    }}>
      {children}
    </button>
  )
}

function PlayerPlaceholder({ profile }: { profile: { minecraftUsername: string; minecraftUuid: string; skinUrl: string | null } }) {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      color: '#6b7280',
    }}>
      {profile.skinUrl && (
        <img
          src={`https://crafatar.com/avatars/${profile.minecraftUuid}?size=64&overlay`}
          style={{ width: 64, height: 64, borderRadius: 8, border: '0.5px solid rgba(255,255,255,0.13)' }}
          alt="skin"
        />
      )}
      <div style={{ fontSize: 18, fontWeight: 500, color: '#e8eaf0' }}>
        Bienvenido, {profile.minecraftUsername}
      </div>
      <div style={{ fontSize: 12, fontFamily: 'monospace' }}>
        Próxima sesión: pantalla de jugador + botón jugar
      </div>
    </div>
  )
}
