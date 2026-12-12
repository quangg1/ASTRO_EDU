'use client'

import { useEffect, useRef, useState } from 'react'
import { Mail } from 'lucide-react'
import { AuthAlert, AuthPrimaryButton, AuthTextField, authInputClass } from './AuthFlowShell'
import { getNeonAuthClient } from '../lib/neonAuthClient'
import {
  completeNeonSignIn,
  describeNeonAuthError,
  NEON_NOT_CONFIGURED_MSG,
  sendEmailVerificationCode,
  type NeonSignInResult,
} from '../lib/neonAuthFlow'

type Props = {
  email: string
  /** Mật khẩu vừa nhập — dùng để đăng nhập lại sau khi xác nhận (JWT mới có emailVerified=true). */
  password: string
  /** Gửi mã ngay khi mở (khi Neon chưa tự gửi, ví dụ lúc đăng nhập bị chặn vì chưa xác nhận). */
  autoSend?: boolean
  info?: string
  onDone: (result: Extract<NeonSignInResult, { ok: true }>) => void
  onBack: () => void
}

/** Bước nhập mã OTP 6 số xác nhận email (Neon Auth gửi mã, kể cả SMTP dùng chung). */
export function EmailCodeVerification({ email, password, autoSend = false, info: initialInfo, onDone, onBack }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState(initialInfo || '')
  const [loading, setLoading] = useState(false)
  const sentOnce = useRef(false)

  useEffect(() => {
    if (!autoSend || sentOnce.current) return
    sentOnce.current = true
    void sendEmailVerificationCode(email).then((err) => {
      if (err) setError(err)
      else setInfo(`Đã gửi mã xác nhận tới ${email}. Kiểm tra cả thư rác.`)
    })
  }, [autoSend, email])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const otp = code.replace(/\D/g, '')
    if (otp.length !== 6) {
      setError('Nhập đủ 6 chữ số trong email.')
      return
    }
    const neon = await getNeonAuthClient()
    if (!neon) {
      setError(NEON_NOT_CONFIGURED_MSG)
      return
    }
    setLoading(true)
    try {
      await neon.emailOtp.verifyEmail({ email, otp })
    } catch (err) {
      setError(describeNeonAuthError(err, 'Không xác nhận được mã. Thử lại.').message)
      setLoading(false)
      return
    }
    try {
      // Đăng nhập lại để có phiên + JWT mới mang emailVerified=true.
      await neon.signIn.email({ email, password })
    } catch (err) {
      setError(
        describeNeonAuthError(err, 'Email đã được xác nhận. Vui lòng đăng nhập lại.').message,
      )
      setLoading(false)
      return
    }
    const result = await completeNeonSignIn(neon)
    setLoading(false)
    if (result.ok) {
      onDone(result)
      return
    }
    setError(result.error)
  }

  const handleResend = async () => {
    setError('')
    setInfo('')
    setLoading(true)
    const err = await sendEmailVerificationCode(email)
    setLoading(false)
    if (err) setError(err)
    else setInfo('Đã gửi lại mã — kiểm tra email (cả thư rác).')
  }

  return (
    <form onSubmit={handleVerify} className="flex flex-col gap-5">
      {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
      {info ? <AuthAlert tone="info">{info}</AuthAlert> : null}
      <p className="text-sm text-ds-muted">
        Mã xác nhận gửi tới <strong className="text-white">{email}</strong>. Nếu email chứa liên kết
        thay vì mã, hãy bấm liên kết đó — bạn sẽ được đăng nhập tự động.
      </p>
      <AuthTextField label="Mã xác nhận" icon={Mail}>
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
      <AuthPrimaryButton type="submit" disabled={loading || code.length !== 6}>
        {loading ? 'Đang xác nhận…' : 'Xác nhận & tiếp tục'}
      </AuthPrimaryButton>
      <button
        type="button"
        disabled={loading}
        onClick={() => void handleResend()}
        className="text-sm text-ds-accent hover:text-white disabled:opacity-50"
      >
        Gửi lại mã
      </button>
      <button type="button" onClick={onBack} className="text-sm text-ds-subtle hover:text-white">
        ← Quay lại
      </button>
    </form>
  )
}
