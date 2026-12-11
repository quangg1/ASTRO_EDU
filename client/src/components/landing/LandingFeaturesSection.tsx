'use client'

import { motion, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import type { MouseEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight, Bot, CalendarDays, Compass, Orbit, Route, Users } from 'lucide-react'
import { SectionHeader } from '@/design-system'
import { cn } from '@/lib/cn'

type Feature = {
  id: string
  icon: LucideIcon
  eyebrow: string
  title: string
  body: string
  points: string[]
  href: string
  cta: string
  /** RGB của màu nhấn (glow, icon, spotlight). */
  rgb: string
  /** Ô rộng (bento 2 cột trên desktop). */
  wide?: boolean
}

const FEATURES: Feature[] = [
  {
    id: 'solar',
    icon: Orbit,
    eyebrow: 'Khám phá 3D',
    title: 'Hệ Mặt Trời trong lòng bàn tay',
    body: 'Bay tới từng hành tinh và vệ tinh của chúng. Tua nhanh thời gian để thấy quỹ đạo vận hành, rồi mở bảng tri thức và quiz ngay tại chỗ.',
    points: ['Vị trí hành tinh theo ngày thật', 'Lịch sử Trái Đất 4,6 tỉ năm', 'Bản đồ hàng nghìn thiên hà'],
    href: '/explore',
    cta: 'Mở Khám phá 3D',
    rgb: '255,160,70',
    wide: true,
  },
  {
    id: 'sky',
    icon: Compass,
    eyebrow: 'La bàn chòm sao',
    title: 'Bầu trời đêm nay, ở bất kỳ đâu',
    body: 'Chọn Hà Nội, Đà Lạt hay sa mạc Atacama — xem đúng các vì sao, hành tinh và Mặt Trăng đang ở hướng nào.',
    points: ['88 chòm sao IAU', 'Giờ mọc – lặn theo nơi bạn đứng'],
    href: '/explore?view=sky',
    cta: 'Ngắm bầu trời',
    rgb: '96,200,255',
  },
  {
    id: 'path',
    icon: Route,
    eyebrow: 'Lộ trình học',
    title: '6 module, từ Trái Đất tới vũ trụ học',
    body: 'Mỗi chủ đề có ba tầng Cơ bản – Cơ chế – Chuyên sâu. Tiến độ lưu theo từng bài, bài học nối thẳng sang mô phỏng 3D.',
    points: ['Học theo nhịp của bạn', 'Quiz & huy hiệu'],
    href: '/tutorial',
    cta: 'Xem lộ trình',
    rgb: '255,196,90',
  },
  {
    id: 'ai',
    icon: Bot,
    eyebrow: 'Gia sư AI Cosmo',
    title: 'Hỏi gì cũng được, lúc nào cũng được',
    body: 'Cosmo biết bạn đang xem hành tinh hay chòm sao nào để giải thích đúng ngữ cảnh — bằng tiếng Việt, dễ hiểu, kèm gợi ý bài học tiếp theo.',
    points: ['Hiểu ngữ cảnh màn hình', 'Gợi ý bài học tiếp theo', 'Quiz ngắn sau mỗi khái niệm'],
    href: '/explore',
    cta: 'Thử hỏi Cosmo',
    rgb: '167,139,250',
    wide: true,
  },
  {
    id: 'calendar',
    icon: CalendarDays,
    eyebrow: 'Lịch thiên văn',
    title: 'Không bỏ lỡ đêm đẹp nào',
    body: 'Mưa sao băng, nguyệt thực, hành tinh giao hội… mỗi sự kiện có giờ xem và nút mở thẳng trên la bàn.',
    points: ['Sự kiện 30 ngày tới', 'Mở trên bầu trời 3D'],
    href: '/calendar',
    cta: 'Xem lịch',
    rgb: '52,211,153',
  },
  {
    id: 'community',
    icon: Users,
    eyebrow: 'Cộng đồng',
    title: 'Ngắm sao cùng nhau',
    body: 'Chia sẻ ảnh chụp bầu trời, hỏi đáp kinh nghiệm quan sát và cùng học với những người yêu thiên văn khắp Việt Nam.',
    points: ['Thảo luận theo chủ đề', 'Khóa học & cohort có giảng viên'],
    href: '/community',
    cta: 'Vào cộng đồng',
    rgb: '244,114,182',
    wide: true,
  },
]

function trackSpotlight(e: MouseEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}

export function LandingFeaturesSection() {
  const reduce = useReducedMotion()
  return (
    <section
      id="features"
      className="relative scroll-mt-20 border-t border-white/[0.05] bg-ds-base py-24 md:py-32"
      aria-labelledby="landing-features-title"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_50%_60%_at_50%_0%,rgba(124,92,255,0.12),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <SectionHeader
          id="landing-features-title"
          eyebrow="Mọi thứ để bắt đầu"
          title={
            <>
              Một vũ trụ, <span className="text-gradient-aurora">sáu cách</span> để khám phá
            </>
          }
          description="Nhìn tận mắt trong không gian 3D, đối chiếu với bầu trời thật, rồi học sâu theo lộ trình — tất cả trong một nơi, miễn phí để bắt đầu."
        />

        <motion.div
          className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          initial={reduce ? false : 'hidden'}
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        >
          {FEATURES.map((f) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.id}
                className={cn(f.wide && 'lg:col-span-2')}
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
                }}
              >
                <Link
                  href={f.href}
                  onMouseMove={trackSpotlight}
                  style={{ ['--spot' as string]: `rgb(${f.rgb})` }}
                  className="ds-lift group relative flex h-full min-h-[280px] flex-col overflow-hidden rounded-ds-panel border border-white/[0.07] bg-[linear-gradient(170deg,rgba(17,24,48,0.9),rgba(8,12,26,0.9))] p-6 sm:p-8"
                >
                  <div aria-hidden className="ds-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  {/* quầng màu góc */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-60 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
                    style={{ background: `radial-gradient(closest-side, rgba(${f.rgb},0.28), transparent)` }}
                  />
                  {f.wide ? (
                    <Icon
                      aria-hidden
                      strokeWidth={0.6}
                      className="pointer-events-none absolute -bottom-10 -right-6 hidden h-64 w-64 opacity-[0.07] transition-[opacity,transform] duration-700 group-hover:rotate-12 group-hover:opacity-[0.12] lg:block"
                      style={{ color: `rgb(${f.rgb})` }}
                    />
                  ) : null}

                  <div className="relative flex items-center justify-between gap-3">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                      style={{
                        color: `rgb(${f.rgb})`,
                        background: `rgba(${f.rgb},0.1)`,
                        borderColor: `rgba(${f.rgb},0.28)`,
                        boxShadow: `0 0 24px -6px rgba(${f.rgb},0.5)`,
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-ds-subtle transition-all duration-ds-base group-hover:border-white/25 group-hover:bg-white/[0.06] group-hover:text-ds-text">
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>

                  <p className="relative mt-7 font-mono text-[11px] font-medium uppercase tracking-[0.18em]" style={{ color: `rgb(${f.rgb})` }}>
                    {f.eyebrow}
                  </p>
                  <h3
                    className={cn(
                      'relative mt-2 font-heading font-semibold leading-snug tracking-tight text-ds-text',
                      f.wide ? 'text-2xl sm:text-[1.75rem] lg:max-w-[70%]' : 'text-xl sm:text-2xl',
                    )}
                  >
                    {f.title}
                  </h3>
                  <p className={cn('relative mt-3 text-[15px] leading-relaxed text-ds-muted', f.wide && 'lg:max-w-[62%]')}>
                    {f.body}
                  </p>
                  <ul className="relative mt-5 flex flex-wrap gap-1.5">
                    {f.points.map((p) => (
                      <li
                        key={p}
                        className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[12px] text-ds-muted"
                      >
                        {p}
                      </li>
                    ))}
                  </ul>
                  <span className="relative mt-auto inline-flex items-center gap-1.5 pt-7 text-sm font-semibold text-ds-text">
                    {f.cta}
                    <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
