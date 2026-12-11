/**
 * Cờ tính năng phía client (đọc lúc build — `NEXT_PUBLIC_*`).
 *
 * FEATURE_COURSES — Khóa học (catalog, học khóa, lớp, thanh toán khóa). Tạm TẮT mặc định: sản phẩm tập trung
 * vào Lộ trình học + Khám phá 3D + Bách khoa. Code giữ nguyên; Studio/Admin vẫn quản lý được khóa học.
 * Bật lại: `NEXT_PUBLIC_FEATURE_COURSES=1` rồi build lại.
 */
export const FEATURE_COURSES = process.env.NEXT_PUBLIC_FEATURE_COURSES === '1'

/** Đường dẫn học viên của Khóa học — bị chuyển hướng khi tắt (middleware). */
export const COURSE_LEARNER_PATH_PREFIXES = ['/courses', '/my-courses'] as const

export function isCourseLearnerHref(href: string | null | undefined): boolean {
  if (!href) return false
  const path = href.split(/[?#]/)[0]
  return COURSE_LEARNER_PATH_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
}
