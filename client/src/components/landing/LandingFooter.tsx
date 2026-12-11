'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SiteLogo } from '@/components/ui/SiteLogo'
import { FEATURE_COURSES } from '@/lib/featureFlags'

const NAV_COLS = [
  {
    title: 'Khám phá',
    links: [
      { label: 'Khám phá 3D', href: '/explore' },
      { label: 'La bàn chòm sao', href: '/explore?view=sky' },
      { label: 'Lịch thiên văn', href: '/calendar' },
      { label: 'Bản đồ tri thức', href: '/tutorial/knowledge-map' },
    ],
  },
  {
    title: 'Học tập',
    links: [
      { label: 'Lộ trình học', href: '/tutorial' },
      ...(FEATURE_COURSES ? [{ label: 'Tất cả khóa học', href: '/courses' }] : []),
      { label: 'Cộng đồng', href: '/community' },
      { label: 'Tìm kiếm', href: '/search' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { label: 'Đăng nhập', href: '/login' },
      { label: 'Đăng ký', href: '/register' },
      { label: 'Bảng điều khiển', href: '/dashboard' },
      { label: 'Góp ý & liên hệ', href: '/community/phan-hoi-ung-dung' },
    ],
  },
]

export function LandingFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-[#03050c]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-grad-aurora opacity-30"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.12),transparent)]"
      />
      <div className="relative mx-auto max-w-[1280px] px-5 py-16 sm:px-8 md:py-20">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5 md:gap-12">
          <div className="col-span-2">
            <SiteLogo className="text-xl" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ds-muted">
              Nền tảng học thiên văn tương tác bằng tiếng Việt — mô phỏng 3D, la bàn chòm sao và lộ trình học có
              cấu trúc cho mọi người.
            </p>
            <Link
              href="/explore"
              className="group mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-ds-text transition-colors hover:border-ds-accent/40 hover:bg-ds-accent/10"
            >
              Bắt đầu khám phá
              <ArrowUpRight className="h-4 w-4 text-ds-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>

          {NAV_COLS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h4 className="mb-5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-ds-subtle">
                {col.title}
              </h4>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={`${col.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="text-sm text-ds-muted transition-colors hover:text-ds-text"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-7 md:flex-row">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ds-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" aria-hidden />
            Mọi hệ thống hoạt động bình thường
          </span>
          <span className="text-xs text-ds-subtle">
            © {new Date().getFullYear()} CosmoLearn. Tất cả quyền được bảo lưu.
          </span>
          <div className="flex gap-6 text-xs">
            <Link href="#" className="text-ds-subtle transition-colors hover:text-ds-text">
              Điều khoản
            </Link>
            <Link href="#" className="text-ds-subtle transition-colors hover:text-ds-text">
              Bảo mật
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
