'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight, Bot, CalendarDays, Compass, Orbit, Route, Users } from 'lucide-react'

type Feature = {
  id: string
  icon: LucideIcon
  eyebrow: string
  title: string
  body: string
  points: string[]
  href: string
  cta: string
  /** Tailwind gradient cho vầng sáng góc thẻ. */
  glow: string
  iconTone: string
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
    glow: 'from-orange-500/25',
    iconTone: 'text-orange-300 bg-orange-500/10 border-orange-400/25',
  },
  {
    id: 'sky',
    icon: Compass,
    eyebrow: 'La bàn chòm sao',
    title: 'Bầu trời đêm nay, ở bất kỳ đâu',
    body: 'Chọn Hà Nội, Đà Lạt hay sa mạc Atacama — xem đúng các vì sao, hành tinh và Mặt Trăng đang ở hướng nào, kèm câu chuyện và cách tìm từng chòm.',
    points: ['88 chòm sao IAU', 'Giờ mọc – lặn theo nơi bạn đứng', 'Mô phỏng ô nhiễm ánh sáng'],
    href: '/explore?view=sky',
    cta: 'Ngắm bầu trời',
    glow: 'from-sky-500/25',
    iconTone: 'text-sky-300 bg-sky-500/10 border-sky-400/25',
  },
  {
    id: 'path',
    icon: Route,
    eyebrow: 'Lộ trình học',
    title: '6 module, từ Trái Đất tới vũ trụ học',
    body: 'Mỗi chủ đề có ba tầng Cơ bản – Cơ chế – Chuyên sâu. Tiến độ được lưu theo từng bài, bài học nối thẳng sang mô phỏng 3D.',
    points: ['Học theo nhịp của bạn', 'Quiz & huy hiệu'],
    href: '/tutorial',
    cta: 'Xem lộ trình',
    glow: 'from-amber-500/20',
    iconTone: 'text-amber-300 bg-amber-500/10 border-amber-400/25',
  },
  {
    id: 'ai',
    icon: Bot,
    eyebrow: 'Gia sư AI Cosmo',
    title: 'Hỏi gì cũng được, lúc nào cũng được',
    body: 'Cosmo biết bạn đang xem hành tinh hay chòm sao nào để giải thích đúng ngữ cảnh — bằng tiếng Việt, dễ hiểu.',
    points: ['Hiểu ngữ cảnh màn hình', 'Gợi ý bài học tiếp theo'],
    href: '/explore',
    cta: 'Thử hỏi Cosmo',
    glow: 'from-violet-500/25',
    iconTone: 'text-violet-300 bg-violet-500/10 border-violet-400/25',
  },
  {
    id: 'calendar',
    icon: CalendarDays,
    eyebrow: 'Lịch thiên văn',
    title: 'Không bỏ lỡ đêm đẹp nào',
    body: 'Mưa sao băng, nguyệt thực, hành tinh giao hội… mỗi sự kiện có giờ xem và nút mở thẳng trên la bàn.',
    points: ['Sự kiện 30 ngày tới', 'Mở sự kiện trên bầu trời 3D'],
    href: '/calendar',
    cta: 'Xem lịch',
    glow: 'from-emerald-500/20',
    iconTone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/25',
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
    glow: 'from-rose-500/20',
    iconTone: 'text-rose-300 bg-rose-500/10 border-rose-400/25',
  },
]

export function LandingFeaturesSection() {
  return (
    <section
      id="features"
      className="relative border-t border-white/[0.06] py-20 md:py-28"
      style={{ background: 'var(--sp-bg, #05070d)' }}
      aria-labelledby="landing-features-title"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200/70">
            Mọi thứ để bắt đầu
          </p>
          <h2
            id="landing-features-title"
            className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl md:text-5xl"
          >
            Một vũ trụ, sáu cách để khám phá
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/55">
            Nhìn tận mắt trong không gian 3D, đối chiếu với bầu trời thật, rồi học sâu theo lộ trình — tất cả
            trong một nơi, miễn phí để bắt đầu.
          </p>
        </div>

        <motion.div
          className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
        >
          {FEATURES.map((f) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.id}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.45 } },
                }}
              >
                <Link
                  href={f.href}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6 transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.04] sm:p-7"
                >
                  <div
                    className={`pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br ${f.glow} to-transparent blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-80`}
                    aria-hidden
                  />
                  <div className="relative flex items-center justify-between gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${f.iconTone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowUpRight className="h-5 w-5 text-white/25 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white/70" />
                  </div>
                  <p className="relative mt-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
                    {f.eyebrow}
                  </p>
                  <h3 className="relative mt-1.5 text-xl font-semibold leading-snug text-white sm:text-2xl">
                    {f.title}
                  </h3>
                  <p className="relative mt-3 text-sm leading-relaxed text-white/55">{f.body}</p>
                  <ul className="relative mt-4 flex flex-wrap gap-1.5">
                    {f.points.map((p) => (
                      <li
                        key={p}
                        className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/65"
                      >
                        {p}
                      </li>
                    ))}
                  </ul>
                  <span className="relative mt-auto pt-6 text-sm font-semibold text-white/85 group-hover:text-white">
                    {f.cta} →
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
