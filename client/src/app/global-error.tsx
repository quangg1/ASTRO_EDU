'use client'

/**
 * Lỗi gốc — thay toàn bộ <html>, nên KHÔNG có globals.css / font. Style inline tối giản
 * theo palette Deep Space để vẫn nhất quán thương hiệu.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background:
            'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(124,92,255,0.18), transparent 70%), #04060f',
          color: '#eef2ff',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <div
          role="alert"
          style={{
            maxWidth: 520,
            width: '100%',
            borderRadius: 22,
            border: '1px solid rgba(239,68,68,0.3)',
            background: 'rgba(10,15,31,0.85)',
            padding: 28,
            textAlign: 'center',
            boxShadow: '0 24px 60px -12px rgba(0,0,0,0.65)',
          }}
        >
          <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#fca5a5', margin: 0 }}>
            Mất tín hiệu
          </p>
          <h2 style={{ fontSize: 22, margin: '12px 0 8px', fontWeight: 600 }}>Ứng dụng gặp lỗi nghiêm trọng</h2>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: 'rgba(226,232,255,0.68)', margin: 0 }}>
            {error?.message || 'Lỗi không xác định'}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 20,
              height: 40,
              padding: '0 20px',
              borderRadius: 999,
              border: 0,
              background: '#7ee7ff',
              color: '#042028',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Tải lại
          </button>
        </div>
      </body>
    </html>
  )
}
