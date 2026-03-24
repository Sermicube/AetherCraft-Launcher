import React from 'react'

interface Props {
  subtitle?: string
}

export function TitleBar({ subtitle }: Props) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 20px',
      borderBottom: '0.5px solid rgba(255,255,255,0.07)',
      background: '#13161b',
      WebkitAppRegion: 'drag' as React.CSSProperties['WebkitAppRegion'],
      userSelect: 'none',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: '#c8f5c8',
          boxShadow: '0 0 8px #c8f5c8',
        }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, letterSpacing: '0.08em', color: '#e8eaf0' }}>
            AETHER CRAFT
          </div>
          {subtitle && (
            <div style={{ fontSize: 10, color: '#6b7280', fontFamily: 'monospace' }}>
              {subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Window controls — no son draggables */}
      <div style={{
        display: 'flex',
        gap: 8,
        WebkitAppRegion: 'no-drag' as React.CSSProperties['WebkitAppRegion'],
      }}>
        {[
          { color: '#ff5f57', action: () => window.electron.close() },
          { color: '#febc2e', action: () => window.electron.minimize() },
          { color: '#28c840', action: () => window.electron.maximize() },
        ].map(({ color, action }, i) => (
          <div
            key={i}
            onClick={action}
            style={{
              width: 12, height: 12, borderRadius: '50%',
              background: color, cursor: 'pointer',
            }}
          />
        ))}
      </div>
    </div>
  )
}
