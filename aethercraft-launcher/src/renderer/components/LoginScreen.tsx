import React from 'react'
import { useAuthContext } from '../App'

const STEPS = [
  'Conectando con Microsoft...',
  'Obteniendo token Xbox Live...',
  'Verificando cuenta Minecraft...',
  'Consultando whitelist...',
]

export function LoginScreen() {
  const { state, login, devLogin, clearError } = useAuthContext()
  const [username, setUsername] = React.useState('')
  const [uuid, setUuid] = React.useState('')

  const isLoading = state.status === 'loading'
  const isError = state.status === 'error'
  const isDevForm = state.status === 'dev-form'

  const handleDevLogin = async () => {
    if (!username.trim() || !uuid.trim()) return
    if (devLogin) await devLogin(username.trim(), uuid.trim())
  }

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '48px 24px', gap: 36,
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 38, fontWeight: 600, letterSpacing: '-0.02em',
          background: 'linear-gradient(135deg, #e8eaf0, #c8f5c8)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          lineHeight: 1.1,
        }}>
          AETHER CRAFT
        </div>
        <div style={{ fontSize: 13, color: '#6b7280', marginTop: 8 }}>
          Tu mundo. Tu servidor. Sin complicaciones.
        </div>
      </div>

      <div style={{
        background: '#13161b', border: '0.5px solid rgba(255,255,255,0.07)',
        borderRadius: 10, padding: 28, width: '100%', maxWidth: 360,
        display: 'flex', flexDirection: 'column', gap: 20,
      }}>

        {!isLoading && !isDevForm && !isError && (
          <button onClick={login} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 10, background: 'rgba(47,127,232,0.13)',
            border: '0.5px solid #2f7fe8', color: '#93c5fd',
            padding: '13px', borderRadius: 8, fontFamily: 'inherit',
            fontSize: 13, fontWeight: 500, cursor: 'pointer', width: '100%',
          }}>
            <MicrosoftLogo />
            Iniciar sesión con Microsoft
          </button>
        )}

        {isDevForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', textAlign: 'center' }}>
              DEV MODE
            </div>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Minecraft username"
              style={{
                background: '#0d0f12', border: '0.5px solid rgba(255,255,255,0.13)',
                borderRadius: 6, padding: '10px 12px', color: '#e8eaf0',
                fontFamily: 'inherit', fontSize: 13, outline: 'none',
              }}
            />
            <input
              value={uuid}
              onChange={e => setUuid(e.target.value)}
              placeholder="UUID (ej: 550e8400-e29b-41d4-a716-...)"
              style={{
                background: '#0d0f12', border: '0.5px solid rgba(255,255,255,0.13)',
                borderRadius: 6, padding: '10px 12px', color: '#e8eaf0',
                fontFamily: 'inherit', fontSize: 13, outline: 'none',
              }}
            />
            <button onClick={handleDevLogin} style={{
              background: 'rgba(200,245,200,0.10)', border: '0.5px solid #c8f5c8',
              color: '#c8f5c8', padding: '11px', borderRadius: 8,
              fontFamily: 'inherit', fontSize: 13, fontWeight: 500,
              cursor: 'pointer', width: '100%',
            }}>
              Entrar
            </button>
          </div>
        )}

        {isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <Spinner />
            <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#e8eaf0' }}>
              {state.step}
            </div>
          </div>
        )}

        {isError && (
          <div style={{
            background: 'rgba(248,113,113,0.10)', border: '0.5px solid #f87171',
            borderRadius: 8, padding: '12px 14px',
          }}>
            <div style={{ fontSize: 13, color: '#f87171', fontWeight: 500, marginBottom: 4 }}>
              Acceso denegado
            </div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>
              {state.message}
            </div>
            <button onClick={clearError} style={{
              marginTop: 10, fontSize: 11, color: '#f87171',
              background: 'transparent', border: 'none',
              cursor: 'pointer', padding: 0, fontFamily: 'monospace',
              textDecoration: 'underline',
            }}>
              Intentar de nuevo
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.1)' }}>
          {isDevForm ? 'Modo desarrollo — OAuth desactivado' : 'Autenticación vía Microsoft OAuth + Mojang API'}
        </div>
      </div>
    </div>
  )
}

function MicrosoftLogo() {
  return (
    <div style={{ width: 18, height: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
      {[
        { bg: '#f25022' }, { bg: '#7fba00' },
        { bg: '#00a4ef' }, { bg: '#ffb900' },
      ].map(({ bg }, i) => (
        <span key={i} style={{ background: bg, borderRadius: 1 }} />
      ))}
    </div>
  )
}

function Spinner() {
  return (
    <div style={{
      width: 30, height: 30,
      border: '2px solid rgba(255,255,255,0.13)',
      borderTopColor: '#c8f5c8',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  )
}
