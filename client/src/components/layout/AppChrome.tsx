'use client'

import { Suspense, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AppHeader } from '@/components/ui/AppHeader'
import { AppShell } from '@/components/layout/AppShell'
import { useLayoutChrome } from '@/components/layout/LayoutChromeContext'
import { PromoCampaignBar } from '@/features/promotions/public'
import { FEATURE_COURSES } from '@/lib/featureFlags'
import { OnboardingRedirect } from '@/features/onboarding/ui/OnboardingRedirect'

export function AppChrome({ children }: { children: React.ReactNode }) {
  const { options } = useLayoutChrome()
  // Explore là màn toàn cảnh với HUD cố định — thanh khuyến mãi sẽ đè lên thanh công cụ.
  const immersive = usePathname()?.startsWith('/explore') ?? false
  const [promoBarVisible, setPromoBarVisible] = useState(false)

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail
      setPromoBarVisible(Boolean(detail))
    }
    window.addEventListener('promo-bar-visible', handler)
    return () => window.removeEventListener('promo-bar-visible', handler)
  }, [])

  return (
    <>
      {options.showHeader ? (
        <Suspense fallback={null}>
          <AppHeader />
        </Suspense>
      ) : null}
      {/* Mã giảm giá chỉ áp dụng cho khóa học trả phí — Khóa học đang tắt thì không quảng cáo. */}
      {FEATURE_COURSES && options.showHeader && !immersive ? <PromoCampaignBar /> : null}
      <AppShell showMobileNav={options.showMobileNav} showStarfield={options.showStarfield}>
        <div className={options.showHeader && promoBarVisible && !immersive ? 'pt-11' : undefined}>
          <OnboardingRedirect>{children}</OnboardingRedirect>
        </div>
      </AppShell>
    </>
  )
}
