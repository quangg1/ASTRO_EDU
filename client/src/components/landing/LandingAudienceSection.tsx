'use client'

import { motion, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, GraduationCap, Presentation, Telescope } from 'lucide-react'
import { SectionHeader } from '@/design-system'

const AUDIENCES = [
  {
    icon: GraduationCap,
    tag: 'Học sinh · Sinh viên',
    title: 'Hiểu bài bằng hình ảnh',
    body: 'Vì sao có mùa, vì sao Mặt Trăng có pha, các hành tinh khác nhau thế nào — nhìn tận mắt thay vì học thuộc.',
    cta: { label: 'Bắt đầu lộ trình', href: '/tutorial' },
    rgb: '126,231,255',
  },
  {
    icon: Presentation,
    tag: 'Giáo viên · CLB thiên văn',
    title: 'Chiếu mô phỏng lên lớp',
    body: 'Đổi nơi quan sát sang Bắc Cực hay xích đạo để minh họa — miễn phí, chạy ngay trên trình duyệt, không cần cài đặt.',
    cta: { label: 'Mở la bàn ở Bắc Cực', href: '/explore?view=sky&site=north-pole&target=constellation-western-ursa-minor' },
    rgb: '167,139,250',
  },
  {
    icon: Telescope,
    tag: 'Người mới yêu bầu trời',
    title: 'Tìm ngôi sao đầu tiên',
    body: 'Chưa từng cầm kính thiên văn? Bắt đầu bằng việc tìm Lạp Hộ, Bắc Đẩu và các hành tinh sáng ngay trên bầu trời nhà mình.',
    cta: { label: 'Xem lịch thiên văn', href: '/calendar' },
    rgb: '255,181,71',
  },
]

export function LandingAudienceSection() {
  const reduce = useReducedMotion()
  return (
    <section
      className="relative border-t border-white/[0.05] bg-ds-base py-24 md:py-32"
      aria-labelledby="landing-audience-title"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <SectionHeader
          id="landing-audience-title"
          eyebrow="Dành cho ai"
          title="Dành cho bất kỳ ai từng ngước nhìn lên trời"
          align="center"
        />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {AUDIENCES.map((a, i) => {
            const Icon = a.icon
            return (
              <motion.div
                key={a.title}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  href={a.cta.href}
                  className="ds-lift group relative flex h-full flex-col overflow-hidden rounded-ds-panel border border-white/[0.07] bg-ds-surface/70 p-7"
                >
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-px opacity-70"
                    style={{ background: `linear-gradient(90deg, transparent, rgba(${a.rgb},0.8), transparent)` }}
                  />
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ color: `rgb(${a.rgb})`, background: `rgba(${a.rgb},0.1)` }}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ds-subtle">{a.tag}</p>
                  <h3 className="mt-2 font-heading text-xl font-semibold text-ds-text">{a.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-ds-muted">{a.body}</p>
                  <span
                    className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold"
                    style={{ color: `rgb(${a.rgb})` }}
                  >
                    {a.cta.label}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
