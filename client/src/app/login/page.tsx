'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Sparkles, Mail, Lock, Info } from 'lucide-react'
import {
  AuthAlert,
  AuthEyebrow,
  AuthHudPanel,
  AuthOrDivider,
  AuthPrimaryButton,
  AuthSplitLayout,
  AuthTextField,
  authInputClass,
  completeNeonSignIn,
  describeNeonAuthError,
  EmailCodeVerification,
  getNeonAuthClient,
  GoogleSignInButton,
  NEON_NOT_CONFIGURED_MSG,
  safeRedirectPath,
} from '@/features/auth/public'
import { SiteLogo } from '@/components/ui/SiteLogo'
import { trackEvent } from '@/lib/analytics'
import { viText } from '@/messages/vi'

function initialErrorFromQuery(errorParam: string | null): string {
  if (!errorParam) return ''
  if (errorParam === 'email_unverified') return viText.auth.emailUnverified
  // `oauth_failed` (do app đặt) hoặc mã lỗi Better Auth gắn vào errorCallbackURL.
  return viText.auth.oauthFailed
}

function LoginPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(() => initialErrorFromQuery(searchParams.get('error')))
  const [loading, setLoading] = useState(false)
  const [phase, setPhase] = useState<'form' | 'verify'>('form')

  const redirectTo = safeRedirectPath(searchParams.get('redirect'))

  const finish = (created: boolean) => {
    trackEvent('login_success', { provider: 'neon' })
    router.push(created ? '/onboarding' : redirectTo)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const neon = await getNeonAuthClient()
    if (!neon) {
      setError(NEON_NOT_CONFIGURED_MSG)
      return
    }
    const emailNorm = email.trim().toLowerCase()
    setLoading(true)
    try {
      try {
        await neon.signIn.email({ email: emailNorm, password })
      } catch (err) {
        const info = describeNeonAuthError(err, viText.auth.signInFailed)
        if (info.kind === 'unverified') {
          setEmail(emailNorm)
          setPhase('verify')
          return
        }
        setError(info.message)
        return
      }
      const result = await completeNeonSignIn(neon)
      if (result.ok) {
        finish(result.created)
        return
      }
      if (result.code === 'NEON_EMAIL_NOT_VERIFIED') {
        setEmail(emailNorm)
        setPhase('verify')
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
            Bạn mới ở đây?{' '}
            <Link
              href="/register"
              className="inline-flex items-center gap-1 text-ds-accent font-medium transition-all"
              style={{
                textDecoration: 'underline',
                textDecorationColor: 'rgba(126,231,255,0.4)',
                textUnderlineOffset: '3px',
              }}
            >
              Đăng ký
              <Sparkles className="size-3.5" />
            </Link>
          </p>
        </motion.div>
      }
      hero={
        <>
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, type: 'spring' }}
            className="flex justify-start"
          >
            <SiteLogo className="text-2xl" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="flex flex-col gap-6"
          >
            <span
              className="cosmo-dark-panel rounded-xl hud-mono hud-mono-md inline-flex items-center gap-2.5 self-start px-3.5 py-2 text-[color:var(--color-accent)]"
              style={{ background: 'rgba(126,231,255,0.06)', border: '2px solid rgba(126,231,255,0.25)' }}
            >
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1" opacity="0.6" />
                <circle cx="12" cy="12" r="2" fill="var(--color-brand-amber)" />
                <circle cx="17.5" cy="12" r="1.2" fill="currentColor" />
              </svg>
              // ASTRONOMY OBSERVATORY
            </span>
            <h1
              className="hud-em font-heading text-[56px] xl:text-[72px] 2xl:text-[clamp(56px,6vw,96px)] font-medium leading-[0.95] tracking-[-0.035em] text-white"
              dangerouslySetInnerHTML={{ __html: 'Khám phá <em>vũ trụ</em>' }}
            />
            <p className="text-white/70 text-[16px] max-w-[500px] leading-[1.6]">
              <span className="font-semibold text-white">Cosmo Learn</span>
              <span className="text-white/50"> — </span>
              học thiên văn qua mô phỏng 3D tương tác. Tham gia cộng đồng và bắt đầu khám phá sao, hành tinh và thiên hà.
            </p>
          </motion.div>
        </>
      }
    >
      <AuthHudPanel>
        <AuthEyebrow label={phase === 'form' ? '// authenticate / 01' : '// verify email / 02'} />

        <h2
          className="font-heading text-white leading-[1.02]"
          style={{ fontSize: 'clamp(36px, 4vw, 56px)', letterSpacing: '-0.03em', fontWeight: 500 }}
          dangerouslySetInnerHTML={{
            __html: viText.auth.welcomeBack.replace(
              /(trở lại|back)/i,
              '<em style="font-style:italic;font-weight:300;color:var(--color-brand-amber)">$1</em>',
            ),
          }}
        />

        {phase === 'verify' ? (
          <EmailCodeVerification
            email={email}
            password={password}
            autoSend
            info="Tài khoản chưa xác nhận email. Chúng tôi gửi mã 6 số tới email của bạn."
            onDone={(r) => finish(r.created)}
            onBack={() => {
              setPhase('form')
              setError('')
            }}
          />
        ) : (
          <>
            <GoogleSignInButton redirectTo={redirectTo} />
            <AuthOrDivider />

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}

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
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white hover:text-ds-accent transition-colors"
                  >
                    {showPassword ? (
                      <><EyeOff className="size-[13px] text-white" strokeWidth={1.6} /> Ẩn</>
                    ) : (
                      <><Eye className="size-[13px] text-white" strokeWidth={1.6} /> Hiện</>
                    )}
                  </button>
                }
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  required
                  className={authInputClass}
                />
              </AuthTextField>

              <div className="-mt-2 flex justify-end">
                <Link
                  href="/forgot-password"
                  className="font-mono text-[11px] uppercase tracking-[0.18em] text-ds-accent hover:text-white"
                >
                  {viText.auth.forgotPassword}
                </Link>
              </div>

              <AuthPrimaryButton type="submit" disabled={loading}>
                {loading ? 'Đang đăng nhập...' : viText.auth.signIn}
              </AuthPrimaryButton>

              <div
                className="flex gap-2.5 px-4 py-3 text-[13px] leading-[1.55] text-ds-muted"
                style={{
                  background: 'rgba(126,231,255,0.05)',
                  border: '1px solid rgba(126,231,255,0.18)',
                  clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
                }}
              >
                <Info className="size-4 shrink-0 mt-0.5 text-ds-accent" strokeWidth={1.6} aria-hidden />
                {/* Chỉ người dùng cũ cần đọc — thu gọn để người mới không bị rối. */}
                <details className="group">
                  <summary className="cursor-pointer list-none font-medium text-ds-text marker:hidden">
                    Từng có tài khoản email trước đây?
                  </summary>
                  <p className="mt-1.5">{viText.auth.legacyAccountNotice}</p>
                </details>
              </div>

              <div className="lg:hidden text-center">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ds-muted">
                  Bạn mới ở đây?{' '}
                  <Link
                    href="/register"
                    className="text-ds-accent font-medium"
                    style={{ textDecoration: 'underline', textDecorationColor: 'rgba(126,231,255,0.4)', textUnderlineOffset: '3px' }}
                  >
                    Đăng ký
                  </Link>
                </p>
              </div>
            </form>
          </>
        )}
      </AuthHudPanel>
    </AuthSplitLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="relative z-10 text-ds-text w-full flex items-center justify-center">
          <p className="text-ds-subtle">{viText.common.loading}</p>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  )
}
