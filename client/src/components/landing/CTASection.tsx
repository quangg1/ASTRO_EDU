'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'
import { CornerBrackets } from './CornerBrackets'
import { SectionEyebrow } from './SectionEyebrow'
import { useAuthStore } from '@/features/auth/public'

export function CTASection() {
  const { user, checked } = useAuthStore()
  const isLoggedIn = checked && !!user
  const primaryHref = isLoggedIn ? '/my-courses' : '/register'
  const primaryLabel = isLoggedIn ? 'Tiếp tục học' : 'Đăng ký miễn phí'
  const secondaryHref = isLoggedIn ? '/dashboard' : '/explore?view=sky'
  const secondaryLabel = isLoggedIn ? 'Mở bảng điều khiển' : 'Ngắm sao trước, đăng ký sau'
  const leadText = isLoggedIn
    ? 'Tiếp tục lộ trình học của bạn ngay hôm nay: quay lại khóa học đang học hoặc mở dashboard để theo dõi tiến độ.'
    : 'Tạo tài khoản miễn phí để lưu tiến độ học, sưu tầm tem hộ chiếu vũ trụ và hỏi gia sư Cosmo bất cứ lúc nào.'

  return (
    <section className="py-20 md:py-28 relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 relative z-10 max-w-[1440px]">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="cosmo-dark-panel rounded-2xl relative mx-auto max-w-4xl px-8 py-16 md:px-16 md:py-20 text-center"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(245,165,36,0.08), transparent 70%), var(--color-panel-glass)',
            border: '1px solid rgba(126,231,255,0.25)',
            boxShadow: '0 0 60px rgba(126,231,255,0.06), inset 0 0 60px rgba(245,165,36,0.04)',
          }}
        >
          <CornerBrackets corners={['tr', 'bl']} />

          <SectionEyebrow text="// sẵn sàng cất cánh" align="center" className="mb-5" />

          <h2
            className="hud-em font-heading text-4xl md:text-6xl lg:text-[clamp(48px,6vw,80px)] font-medium text-white mb-6 leading-[1] tracking-[-0.03em]"
            dangerouslySetInnerHTML={{
              __html: isLoggedIn ? 'Tiếp tục hành trình <em>của bạn</em>' : 'Bắt đầu hành trình <em>của bạn</em>',
            }}
          />

          <p className="text-white/55 text-[16px] mb-10 max-w-md mx-auto leading-[1.6]">
            {leadText}
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 mb-8">
            <Link
              href={primaryHref}
              className="cosmo-dark-panel rounded-2xl group inline-flex items-center justify-center gap-2 px-8 py-4 text-sm font-semibold transition-all"
              style={{
                background: 'var(--color-brand-amber)',
                color: '#1a0e00',
                boxShadow: '0 0 28px rgba(245,165,36,0.4)',
              }}
            >
              <Sparkles className="h-4 w-4" />
              {primaryLabel}
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href={secondaryHref}
              className="cosmo-dark-panel rounded-2xl inline-flex items-center justify-center px-8 py-4 text-sm font-semibold text-white transition-all"
              style={{
                background: 'rgba(126,231,255,0.06)',
                border: '2px solid rgba(126,231,255,0.3)',
              }}
            >
              {secondaryLabel}
            </Link>
          </div>

          <p className="hud-mono hud-mono-sm text-white/40">
            miễn phí để bắt đầu · không cần thẻ tín dụng · học bằng tiếng Việt
          </p>
        </motion.div>
      </div>
    </section>
  )
}
