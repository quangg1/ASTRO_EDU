/**
 * Public surface for the auth domain — other features import from here only
 * (not `./api/*` deep paths).
 *
 * Three groups:
 *   1. Token + session helpers (sync, no fetch).
 *   2. Self-service auth actions (login/register/profile/password).
 *   3. User-facing teacher-application actions (admin-side ones live in
 *      `features/admin/public`).
 *
 * @see DOMAIN_MAP.md §3 (cross-domain import rule)
 */

// 1. Token + identity (sync helpers + store) -----------------------------------
export {
  getToken,
  setToken,
  clearToken,
  logout,
  hasClientSession,
  getUserFromStoredToken,
} from './api/authApi'
export {
  handleAuthUnauthorized,
  mapAuthApiError,
  verifyCookieSessionAfterAuth,
  SESSION_COOKIE_FAILED_MSG,
  SESSION_EXPIRED_MSG,
  isUnauthorizedResponse,
} from './lib/authSessionSync'
export type { AuthUser, AuthResponse } from './api/authApi'
export { useAuthStore } from './stores/useAuthStore'

// 2. Self-service auth actions -------------------------------------------------
// Danh tính: Neon Auth (Managed Better Auth). Trang app/{login,register,forgot-password,
// reset-password,auth/callback} dùng các luồng bên dưới; phiên app vẫn là JWT của API
// (POST /auth/neon). Các endpoint mật khẩu cục bộ cũ của API không còn client gọi.
export {
  fetchMe,
  loginWithNeonToken,
  updateProfile,
  changePassword,
  deactivateMyAccount,
} from './api/authApi'
export type { NeonLoginResponse } from './api/authApi'
export {
  getNeonAuthClient,
  isNeonAuthConfigured,
  signOutOfNeon,
  safeRedirectPath,
  appUrl,
} from './lib/neonAuthClient'
export type { NeonAuthClient } from './lib/neonAuthClient'
export {
  completeNeonSignIn,
  describeNeonAuthError,
  sendEmailVerificationCode,
  startGoogleSignIn,
  NEON_NOT_CONFIGURED_MSG,
} from './lib/neonAuthFlow'
export type { NeonSignInResult, NeonAuthErrorInfo, NeonErrorKind } from './lib/neonAuthFlow'

// 3. Teacher-application — user-facing side ------------------------------------
// Admin-side review APIs live in `features/admin/public` to keep the audience
// boundary explicit.
export {
  submitTeacherApplication,
  fetchMyTeacherApplicationStatus,
  markTeacherApplicationCvReviewed,
  // Admin review (prefer `@/features/admin/public` for app/admin consumers)
  fetchAdminTeacherApplications,
  reviewTeacherApplication,
} from './api/teacherApplicationsApi'
export type {
  TeacherApplication,
  TeacherApplicationWithUser,
  TeacherApplicationSubmitBody,
} from './api/teacherApplicationsApi'
export {
  uploadTeacherApplicationCv,
  uploadTeacherApplicationCertificate,
  uploadAvatarForApplication,
} from './api/teacherApplicationMediaApi'
export {
  fetchMyTeacherProfile,
  updateMyTeacherProfile,
} from './api/teacherProfileApi'
export type { PublicTeacherProfile } from './api/teacherProfileApi'
export { uploadProfileAvatar } from './api/avatarUploadApi'
export type { AvatarUploadResult } from './api/avatarUploadApi'

// UI leaves (do not re-export modules that import this barrel)
export {
  AuthSplitLayout,
  AuthSingleColumnLayout,
  AuthFloatingParticles,
  AuthStarfield,
  AuthHudPanel,
  AuthEyebrow,
  AuthOrDivider,
  AuthProgressBar,
  AuthAlert,
  AuthPrimaryButton,
  AuthTextField,
  authInputClass,
} from './ui/AuthFlowShell'
export { UniversitySearchField } from './ui/UniversitySearchField'
export { AuthProvider } from './ui/AuthProvider'
export { GoogleSignInButton } from './ui/GoogleSignInButton'
export { EmailCodeVerification } from './ui/EmailCodeVerification'
export { ApplyTeacherForm } from './ui/ApplyTeacherForm'
