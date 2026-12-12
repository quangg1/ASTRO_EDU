/**
 * Neon Auth (Managed Better Auth) — browser client.
 *
 * App dùng Next 14 nên KHÔNG dùng `@neon/auth/next` (createNeonAuth / auth.handler /
 * middleware cần Next >= 16). Browser gọi thẳng Auth URL của branch; sau khi đăng nhập,
 * JWT Neon được đổi lấy phiên app qua `POST /auth/neon` (xem `neonAuthFlow.ts`).
 *
 * Import qua `@neon/neon-js/auth` (re-export nguyên `@neon/auth`, đúng như quickstart Neon):
 * cài `@neon/auth` trực tiếp làm npm báo ERESOLVE vì peer tùy chọn `next >= 16`.
 *
 * Chỉ tạo client trên trình duyệt. Khởi tạo client cũng là bước hoàn tất OAuth popup
 * (khi app chạy trong iframe): trang `/auth/callback` mở trong popup sẽ tự postMessage rồi đóng.
 *
 * SDK (~140 KB gzip) được nạp động: barrel `features/auth/public` được import ở khắp nơi
 * (AppHeader, …) nên không được kéo SDK vào bundle chung.
 */

/** Next chỉ inline `process.env.NEXT_PUBLIC_*` khi viết tên tĩnh. */
const NEON_AUTH_URL = (process.env.NEXT_PUBLIC_NEON_AUTH_URL || '').trim().replace(/\/+$/, '')

const looksLikeJwt = (value: unknown): value is string =>
  typeof value === 'string' && value.split('.').length === 3 && value.length > 40

/**
 * JWT Neon trả kèm header `set-auth-jwt` (sign-in, get-session, …). Giữ bản mới nhất làm
 * dự phòng khi trình duyệt chặn cookie bên thứ ba (Safari): khi đó `getSession()` không đọc
 * được phiên nhưng phản hồi đăng nhập vẫn mang JWT.
 */
let lastHeaderJwt: { token: string; at: number } | null = null
const HEADER_JWT_MAX_AGE_MS = 10 * 60 * 1000

function rememberJwtFromResponse(ctx: { response: Response }) {
  const jwt = ctx.response.headers.get('set-auth-jwt')
  if (looksLikeJwt(jwt)) lastHeaderJwt = { token: jwt, at: Date.now() }
}

async function createClient() {
  const [{ createAuthClient }, { BetterAuthReactAdapter }] = await Promise.all([
    import('@neon/neon-js/auth'),
    import('@neon/neon-js/auth/react/adapters'),
  ])
  return createAuthClient(NEON_AUTH_URL, {
    adapter: BetterAuthReactAdapter({ fetchOptions: { onSuccess: rememberJwtFromResponse } }),
  })
}

export type NeonAuthClient = Awaited<ReturnType<typeof createClient>>

let pending: Promise<NeonAuthClient> | null = null

export function isNeonAuthConfigured(): boolean {
  return /^https?:\/\//i.test(NEON_AUTH_URL)
}

/** Null khi chạy SSR, thiếu `NEXT_PUBLIC_NEON_AUTH_URL` hoặc không tải được SDK. Không throw. */
export async function getNeonAuthClient(): Promise<NeonAuthClient | null> {
  if (typeof window === 'undefined' || !isNeonAuthConfigured()) return null
  if (!pending) pending = createClient()
  try {
    return await pending
  } catch (err) {
    pending = null
    console.error('[auth] Neon Auth SDK load failed:', err)
    return null
  }
}

/** Header nội bộ của SDK: bỏ qua cache phiên 60 s để lấy JWT mới (sau xác nhận email, …). */
const FORCE_FETCH = { headers: { 'X-Force-Fetch': '1' } }

/**
 * JWT Neon (EdDSA, 15 phút) của phiên hiện tại:
 *   1. `getSession().session.token` (SDK gắn header `set-auth-jwt` vào đó) — cách Neon khuyên dùng;
 *   2. `token()`;
 *   3. JWT từ header của phản hồi đăng nhập gần nhất (cookie bên thứ ba bị chặn).
 * Null nếu chưa đăng nhập Neon.
 */
export async function getNeonJwt(client: NeonAuthClient): Promise<string | null> {
  try {
    const { data } = await client.getSession({ fetchOptions: FORCE_FETCH })
    const fromSession = data?.session?.token
    if (looksLikeJwt(fromSession)) return fromSession
  } catch {
    /* thử cách tiếp theo */
  }
  try {
    const { data } = await client.token({ fetchOptions: FORCE_FETCH })
    if (looksLikeJwt(data?.token)) return data.token
  } catch {
    /* thử cách tiếp theo */
  }
  if (lastHeaderJwt && Date.now() - lastHeaderJwt.at < HEADER_JWT_MAX_AGE_MS) return lastHeaderJwt.token
  return null
}

/** Đăng xuất Neon — không bao giờ throw (đăng xuất app vẫn phải chạy tiếp). */
export async function signOutOfNeon(): Promise<void> {
  lastHeaderJwt = null
  try {
    const client = await getNeonAuthClient()
    if (!client) return
    await client.signOut()
  } catch {
    /* phiên Neon đã hết / mạng lỗi — bỏ qua */
  }
}

/** URL tuyệt đối trên origin của app (Neon redirect về đây — origin phải là trusted domain). */
export function appUrl(path: string): string {
  return new URL(path, window.location.origin).toString()
}

/** Chỉ chấp nhận đường dẫn nội bộ (`/x`), chặn open-redirect `//host` hay `https://…`. */
export function safeRedirectPath(raw: string | null | undefined, fallback = '/dashboard'): string {
  const value = String(raw || '').trim()
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  return value
}
