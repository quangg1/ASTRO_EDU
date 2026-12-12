'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { KeyRound, Lock, Mail } from 'lucide-react'
import {
  AuthAlert,
  AuthEyebrow,
  AuthHudPanel,
  AuthPrimaryButton,
  AuthTextField,
  authInputClass,
  completeNeonSignIn,
  describeNeonAuthError,
  getNeonAuthClient,
  NEON_NOT_CONFIGURED_MSG,
} from '@/features/auth/public'
import { viText } from '@/messages/vi'

const MIN_PASSWORD_LENGTH = 8

/**
 * Quên mật khẩu qua Neon Auth bằng mã OTP 6 số (chạy được với SMTP dùng chung của Neon;
 * liên kết đặt lại cần SMTP riêng — xem /reset-password).
 */
export default function ForgotPasswordPage() {
  const router = useRouter()
  const [phase, setPhase] = useState<'email' | 'reset' | 'done'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const sendCode = async (target: string): Promise<boolean> => {
    const neon = await getNeonAuthClient()
    if (!neon) {
      setError(NEON_NOT_CONFIGURED_MSG)
      return false
    }
    try {
      await neon.emailOtp.requestPasswordReset({ email: target })
      return true
    } catch (err) {
      setError(describeNeonAuthError(err, 'Không gửi được mã. Thử lại sau.').message)
      return false
    }
  }

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    const target = email.trim().toLowerCase()
    setLoading(true)
    const ok = await sendCode(target)
    setLoading(false)
    if (ok) {
      setEmail(target)
      setPhase('reset')
      setInfo('Nếu email đã có tài khoản, mã 6 số sẽ tới trong vài phút (kiểm tra cả thư rác).')
    }
  }

  const handleResend = async () => {
    setError('')
    setInfo('')
    setLoading(true)
    const ok = await sendCode(email)
    setLoading(false)
    if (ok) setInfo('Đã gửi lại mã — kiểm tra email (cả thư rác).')
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    const otp = code.replace(/\D/g, '')
    if (otp.length !== 6) {
      setError('Nhập đủ 6 chữ số trong email.')
      return
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(viText.auth.passwordMinLength)
      return
    }
    if (newPassword !== confirmPassword) {
      setError(viText.auth.passwordMismatch)
      return
    }
    const neon = await getNeonAuthClient()
    if (!neon) {
      setError(NEON_NOT_CONFIGURED_MSG)
      return
    }
    setLoading(true)
    try {
      await neon.emailOtp.resetPassword({ email, otp, password: newPassword })
    } catch (err) {
      setError(describeNeonAuthError(err, 'Đặt lại mật khẩu thất bại. Thử lại.').message)
      setLoading(false)
      return
    }
    // Đăng nhập luôn bằng mật khẩu mới; lỗi thì để người dùng tự đăng nhập.
    try {
      await neon.signIn.email({ email, password: newPassword })
      const result = await completeNeonSignIn(neon)
      if (result.ok) {
        router.push(result.created ? '/onboarding' : '/dashboard')
        return
      }
    } catch {
      /* rơi xuống màn hình "done" */
    }
    setLoading(false)
    setPhase('done')
  }

  return (
    <div className="relative z-10 text-ds-text w-full flex justify-center p-4 py-10">
      <div className="w-full max-w-[520px]">
        <AuthHudPanel>
          <AuthEyebrow label={phase === 'email' ? '// recover / 01' : '// recover / 02'} />
          <h1
            className="font-heading text-white leading-[1.05]"
            style={{ fontSize: 'clamp(30px, 3.4vw, 44px)', letterSpacing: '-0.03em', fontWeight: 500 }}
            dangerouslySetInnerHTML={{
              __html:
                'Quên <em style="font-style:italic;font-weight:300;color:var(--color-brand-amber)">mật khẩu</em>',
            }}
          />

          {phase === 'email' ? (
            <form onSubmit={handleRequest} className="flex flex-col gap-5">
              {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
              <p className="text-sm text-ds-muted">
                Nhập email tài khoản. Chúng tôi gửi mã 6 số để bạn đặt mật khẩu mới.
              </p>
              <AuthTextField label="Email" icon={Mail}>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  required
                  className={authInputClass}
                />
              </AuthTextField>
              <AuthPrimaryButton type="submit" disabled={loading}>
                {loading ? 'Đang gửi…' : 'Gửi mã đặt lại'}
              </AuthPrimaryButton>
              <p className="text-[12px] leading-[1.55] text-ds-subtle">
                Tài khoản đăng ký bằng email trước khi đổi hệ thống đăng nhập chưa có mật khẩu ở hệ thống
                mới — hãy{' '}
                <Link href="/register" className="text-ds-accent underline underline-offset-2">
                  đăng ký lại cùng email
                </Link>{' '}
                để giữ nguyên dữ liệu.
              </p>
            </form>
          ) : null}

          {phase === 'reset' ? (
            <form onSubmit={handleReset} className="flex flex-col gap-5">
              {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
              {info ? <AuthAlert tone="info">{info}</AuthAlert> : null}
              <p className="text-sm text-ds-muted">
                Mã gửi tới <strong className="text-white">{email}</strong>
              </p>
              <AuthTextField label="Mã xác nhận" icon={KeyRound}>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  required
                  className={`${authInputClass} text-center tracking-[0.35em] font-mono`}
                />
              </AuthTextField>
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
              <AuthPrimaryButton type="submit" disabled={loading || code.length !== 6}>
                {loading ? 'Đang xử lý…' : 'Đặt lại mật khẩu'}
              </AuthPrimaryButton>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleResend()}
                className="text-sm text-ds-accent hover:text-white disabled:opacity-50"
              >
                Gửi lại mã
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase('email')
                  setCode('')
                  setError('')
                  setInfo('')
                }}
                className="text-sm text-ds-subtle hover:text-white"
              >
                ← Đổi email
              </button>
            </form>
          ) : null}

          {phase === 'done' ? (
            <div className="flex flex-col gap-5">
              <AuthAlert tone="info">Mật khẩu đã được cập nhật. Đăng nhập bằng mật khẩu mới.</AuthAlert>
              <AuthPrimaryButton onClick={() => router.push('/login')}>{viText.auth.signIn}</AuthPrimaryButton>
            </div>
          ) : null}

          <p className="text-center text-sm text-ds-muted">
            <Link href="/login" className="text-ds-accent hover:text-ds-text">
              ← Quay lại đăng nhập
            </Link>
          </p>
        </AuthHudPanel>
      </div>
    </div>
  )
}
