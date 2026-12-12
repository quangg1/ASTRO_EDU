/**
 * Các luồng đăng nhập Neon Auth dùng chung cho trang login / register / forgot / reset /
 * callback. Mỗi luồng kết thúc bằng `completeNeonSignIn()`:
 *   JWT Neon → POST /auth/neon → cookie phiên app → /auth/me → store.
 */
import { loginWithNeonToken, type AuthUser } from '../api/authApi'
import { verifyCookieSessionAfterAuth } from './authSessionSync'
import { useAuthStore } from '../stores/useAuthStore'
import { getNeonAuthClient, getNeonJwt, appUrl, type NeonAuthClient } from './neonAuthClient'

export const NEON_NOT_CONFIGURED_MSG =
  'Đăng nhập chưa sẵn sàng (thiếu NEXT_PUBLIC_NEON_AUTH_URL hoặc không tải được mô-đun đăng nhập). Tải lại trang hoặc liên hệ quản trị viên.'

export type NeonErrorKind =
  | 'invalid_credentials'
  | 'unverified'
  | 'exists'
  | 'weak_password'
  | 'invalid_code'
  | 'expired_code'
  | 'too_many_attempts'
  | 'rate_limited'
  | 'invalid_email'
  | 'invalid_reset_token'
  | 'untrusted_origin'
  | 'network'
  | 'popup'
  | 'unknown'

export type NeonAuthErrorInfo = { kind: NeonErrorKind; message: string }

type ErrorLike = {
  code?: unknown
  status?: unknown
  message?: unknown
  error?: { code?: unknown; message?: unknown; status?: unknown } | unknown
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Lỗi SDK: `.code` đã chuẩn hóa (snake_case) + `.error.code` gốc của Better Auth (UPPER_CASE). */
export function describeNeonAuthError(err: unknown, fallback = 'Đã có lỗi xảy ra. Vui lòng thử lại.'): NeonAuthErrorInfo {
  const e = (err && typeof err === 'object' ? err : {}) as ErrorLike
  const inner = (e.error && typeof e.error === 'object' ? e.error : {}) as { code?: unknown; message?: unknown; status?: unknown }
  const raw = str(inner.code).toUpperCase()
  const code = str(e.code).toLowerCase()
  const status = Number(inner.status ?? e.status) || 0
  const message = `${str(e.message)} ${str(inner.message)}`.toLowerCase()

  if (err instanceof TypeError && /fetch|network|load failed/i.test(String(err.message))) {
    return { kind: 'network', message: 'Không kết nối được máy chủ đăng nhập. Kiểm tra mạng rồi thử lại.' }
  }
  if (/popup/.test(message)) {
    return { kind: 'popup', message: 'Cửa sổ đăng nhập Google bị chặn hoặc đã đóng. Cho phép popup rồi thử lại.' }
  }
  if (raw === 'INVALID_ORIGIN' || /invalid (origin|domain)|untrusted/.test(message)) {
    return {
      kind: 'untrusted_origin',
      message: 'Tên miền này chưa được Neon Auth tin cậy (trusted domain). Báo quản trị viên thêm tên miền.',
    }
  }
  if (raw === 'INVALID_OTP' || /invalid otp/.test(message)) {
    return { kind: 'invalid_code', message: 'Mã xác nhận không đúng. Kiểm tra lại 6 chữ số trong email.' }
  }
  if (raw === 'OTP_EXPIRED' || /otp expired/.test(message)) {
    return { kind: 'expired_code', message: 'Mã xác nhận đã hết hạn. Bấm «Gửi lại mã» để nhận mã mới.' }
  }
  if (raw === 'TOO_MANY_ATTEMPTS' || /too many attempts/.test(message)) {
    return { kind: 'too_many_attempts', message: 'Nhập sai quá nhiều lần. Bấm «Gửi lại mã» để nhận mã mới.' }
  }
  if (raw === 'INVALID_TOKEN' && /reset|password/.test(message)) {
    return { kind: 'invalid_reset_token', message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' }
  }
  if (raw === 'EMAIL_NOT_VERIFIED' || code === 'email_not_confirmed') {
    return { kind: 'unverified', message: 'Email chưa được xác nhận. Nhập mã 6 số đã gửi tới email để tiếp tục.' }
  }
  if (raw.startsWith('USER_ALREADY_EXISTS') || code === 'user_already_exists' || code === 'email_exists') {
    return {
      kind: 'exists',
      message: 'Email này đã được đăng ký. Hãy đăng nhập, hoặc dùng «Quên mật khẩu» nếu không nhớ mật khẩu.',
    }
  }
  if (raw === 'PASSWORD_TOO_SHORT' || (code === 'weak_password' && /short/.test(message))) {
    return { kind: 'weak_password', message: 'Mật khẩu quá ngắn — cần ít nhất 8 ký tự.' }
  }
  if (raw === 'PASSWORD_TOO_LONG') {
    return { kind: 'weak_password', message: 'Mật khẩu quá dài.' }
  }
  if (code === 'weak_password') {
    return { kind: 'weak_password', message: 'Mật khẩu chưa đủ mạnh — dùng ít nhất 8 ký tự.' }
  }
  if (raw === 'INVALID_EMAIL' || code === 'email_address_invalid') {
    return { kind: 'invalid_email', message: 'Email không hợp lệ.' }
  }
  if (raw === 'INVALID_EMAIL_OR_PASSWORD' || raw === 'INVALID_PASSWORD' || code === 'invalid_credentials') {
    return { kind: 'invalid_credentials', message: 'Email hoặc mật khẩu không đúng.' }
  }
  if (status === 429 || code.startsWith('over_')) {
    return { kind: 'rate_limited', message: 'Bạn thao tác quá nhanh. Đợi một lát rồi thử lại.' }
  }
  return { kind: 'unknown', message: fallback }
}

export type NeonSignInResult =
  | { ok: true; user: AuthUser; created: boolean; linked: boolean }
  | { ok: false; error: string; code?: string }

/**
 * Đổi phiên Neon hiện tại lấy phiên app. Gọi sau `signIn.email`, `signUp.email` (đã có
 * session), xác nhận OTP, hoặc trên `/auth/callback` sau Google.
 */
export async function completeNeonSignIn(client?: NeonAuthClient | null): Promise<NeonSignInResult> {
  const neon = client ?? (await getNeonAuthClient())
  if (!neon) return { ok: false, error: NEON_NOT_CONFIGURED_MSG, code: 'NEON_NOT_CONFIGURED' }

  const jwt = await getNeonJwt(neon)
  if (!jwt) {
    return {
      ok: false,
      code: 'NEON_NO_SESSION',
      error:
        'Không đọc được phiên đăng nhập. Nếu trình duyệt chặn cookie bên thứ ba (Safari, chế độ riêng tư), hãy cho phép rồi thử lại.',
    }
  }

  let res
  try {
    res = await loginWithNeonToken(jwt)
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', code: 'NETWORK' }
  }
  if (!res.success || !res.user) {
    return { ok: false, error: res.error || 'Đăng nhập thất bại', code: res.code }
  }

  const session = await verifyCookieSessionAfterAuth(res.user)
  if (!session.ok || !session.user) {
    return { ok: false, error: session.error || 'Phiên đăng nhập không lưu được. Thử lại.', code: 'SESSION_COOKIE' }
  }
  useAuthStore.getState().setUser(session.user)
  return { ok: true, user: session.user, created: Boolean(res.created), linked: Boolean(res.linked) }
}

/** Google qua Neon: điều hướng toàn trang (hoặc popup trong iframe) rồi về `/auth/callback`. */
export async function startGoogleSignIn(redirectTo: string): Promise<void> {
  const neon = await getNeonAuthClient()
  if (!neon) throw new Error(NEON_NOT_CONFIGURED_MSG)
  await neon.signIn.social({
    provider: 'google',
    callbackURL: appUrl(`/auth/callback?redirect=${encodeURIComponent(redirectTo)}`),
    errorCallbackURL: appUrl('/login?error=oauth_failed'),
  })
}

/** Gửi mã OTP xác nhận email (chuỗi rỗng = thành công). */
export async function sendEmailVerificationCode(email: string): Promise<string> {
  const neon = await getNeonAuthClient()
  if (!neon) return NEON_NOT_CONFIGURED_MSG
  try {
    await neon.emailOtp.sendVerificationOtp({ email, type: 'email-verification' })
    return ''
  } catch (err) {
    return describeNeonAuthError(err, 'Không gửi được mã xác nhận. Thử lại sau.').message
  }
}
