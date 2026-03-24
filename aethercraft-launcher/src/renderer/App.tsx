import React, { createContext, useContext } from 'react'
import { useAuth } from './hooks/useAuth'
import { TitleBar } from './components/TitleBar'
import { LoginScreen } from './components/LoginScreen'
import { PlayerScreen } from './components/PlayerScreen'

export const AuthContext = createContext<ReturnType<typeof useAuth> | null>(null)
export const useAuthContext = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used within AuthContext')
  return ctx
}

export default function App() {
  const auth = useAuth()
  const { state, logout } = auth

  const isAuthenticated = state.status === 'authenticated'
  const profile = isAuthenticated ? state.profile : null

  return (
    <AuthContext.Provider value={auth}>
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
          ::-webkit-scrollbar { width: 4px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        `}</style>

        <TitleBar subtitle={profile ? 'v1.0.0 · MC 1.20.4' : 'v1.0.0'} />

        {isAuthenticated && profile && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '9px 20px',
            borderBottom: '0.5px solid rgba(255,255,255,0.07)',
            background: '#13161b',
          }}>
            <NavBtn active>Jugar</NavBtn>
            {(profile.role === 'admin' || profile.role === 'owner') && (
              <NavBtn>Admin</NavBtn>
            )}
            <div style={{ flex: 1 }} />
            {profile.role !== 'player' && (
              <div style={{
                fontSize: 10, fontFamily: 'monospace',
                padding: '3px 9px', borderRadius: 20, border: '0.5px solid',
                borderColor: profile.role === 'owner' ? '#e9b8ff' : '#c8f5c8',
                color: profile.role === 'owner' ? '#e9b8ff' : '#c8f5c8',
                background: profile.role === 'owner' ? 'rgba(233,184,255,0.10)' : 'rgba(200,245,200,0.10)',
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
                fontSize: 11, color: '#6b7280', background: 'transparent',
                border: '0.5px solid rgba(255,255,255,0.07)', borderRadius: 6,
                padding: '4px 10px', cursor: 'pointer', fontFamily: 'inherit',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = '#f87171'; e.currentTarget.style.borderColor = '#f87171' }}
              onMouseLeave={e => { e.currentTarget.style.color = '#6b7280'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)' }}
            >
              Cerrar sesión
            </button>
          </div>
        )}

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {state.status === 'restoring'
            ? <LoadingScreen />
            : !isAuthenticated
              ? <LoginScreen />
              : <PlayerScreen profile={profile!} />
          }
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 20px', borderTop: '0.5px solid rgba(255,255,255,0.07)',
          background: '#13161b',
        }}>
          <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#c8f5c8', flexShrink: 0 }} />
          <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', flex: 1 }}>
            {isAuthenticated
              ? `Sesión activa · ${profile?.minecraftUsername} · rol: ${profile?.role}`
              : 'Listo · Inicia sesión para continuar'}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.1)', fontFamily: 'monospace' }}>
            forge-1.20.4-49.0.14
          </div>
        </div>
      </div>
    </AuthContext.Provider>
  )

    function LoadingScreen() {
    return (
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 12,
      }}>
        <div style={{
          width: 24, height: 24,
          border: '2px solid rgba(255,255,255,0.1)',
          borderTopColor: '#c8f5c8',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace' }}>
          Restaurando sesión...
        </div>
      </div>
    )
  }
}

function NavBtn({ children, active }: { children: React.ReactNode; active?: boolean }) {
  return (
    <button style={{
      fontSize: 12, padding: '5px 12px', borderRadius: 6,
      border: active ? '0.5px solid rgba(255,255,255,0.13)' : 'none',
      background: active ? '#1a1e25' : 'transparent',
      color: active ? '#e8eaf0' : '#6b7280',
      cursor: 'pointer', fontFamily: 'inherit',
    }}>
      {children}
    </button>
  )
}