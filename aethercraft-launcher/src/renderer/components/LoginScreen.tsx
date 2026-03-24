import React from 'react'
import { useAuth } from '../hooks/useAuth'

const STEPS = [
  'Conectando con Microsoft...',
  'Obteniendo token Xbox Live...',
  'Verificando cuenta Minecraft...',
  'Consultando whitelist...',
]

export function LoginScreen() {
  const { state, login, clearError } = useAuth()
  const isLoading = state.status === 'loading'
  const isError = state.status === 'error'
  const currentStep = isLoading ? state.step : ''
  const currentStepIdx = STEPS.indexOf(currentStep)

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '48px 24px',
      gap: 36,
    }}>

      {/* Hero */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 38,
          fontWeight: 600,
          letterSpacing: '-0.02em',
          background: 'linear-gradient(135deg, #e8eaf0, #c8f5c8)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          lineHeight: 1.1,
        }}>
          AETHER CRAFT
        </div>
        <div style={{ fontSize: 13, color: '#6b7280', marginTop: 8 }}>
          Tu mundo. Tu servidor. Sin complicaciones.
        </div>
      </div>

      {/* Card */}
      <div style={{
        background: '#13161b',
        border: '0.5px solid rgba(255,255,255,0.07)',
        borderRadius: 10,
        padding: 28,
        width: '100%',
        maxWidth: 360,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}>

        {/* Botón Microsoft — visible cuando está idle o en error */}
        {!isLoading && (
          <button
            onClick={login}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              background: 'rgba(47,127,232,0.13)',
              border: '0.5px solid #2f7fe8',
              color: '#93c5fd',
              padding: '13px',
              borderRadius: 8,
              fontFamily: 'inherit',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s',
              width: '100%',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(47,127,232,0.22)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(47,127,232,0.13)')}
          >
            <MicrosoftLogo />
            Iniciar sesión con Microsoft
          </button>
        )}

        {/* Loading steps */}
        {isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <Spinner />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
              {STEPS.map((step, i) => {
                const isDone = i < currentStepIdx
                const isActive = i === currentStepIdx
                return (
                  <div key={step} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    fontFamily: 'monospace',
                    color: isDone ? '#c8f5c8' : isActive ? '#e8eaf0' : '#6b7280',
                    transition: 'color 0.3s',
                  }}>
                    <span style={{ width: 14, textAlign: 'center' }}>
                      {isDone ? '✓' : isActive ? '◎' : '○'}
                    </span>
                    {step}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Error */}
        {isError && (
          <div style={{
            background: 'rgba(248,113,113,0.10)',
            border: '0.5px solid #f87171',
            borderRadius: 8,
            padding: '12px 14px',
          }}>
            <div style={{ fontSize: 13, color: '#f87171', fontWeight: 500, marginBottom: 4 }}>
              Acceso denegado
            </div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>
              {state.message}
            </div>
            <button
              onClick={clearError}
              style={{
                marginTop: 10,
                fontSize: 11,
                color: '#f87171',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                fontFamily: 'monospace',
                textDecoration: 'underline',
              }}
            >
              Intentar de nuevo
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.1)' }}>
          Autenticación vía Microsoft OAuth + Mojang API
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
