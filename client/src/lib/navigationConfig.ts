import { viText } from '@/messages/vi'
import { FEATURE_COURSES, isCourseLearnerHref } from '@/lib/featureFlags'

export type NavGroup = 'learning' | 'community' | 'rewards' | 'account'
export type NavSurface = 'headerPrimary' | 'headerDesktop' | 'headerMobileMenu' | 'mobileBottom' | 'dashboardSidebar'
export type NavLabelKey = keyof typeof viText.nav

export type NavItemConfig = {
  id: string
  href: string
  labelKey: NavLabelKey
  labelOverride?: string
  /** Nhãn ngắn cho thanh điều hướng chính / bottom nav (tránh bị cắt). */
  shortLabel?: string
  badge?: string
  group: NavGroup
  surfaces: NavSurface[]
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', href: '/', labelKey: 'home', group: 'learning', surfaces: ['mobileBottom'] },
  { id: 'dashboard', href: '/dashboard', labelKey: 'dashboard', group: 'learning', surfaces: ['headerDesktop', 'headerMobileMenu', 'dashboardSidebar'] },
  { id: 'sky', href: '/explore?view=sky', labelKey: 'sky', shortLabel: 'Bầu trời', group: 'learning', surfaces: ['headerPrimary', 'headerMobileMenu', 'dashboardSidebar'] },
  { id: 'calendar', href: '/calendar', labelKey: 'calendar', shortLabel: 'Lịch', group: 'learning', surfaces: ['headerPrimary', 'headerMobileMenu', 'dashboardSidebar'] },
  { id: 'community', href: '/community', labelKey: 'community', group: 'community', surfaces: ['headerPrimary', 'headerMobileMenu', 'mobileBottom', 'dashboardSidebar'] },
  { id: 'profile', href: '/profile', labelKey: 'profile', group: 'account', surfaces: ['headerMobileMenu'] },
  {
    id: 'messages',
    href: '/messages',
    labelKey: 'more',
    labelOverride: 'Tin nhắn',
    group: 'community',
    surfaces: ['headerMobileMenu', 'dashboardSidebar'],
  },
  { id: 'myLearning', href: '/my-courses', labelKey: 'myLearning', group: 'learning', surfaces: ['headerMobileMenu', 'dashboardSidebar'] },
  {
    id: 'myOrders',
    href: '/my-orders',
    labelKey: 'more',
    labelOverride: 'Lịch sử thanh toán',
    group: 'account',
    surfaces: ['headerMobileMenu', 'dashboardSidebar'],
  },
  { id: 'courses', href: '/courses', labelKey: 'courses', group: 'learning', surfaces: ['headerPrimary', 'headerMobileMenu', 'mobileBottom', 'dashboardSidebar'] },
  { id: 'learningPath', href: '/tutorial', labelKey: 'learningPath', shortLabel: 'Lộ trình', group: 'learning', surfaces: ['headerPrimary', 'headerMobileMenu', 'mobileBottom', 'dashboardSidebar'] },
  { id: 'explore', href: '/explore', labelKey: 'explore', labelOverride: 'Khám phá 3D', shortLabel: 'Khám phá', group: 'learning', surfaces: ['headerPrimary', 'headerMobileMenu', 'mobileBottom', 'dashboardSidebar'] },
  { id: 'search', href: '/search', labelKey: 'search', group: 'community', surfaces: ['headerMobileMenu', 'dashboardSidebar'] },
  { id: 'gem', href: '/gem', labelKey: 'more', labelOverride: 'Gem', group: 'rewards', surfaces: ['dashboardSidebar'] },
  {
    id: 'gemShop',
    href: '/gem-shop',
    labelKey: 'more',
    labelOverride: 'Cửa hàng Gem',
    badge: 'SẮP RA MẮT',
    group: 'rewards',
    surfaces: ['dashboardSidebar'],
  },
]

export function navItemsForSurface(surface: NavSurface): NavItemConfig[] {
  return NAV_ITEMS.filter(
    (item) => item.surfaces.includes(surface) && (FEATURE_COURSES || !isCourseLearnerHref(item.href)),
  )
}

export function navShortLabel(item: NavItemConfig): string {
  return item.shortLabel ?? navLabel(item)
}

export function navLabel(item: NavItemConfig): string {
  if (item.labelOverride) return item.labelOverride
  return viText.nav[item.labelKey]
}

type SearchParamsLike = { get(name: string): string | null } | null | undefined

export function navItemIsActive(
  pathname: string,
  item: NavItemConfig,
  searchParams?: SearchParamsLike,
): boolean {
  if (item.id === 'sky') {
    return pathname.startsWith('/explore') && searchParams?.get('view') === 'sky'
  }
  if (item.id === 'explore') {
    return pathname.startsWith('/explore') && searchParams?.get('view') !== 'sky'
  }
  if (item.id === 'calendar') {
    return pathname === '/calendar' || pathname.startsWith('/calendar/')
  }
  if (item.href === '/dashboard') {
    return pathname === '/dashboard' || pathname.startsWith('/dashboard/')
  }
  const hrefPath = item.href.split('?')[0]
  if (pathname === hrefPath && !item.href.includes('?')) return true
  if (pathname === item.href) return true
  return hrefPath !== '/' && pathname.startsWith(`${hrefPath}/`)
}
