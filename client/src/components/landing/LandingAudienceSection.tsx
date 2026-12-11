'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { GraduationCap, Presentation, Telescope } from 'lucide-react'

const AUDIENCES = [
  {
    icon: GraduationCap,
    title: 'Học sinh, sinh viên',
    body: 'Hiểu bài Vật lý – Địa lý bằng hình ảnh: vì sao có mùa, vì sao Mặt Trăng có pha, các hành tinh khác nhau thế nào.',
    cta: { label: 'Bắt đầu lộ trình', href: '/tutorial' },
  },
  {
    icon: Presentation,
    title: 'Giáo viên & CLB thiên văn',
    body: 'Chiếu mô phỏng 3D lên lớp, đổi nơi quan sát sang Bắc Cực hay xích đạo để minh họa — miễn phí, chạy ngay trên trình duyệt.',
    cta: { label: 'Mở la bàn ở Bắc Cực', href: '/explore?view=sky&site=north-pole&target=constellation-western-ursa-minor' },
  },
  {
    icon: Telescope,
    title: 'Người mới yêu bầu trời',
    body: 'Chưa từng cầm kính thiên văn? Bắt đầu bằng việc tìm Lạp Hộ, Bắc Đẩu và các hành tinh sáng ngay trên bầu trời nhà mình.',
    cta: { label: 'Xem lịch thiên văn', href: '/calendar' },
  },
]

export function LandingAudienceSection() {
  return (
    <section
      className="relative border-t border-white/[0.06] py-20 md:py-24"
      style={{ background: 'var(--sp-bg, #05070d)' }}
      aria-labelledby="landing-audience-title"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <h2
          id="landing-audience-title"
          className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl"
        >
          Dành cho bất kỳ ai từng ngước nhìn lên trời
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {AUDIENCES.map((a, i) => {
            const Icon = a.icon
            return (
              <motion.div
                key={a.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.45 }}
                className="flex flex-col rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6"
              >
                <Icon className="h-6 w-6 text-amber-200/80" />
                <h3 className="mt-4 text-lg font-semibold text-white">{a.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{a.body}</p>
                <Link
                  href={a.cta.href}
                  className="mt-auto pt-5 text-sm font-semibold text-amber-200/90 underline-offset-4 hover:underline"
                >
                  {a.cta.label} →
                </Link>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
