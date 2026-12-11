'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Sparkles, Telescope } from 'lucide-react'
import { ButtonLink, CosmicBackdrop } from '@/design-system'
import { useAuthStore } from '@/features/auth/public'
import { FEATURE_COURSES } from '@/lib/featureFlags'

export function CTASection() {
  const { user, checked } = useAuthStore()
  const reduce = useReducedMotion()
  const isLoggedIn = checked && !!user
  const primaryHref = isLoggedIn ? (FEATURE_COURSES ? '/my-courses' : '/tutorial') : '/register'
  const primaryLabel = isLoggedIn ? 'Tiếp tục học' : 'Đăng ký miễn phí'
  const secondaryHref = isLoggedIn ? '/dashboard' : '/explore?view=sky'
  const secondaryLabel = isLoggedIn ? 'Mở bảng điều khiển' : 'Ngắm sao trước, đăng ký sau'
  const leadText = isLoggedIn
    ? FEATURE_COURSES
      ? 'Tiếp tục lộ trình học của bạn ngay hôm nay: quay lại khóa học đang học hoặc mở bảng điều khiển để theo dõi tiến độ.'
      : 'Tiếp tục lộ trình học của bạn ngay hôm nay: quay lại bài đang học hoặc mở bảng điều khiển để theo dõi tiến độ.'
    : 'Tạo tài khoản miễn phí để lưu tiến độ học, sưu tầm tem hộ chiếu vũ trụ và hỏi gia sư Cosmo bất cứ lúc nào.'

  return (
    <section className="relative overflow-hidden bg-ds-base py-24 md:py-32">
      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="ds-hairline relative isolate overflow-hidden rounded-ds-hero border border-white/[0.06] px-6 py-20 text-center sm:px-12 md:py-28"
          style={{ background: 'linear-gradient(180deg, #0a1128 0%, #060914 100%)' }}
        >
          <CosmicBackdrop variant="hero" />
          <div className="relative">
            <p className="ds-eyebrow mb-6 inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-ds-accent shadow-[0_0_10px_var(--color-accent)]" />
              Sẵn sàng cất cánh
            </p>
            <h2 className="mx-auto max-w-3xl font-display text-display-xl font-semibold text-ds-text">
              {isLoggedIn ? 'Tiếp tục hành trình ' : 'Bắt đầu hành trình '}
              <span className="text-gradient-solar">của bạn</span>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-ds-muted sm:text-lg">{leadText}</p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink href={primaryHref} variant="solar" size="xl" className="group">
                <Sparkles />
                {primaryLabel}
                <ArrowRight className="transition-transform group-hover:translate-x-1" />
              </ButtonLink>
              <ButtonLink href={secondaryHref} variant="glass" size="xl">
                <Telescope />
                {secondaryLabel}
              </ButtonLink>
            </div>
            <p className="mt-8 text-[13px] text-ds-subtle">
              Miễn phí để bắt đầu · Không cần thẻ thanh toán · Học hoàn toàn bằng tiếng Việt
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
