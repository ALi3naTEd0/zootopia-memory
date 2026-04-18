import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          background: 'linear-gradient(135deg, #fef9c3 0%, #fed7aa 45%, #fecdd3 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          position: 'relative',
        }}
      >
        {/* Decorative card grid in background */}
        <div
          style={{
            position: 'absolute',
            top: 40,
            left: 40,
            display: 'flex',
            gap: 12,
            opacity: 0.15,
          }}
        >
          {['🦊', '🐰', '🦁', '🐘'].map((e, i) => (
            <div
              key={i}
              style={{
                width: 100,
                height: 130,
                borderRadius: 16,
                background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 50,
              }}
            >
              {e}
            </div>
          ))}
        </div>

        {/* Main content */}
        <div style={{ fontSize: 120, lineHeight: 1 }}>🦊</div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 900,
            color: '#c2410c',
            letterSpacing: -2,
            textAlign: 'center',
          }}
        >
          Memoria Zootopia
        </div>
        <div
          style={{
            fontSize: 34,
            color: '#9a3412',
            display: 'flex',
            gap: 16,
            alignItems: 'center',
          }}
        >
          <span>🐰</span>
          <span>Juego de memoria para niños</span>
          <span>🐘</span>
        </div>

        {/* Score badge */}
        <div
          style={{
            background: '#ea580c',
            color: 'white',
            padding: '12px 40px',
            borderRadius: 100,
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          ⭐ ¡Encuentra todos los pares! ⭐
        </div>
      </div>
    ),
    { ...size }
  )
}
