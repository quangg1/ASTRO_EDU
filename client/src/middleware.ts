import { NextResponse, type NextRequest } from 'next/server'

/**
 * Khóa học đang tạm tắt (lib/featureFlags.ts): link cũ / bookmark / bài chia sẻ vào /courses, /my-courses
 * chuyển về Lộ trình học thay vì trang trống. Bật lại bằng NEXT_PUBLIC_FEATURE_COURSES=1.
 */
export function middleware(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_FEATURE_COURSES === '1') return NextResponse.next()
  const url = request.nextUrl.clone()
  url.pathname = '/tutorial'
  url.search = ''
  return NextResponse.redirect(url, 307)
}

export const config = {
  matcher: ['/courses', '/courses/:path*', '/my-courses', '/my-courses/:path*'],
}
