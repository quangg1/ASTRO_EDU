'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { getNeonAuthClient, isNeonAuthConfigured } from '../lib/neonAuthClient'
import { describeNeonAuthError, NEON_NOT_CONFIGURED_MSG, startGoogleSignIn } from '../lib/neonAuthFlow'

function GoogleIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

type Props = {
  /** Trang đích sau khi đăng nhập (đường dẫn nội bộ). Tài khoản mới luôn vào /onboarding. */
  redirectTo?: string
  variant?: 'default' | 'onboarding'
}

const pillClass =
  'h-[52px] relative w-full flex items-center justify-center gap-2.5 text-[14px] font-medium transition-all duration-200'

const defaultPillStyle: React.CSSProperties = {
  background: 'rgba(10,16,36, 0.9)',
  border: '1px solid rgba(126,231,255,0.28)',
  clipPath:
    'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)',
}

const onboardingPillStyle: React.CSSProperties = {
  background: '#0f1222',
  border: '1px solid #252b42',
  borderRadius: '12px',
  color: '#eaf0ff',
}

/**
 * «Tiếp tục với Google» qua Neon Auth. Trình duyệt rời trang sang Google rồi quay về
 * `/auth/callback`, nơi phiên Neon được đổi lấy phiên app.
 */
export function GoogleSignInButton({ redirectTo = '/dashboard', variant = 'default' }: Props) {
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const isOnboarding = variant === 'onboarding'
  const pillStyle = isOnboarding ? onboardingPillStyle : defaultPillStyle
  const labelClass = isOnboarding ? '' : 'font-heading text-ds-text'

  // Nạp sẵn SDK Neon khi trang đăng nhập/đăng ký mở — bấm nút/submit không phải chờ tải.
  useEffect(() => {
    void getNeonAuthClient()
  }, [])

  const run = async () => {
    setErr('')
    if (!isNeonAuthConfigured()) {
      setErr(NEON_NOT_CONFIGURED_MSG)
      return
    }
    setLoading(true)
    try {
      await startGoogleSignIn(redirectTo)
      // Thành công = trình duyệt đang điều hướng đi; giữ trạng thái loading.
    } catch (e) {
      setErr(describeNeonAuthError(e, 'Không mở được đăng nhập Google. Thử lại hoặc dùng email.').message)
      setLoading(false)
    }
  }

  const hoverProps = isOnboarding
    ? { whileHover: { scale: loading ? 1 : 1.01 }, whileTap: { scale: loading ? 1 : 0.98 } }
    : {
        whileHover: {
          y: loading ? 0 : -1,
          borderColor: loading ? 'rgba(126,231,255,0.28)' : 'rgba(128,231,255,0.7)',
          boxShadow: loading ? 'none' : '0 0 24px -8px rgba(128,231,255,0.7)',
        },
        whileTap: { scale: loading ? 1 : 0.98 },
      }

  return (
    <div className="flex flex-col gap-3">
      {err ? (
        <div role="alert" className="p-3 bg-red-500/20 text-red-300 text-sm border border-red-400/30 rounded-xl">
          {err}
        </div>
      ) : null}
      <motion.button
        type="button"
        disabled={loading}
        onClick={() => void run()}
        {...hoverProps}
        className={`${pillClass} disabled:opacity-50 ${labelClass}`}
        style={pillStyle}
      >
        <GoogleIcon className="size-5 shrink-0" />
        <span>{loading ? 'Đang chuyển tới Google…' : isOnboarding ? 'Google' : 'Tiếp tục với Google'}</span>
      </motion.button>
    </div>
  )
}
