'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock } from 'lucide-react'
import {
  AuthAlert,
  AuthEyebrow,
  AuthHudPanel,
  AuthPrimaryButton,
  AuthTextField,
  authInputClass,
  describeNeonAuthError,
  getNeonAuthClient,
  NEON_NOT_CONFIGURED_MSG,
} from '@/features/auth/public'
import { viText } from '@/messages/vi'

const MIN_PASSWORD_LENGTH = 8

/**
 * Đặt lại mật khẩu từ LIÊN KẾT trong email Neon Auth (`/reset-password?token=…`, cần SMTP
 * riêng). Luồng mặc định dùng mã OTP ở /forgot-password.
 */
function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const linkError = searchParams.get('error')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (newPassword !== confirmPassword) {
      setError(viText.auth.passwordMismatch)
      return
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(viText.auth.passwordMinLength)
      return
    }
    if (!token) return
    const neon = await getNeonAuthClient()
    if (!neon) {
      setError(NEON_NOT_CONFIGURED_MSG)
      return
    }
    setLoading(true)
    try {
      await neon.resetPassword({ newPassword, token })
      setSuccess(true)
      setTimeout(() => router.push('/login'), 2000)
    } catch (err) {
      const info = describeNeonAuthError(err, 'Đặt lại mật khẩu thất bại')
      setError(
        info.kind === 'unknown' || info.kind === 'invalid_credentials'
          ? 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Yêu cầu mã mới ở trang Quên mật khẩu.'
          : info.message,
      )
    } finally {
      setLoading(false)
    }
  }

  let body: React.ReactNode
  if (!token || linkError) {
    body = (
      <div className="flex flex-col gap-5">
        <AuthAlert tone="error">
          Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới từ trang Quên mật khẩu.
        </AuthAlert>
        <AuthPrimaryButton onClick={() => router.push('/forgot-password')}>Quên mật khẩu</AuthPrimaryButton>
      </div>
    )
  } else if (success) {
    body = <AuthAlert tone="info">Mật khẩu đã được cập nhật. Đang chuyển về trang đăng nhập…</AuthAlert>
  } else {
    body = (
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
        <p className="text-sm text-ds-muted">Nhập mật khẩu mới cho tài khoản của bạn.</p>
        <AuthTextField label={`Mật khẩu mới (≥ ${MIN_PASSWORD_LENGTH} ký tự)`} icon={Lock}>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            required
            minLength={MIN_PASSWORD_LENGTH}
            className={authInputClass}
          />
        </AuthTextField>
        <AuthTextField label="Xác nhận mật khẩu mới" icon={Lock}>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            required
            className={authInputClass}
          />
        </AuthTextField>
        <AuthPrimaryButton type="submit" disabled={loading}>
          {loading ? 'Đang xử lý…' : 'Đặt lại mật khẩu'}
        </AuthPrimaryButton>
      </form>
    )
  }

  return (
    <AuthHudPanel>
      <AuthEyebrow label="// recover / reset" />
      <h1
        className="font-heading text-white leading-[1.05]"
        style={{ fontSize: 'clamp(30px, 3.4vw, 44px)', letterSpacing: '-0.03em', fontWeight: 500 }}
        dangerouslySetInnerHTML={{
          __html: 'Đặt lại <em style="font-style:italic;font-weight:300;color:var(--color-brand-amber)">mật khẩu</em>',
        }}
      />
      {body}
      <p className="text-center text-sm text-ds-muted">
        <Link href="/login" className="text-ds-accent hover:text-ds-text">
          ← Quay lại đăng nhập
        </Link>
      </p>
    </AuthHudPanel>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="relative z-10 text-ds-text w-full flex justify-center p-4 py-10">
      <div className="w-full max-w-[520px]">
        <Suspense fallback={<p className="text-ds-subtle">{viText.common.loading}</p>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  )
}
