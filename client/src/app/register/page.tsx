'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, Sparkles, User } from 'lucide-react'
import {
  appUrl,
  completeNeonSignIn,
  describeNeonAuthError,
  EmailCodeVerification,
  getNeonAuthClient,
  GoogleSignInButton,
  NEON_NOT_CONFIGURED_MSG,
  AuthAlert,
  AuthEyebrow,
  AuthHudPanel,
  AuthOrDivider,
  AuthPrimaryButton,
  AuthSplitLayout,
  AuthTextField,
  authInputClass,
} from '@/features/auth/public'
import { SiteLogo } from '@/components/ui/SiteLogo'
import { trackEvent } from '@/lib/analytics'
import { APP_DISPLAY_NAME } from '@/lib/appBrand'
import { viText } from '@/messages/vi'

/** Better Auth (Neon Auth) mặc định yêu cầu mật khẩu tối thiểu 8 ký tự. */
const MIN_PASSWORD_LENGTH = 8

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [phase, setPhase] = useState<'form' | 'verify'>('form')
  const [pendingEmail, setPendingEmail] = useState('')
  const [verifyAutoSend, setVerifyAutoSend] = useState(false)

  /** User cũ (Google/email trước đây) vừa được liên kết → giữ dữ liệu, vào thẳng dashboard. */
  const finish = (result: { created: boolean; linked: boolean }) => {
    trackEvent('register_success', { provider: 'neon', linked: result.linked })
    router.push(result.linked ? '/dashboard' : '/onboarding')
  }

  const goVerify = (emailNorm: string, autoSend: boolean) => {
    setPendingEmail(emailNorm)
    setVerifyAutoSend(autoSend)
    setPhase('verify')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(viText.auth.passwordMinLength)
      return
    }
    const neon = await getNeonAuthClient()
    if (!neon) {
      setError(NEON_NOT_CONFIGURED_MSG)
      return
    }
    const emailNorm = email.trim().toLowerCase()
    const name = displayName.trim() || emailNorm.split('@')[0] || 'User'
    setLoading(true)
    try {
      let signedIn = false
      try {
        const { data } = await neon.signUp.email({
          email: emailNorm,
          password,
          name,
          // Chỉ dùng khi Neon gửi LIÊN KẾT xác nhận (SMTP riêng); mã OTP thì nhập ở bước sau.
          callbackURL: appUrl('/auth/callback?redirect=/onboarding'),
        })
        signedIn = Boolean(data?.token)
      } catch (err) {
        const info = describeNeonAuthError(err, viText.auth.registerFailed)
        if (info.kind === 'unverified') {
          goVerify(emailNorm, true)
          return
        }
        setError(info.message)
        return
      }

      // `token: null` = Neon bật «Verify email at signup»: mã đã được gửi, chờ nhập.
      if (!signedIn) {
        goVerify(emailNorm, false)
        return
      }

      const result = await completeNeonSignIn(neon)
      if (result.ok) {
        finish(result)
        return
      }
      if (result.code === 'NEON_EMAIL_NOT_VERIFIED') {
        // Neon không bắt xác nhận lúc đăng ký, nhưng app chỉ nhận email đã xác nhận.
        goVerify(emailNorm, true)
        return
      }
      setError(result.error)
    } catch {
      setError(viText.auth.networkError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthSplitLayout
      topRight={
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="hidden sm:block absolute top-6 sm:top-12 right-4 sm:right-12 z-20"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ds-muted">
            Đã có tài khoản?{' '}
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-ds-accent font-medium"
              style={{
                textDecoration: 'underline',
                textDecorationColor: 'rgba(126,231,255,0.4)',
                textUnderlineOffset: '3px',
              }}
            >
              Đăng nhập
              <Sparkles className="size-3.5" />
            </Link>
          </p>
        </motion.div>
      }
      hero={
        <>
          <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 0.8, type: 'spring' }}>
            <SiteLogo className="text-2xl" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className="flex flex-col gap-6">
            <span
              className="cosmo-dark-panel rounded-xl hud-mono hud-mono-md inline-flex items-center gap-2.5 self-start px-3.5 py-2 text-[color:var(--color-accent)]"
              style={{ background: 'rgba(126,231,255,0.06)', border: '2px solid rgba(126,231,255,0.25)' }}
            >
              // NEW EXPLORER
            </span>
            <h1
              className="hud-em font-heading text-[56px] xl:text-[72px] font-medium leading-[0.95] tracking-[-0.035em] text-white"
              dangerouslySetInnerHTML={{ __html: 'Bắt đầu <em>hành trình</em>' }}
            />
            <p className="text-white/70 text-[16px] max-w-[500px] leading-[1.6]">
              Tạo tài khoản {APP_DISPLAY_NAME} — khám phá thiên văn qua mô phỏng 3D và lộ trình cá nhân hóa.
            </p>
          </motion.div>
        </>
      }
    >
      <AuthHudPanel>
        <AuthEyebrow label="// register / 01" />

        <h2
          className="font-heading text-white leading-[1.02]"
          style={{ fontSize: 'clamp(36px, 4vw, 56px)', letterSpacing: '-0.03em', fontWeight: 500 }}
          dangerouslySetInnerHTML={{
            __html: 'Bắt đầu <em style="font-style:italic;font-weight:300;color:var(--color-brand-amber)">hành trình</em>',
          }}
        />

        {phase === 'form' ? (
          <>
            <GoogleSignInButton redirectTo="/onboarding" />
            <AuthOrDivider />
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
              <AuthTextField label="Tên hiển thị" icon={User}>
                <input
                  type="text"
                  autoComplete="nickname"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Phi hành gia 007"
                  className={authInputClass}
                />
              </AuthTextField>
              <AuthTextField label="Email" icon={Mail}>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email của bạn"
                  required
                  className={authInputClass}
                />
              </AuthTextField>
              <AuthTextField
                label="Mật khẩu"
                icon={Lock}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white hover:text-ds-accent"
                  >
                    {showPassword ? <><EyeOff className="size-[13px]" /> Ẩn</> : <><Eye className="size-[13px]" /> Hiện</>}
                  </button>
                }
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`Ít nhất ${MIN_PASSWORD_LENGTH} ký tự`}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  className={authInputClass}
                />
              </AuthTextField>
              <p className="-mt-2 text-[12px] leading-[1.5] text-ds-subtle">
                Đã từng đăng ký bằng email trước đây? Đăng ký lại đúng email đó — sau khi xác nhận,
                tài khoản cũ cùng toàn bộ dữ liệu sẽ được giữ nguyên.
              </p>
              <AuthPrimaryButton type="submit" disabled={loading}>
                {loading ? 'Đang tạo…' : viText.nav.signUp}
              </AuthPrimaryButton>
            </form>
          </>
        ) : (
          <EmailCodeVerification
            email={pendingEmail}
            password={password}
            autoSend={verifyAutoSend}
            info={
              verifyAutoSend
                ? undefined
                : 'Chúng tôi đã gửi mã 6 số tới email của bạn. Nhập mã để hoàn tất đăng ký.'
            }
            onDone={finish}
            onBack={() => {
              setPhase('form')
              setError('')
            }}
          />
        )}

        <div className="lg:hidden text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ds-muted">
            Đã có tài khoản?{' '}
            <Link href="/login" className="text-ds-accent font-medium">
              Đăng nhập
            </Link>
          </p>
        </div>
      </AuthHudPanel>
    </AuthSplitLayout>
  )
}
