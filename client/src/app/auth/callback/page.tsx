'use client'

import { useEffect, useRef, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  completeNeonSignIn,
  getNeonAuthClient,
  NEON_NOT_CONFIGURED_MSG,
  safeRedirectPath,
} from '@/features/auth/public'

/**
 * Điểm quay về sau Google (Neon Auth `signIn.social` → `callbackURL`) và sau liên kết xác
 * nhận email. Đây cũng là route popup OAuth cố định của SDK Neon (`/auth/callback`): khi mở
 * trong popup, khởi tạo client là đủ — SDK tự postMessage cho cửa sổ cha rồi đóng popup.
 *
 * Luồng: URL có `neon_auth_session_verifier` → SDK đổi lấy phiên Neon → JWT →
 * POST /auth/neon → cookie phiên app → điều hướng.
 */
function CallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [message, setMessage] = useState('Đang hoàn tất đăng nhập…')
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const run = async () => {
      // Trong popup, chỉ cần khởi tạo client: SDK postMessage cho cửa sổ cha rồi tự đóng.
      const client = await getNeonAuthClient()
      if (searchParams.has('neon_popup')) return

      if (searchParams.get('error')) {
        router.replace('/login?error=oauth_failed')
        return
      }
      if (!client) {
        setFailed(true)
        setMessage(NEON_NOT_CONFIGURED_MSG)
        return
      }

      const redirectTo = safeRedirectPath(searchParams.get('redirect'))
      const result = await completeNeonSignIn(client)
      if (result.ok) {
        router.replace(result.created ? '/onboarding' : redirectTo)
        return
      }
      if (result.code === 'NEON_EMAIL_NOT_VERIFIED') {
        router.replace('/login?error=email_unverified')
        return
      }
      setFailed(true)
      setMessage(result.error)
    }
    void run()
  }, [router, searchParams])

  return (
    <div className="relative z-10 text-ds-text w-full flex flex-col items-center justify-center gap-4 p-6 text-center">
      <p className={failed ? 'text-red-300 max-w-md' : 'text-cyan-400'} role={failed ? 'alert' : 'status'}>
        {message}
      </p>
      {failed ? (
        <Link href="/login" className="text-ds-accent hover:text-white text-sm">
          ← Quay lại đăng nhập
        </Link>
      ) : null}
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="relative z-10 text-ds-text w-full flex items-center justify-center">
          <p className="text-cyan-400">Đang tải…</p>
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  )
}
