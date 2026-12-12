# auth

HTTP: `/auth/*`.

Public directory API for other features: `services/userDirectoryService.js` (`getDisplayNameMap`, `listActiveUserIds`, …).

FE mirror: `client/src/features/auth/public.ts`.

## Đăng nhập: Neon Auth (Managed Better Auth)

Danh tính do **Neon Auth** quản lý (email/mật khẩu, mã xác nhận email, quên mật khẩu,
Google). API không giữ mật khẩu mới; nó chỉ đổi JWT Neon lấy **phiên của app** như trước
(JWT `@galaxies/auth-shared` trong cookie HttpOnly `galaxies_session`, hoặc `token` trong
body cho native/dev), nên mọi feature khác (`authMiddleware`, `/auth/me`, vai trò) không đổi.

```
Browser ── @neon/neon-js/auth ──► Neon Auth (sign-in / sign-up / OTP / Google)
   │  getSession().session.token  (JWT EdDSA, 15 phút)
   └── POST /auth/neon { token } ──► API: verify JWKS → find-or-link User → Set-Cookie galaxies_session
```

`POST /auth/neon` (`schemas.neonLoginBody`, rate limit `authCredentialLimiter`):

1. `lib/neonAuthToken.js` verify chữ ký bằng JWKS (`jose`, chỉ `EdDSA`), `exp`, `iss`/`aud`
   (chấp nhận origin của `NEON_AUTH_BASE_URL` — theo tài liệu Neon — hoặc chính URL đó).
   Claim dùng: `sub` (fallback `id`), `email`, `name`, `emailVerified` (fallback
   `email_verified`), `image`, `banned`. Claim `role` của Neon **không** dùng — vai trò lấy từ Mongo.
2. `lib/neonUser.js` tìm/ liên kết user Mongo:
   - `neonAuthId === sub` → dùng luôn;
   - email trùng user cũ (Google/Firebase, local) → gắn `neonAuthId`, `provider = 'neon'`,
     giữ nguyên `_id`, vai trò, dữ liệu, `googleId`/`firebaseUid` — **chỉ khi `emailVerified`**;
   - không có → tạo user mới (`provider: 'neon'`), cũng yêu cầu email đã xác nhận.
   - Email chưa xác nhận → `403 NEON_EMAIL_NOT_VERIFIED` (client tự gửi mã OTP rồi thử lại).
3. Phát phiên app như `/auth/login` cũ (`sendSession`). Body thêm `created`/`linked`.

Lỗi: `401 NEON_TOKEN_INVALID`, `403 NEON_EMAIL_NOT_VERIFIED`, `403 ACCOUNT_DEACTIVATED`,
`400 NEON_EMAIL_REQUIRED`, `503 AUTH_UNAVAILABLE` (thiếu `NEON_AUTH_BASE_URL`).

Env: `NEON_AUTH_BASE_URL` (bắt buộc để bật), `NEON_AUTH_JWKS_URL` (tùy chọn, mặc định
`${NEON_AUTH_BASE_URL}/.well-known/jwks.json`). Client: `NEXT_PUBLIC_NEON_AUTH_URL`.

Đăng xuất: client gọi `authClient.signOut()` (Neon) **và** `POST /auth/logout` (xóa cookie app).
JWT Neon đã phát vẫn hợp lệ tới khi hết hạn (≤ 15 phút) nhưng chỉ dùng được để xin phiên mới
qua `/auth/neon`.

## Legacy (không còn link từ UI)

`/auth/register`, `/auth/register/verify-email`, `/auth/register/resend-verification`,
`/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/change-password`
vẫn chạy cho client cũ nhưng UI đã chuyển sang Neon. Mật khẩu băm cũ **không** chuyển được
sang Neon: người dùng email cũ dùng “Quên mật khẩu” (Neon) hoặc đăng ký lại cùng email — sau khi
xác nhận email, `/auth/neon` liên kết vào đúng user cũ. Firebase (`/auth/firebase`,
`firebase-admin`) đã gỡ; trường `firebaseUid`/`googleId` giữ lại để truy vết.

Test: `test/neonAuth.test.js` (khóa Ed25519 sinh tại chỗ + JWKS cục bộ, không mạng/DB).
