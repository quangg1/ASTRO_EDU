'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuthStore, logout } from '@/features/auth/public'
import { SiteLogo } from '@/components/ui/SiteLogo'
import { viText } from '@/messages/vi'
import { canAccessStudio, canAdminContentOverride, canModerate, canManagePlatform } from '@/lib/roles'
import { AvatarWithDecoration } from '@/features/users/ui/AvatarWithDecoration'
import { useEquippedDecoration } from '@/features/rewards/hooks/useEquippedDecoration'
import { navItemsForSurface, navLabel, navShortLabel, navItemIsActive } from '@/lib/navigationConfig'
import { NotificationBell } from '@/features/notifications/public'
import { buttonVariants } from '@/design-system/primitives/Button'
import { cn } from '@/lib/cn'
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clapperboard,
  Compass,
  LayoutDashboard,
  ListTree,
  LogOut,
  Menu,
  MessageCircle,
  Orbit,
  Search,
  Sparkles,
  Gavel,
  Shield,
  Telescope,
  UserRound,
  X,
} from 'lucide-react'

/** Thứ tự hiển thị trên thanh điều hướng chính (desktop) và menu mobile. */
const PRIMARY_ORDER = ['explore', 'sky', 'learningPath', 'courses', 'calendar', 'community'] as const

const PRIMARY_ICON = {
  explore: Orbit,
  sky: Telescope,
  learningPath: ListTree,
  courses: BookOpen,
  calendar: CalendarDays,
  community: MessageCircle,
} as const

const DROPDOWN_ICON = {
  dashboard: LayoutDashboard,
  sky: Telescope,
  calendar: CalendarDays,
  community: MessageCircle,
  profile: UserRound,
  messages: MessageCircle,
  myLearning: BookOpen,
  courses: Sparkles,
  learningPath: ListTree,
  explore: Compass,
  search: Search,
} as const

/** Mục tài khoản trong dropdown (phần điều hướng chính đã có trên thanh). */
const ACCOUNT_MENU_IDS = new Set(['dashboard', 'profile', 'messages', 'myLearning', 'search'])

const menuItemCls =
  'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ds-muted transition-colors hover:bg-white/[0.06] hover:text-ds-text'

export function AppHeader() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { user, loading, checked } = useAuthStore()
  const equippedOverlay = useEquippedDecoration()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMobileOpen(false)
    setUserMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!userMenuRef.current?.contains(e.target as Node)) setUserMenuOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setUserMenuOpen(false)
        setMobileOpen(false)
      }
    }
    if (userMenuOpen || mobileOpen) {
      document.addEventListener('mousedown', onDoc)
      document.addEventListener('keydown', onKey)
      return () => {
        document.removeEventListener('mousedown', onDoc)
        document.removeEventListener('keydown', onKey)
      }
    }
  }, [userMenuOpen, mobileOpen])

  const handleLogout = () => {
    void logout().finally(() => {
      useAuthStore.getState().setUser(null)
      setUserMenuOpen(false)
      window.location.href = '/'
    })
  }

  const showStudio = !!user && canAccessStudio(user)
  const showStudioOverride = !!user && canAdminContentOverride(user)
  const showModerate = !!user && canModerate(user)
  const showAdmin = !!user && canManagePlatform(user)

  const primaryItems = PRIMARY_ORDER.map((id) => navItemsForSurface('headerPrimary').find((i) => i.id === id)).filter(
    (i): i is NonNullable<typeof i> => Boolean(i),
  )
  const accountItems = navItemsForSurface('headerMobileMenu').filter((item) => ACCOUNT_MENU_IDS.has(item.id))
  const authPending = !checked || loading

  return (
    <header className="app-header fixed left-0 right-0 top-0 z-40">
      {/* Nền kính + đường aurora mảnh ở đáy */}
      <div
        aria-hidden
        className={cn(
          'absolute inset-0 border-b backdrop-blur-xl transition-[background-color,border-color] duration-ds-slow',
          scrolled || mobileOpen
            ? 'border-white/[0.07] bg-[rgba(4,6,15,0.82)]'
            : 'border-transparent bg-[rgba(4,6,15,0.5)]',
        )}
      />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 h-px bg-grad-aurora transition-opacity duration-ds-slow',
          scrolled ? 'opacity-40' : 'opacity-20',
        )}
      />

      <div className="relative mx-auto flex h-[3.25rem] max-w-[1600px] items-center gap-3 px-3 sm:h-14 sm:px-5 lg:gap-6">
        <SiteLogo className="shrink-0 text-[1.05rem] sm:text-[1.15rem]" href="/" />

        {/* Điều hướng chính — desktop */}
        <nav aria-label="Điều hướng chính" className="hidden min-w-0 flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-0.5 rounded-full border border-white/[0.06] bg-white/[0.025] p-1">
            {primaryItems.map((item) => {
              const active = navItemIsActive(pathname, item, searchParams)
              const Icon = PRIMARY_ICON[item.id as keyof typeof PRIMARY_ICON]
              return (
                <li key={item.id} className="relative">
                  {active ? (
                    <motion.span
                      layoutId="app-header-active-pill"
                      className="absolute inset-0 rounded-full border border-ds-accent/30 bg-ds-accent/[0.12] shadow-[0_0_24px_-6px_rgba(126,231,255,0.55)]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      aria-hidden
                    />
                  ) : null}
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors xl:px-4',
                      active ? 'text-ds-text' : 'text-ds-muted hover:text-ds-text',
                    )}
                  >
                    {Icon ? (
                      <Icon className={cn('h-3.5 w-3.5', active ? 'text-ds-accent' : 'opacity-70')} aria-hidden />
                    ) : null}
                    {navShortLabel(item)}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Cụm phải — desktop */}
        <div className="ml-auto hidden shrink-0 items-center gap-1.5 md:flex lg:ml-0">
          <Link
            href="/search"
            className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'h-9 w-9 rounded-full px-0' })}
            aria-label="Tìm kiếm"
          >
            <Search className="h-4 w-4" />
          </Link>

          {authPending ? (
            <span className="ds-skeleton h-9 w-28 rounded-full" aria-hidden />
          ) : user ? (
            <>
              <NotificationBell />
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className={cn(
                    'inline-flex h-10 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[13px] font-medium transition-colors',
                    userMenuOpen
                      ? 'border-ds-accent/40 bg-ds-accent/10 text-ds-text'
                      : 'border-white/[0.08] bg-white/[0.03] text-ds-muted hover:border-white/20 hover:text-ds-text',
                  )}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                >
                  <AvatarWithDecoration
                    avatarUrl={user.avatar}
                    displayName={user.displayName}
                    email={user.email}
                    overlayUrl={equippedOverlay}
                    size="sm"
                  />
                  <span className="hidden max-w-[120px] truncate xl:inline">
                    {user.displayName || user.email || viText.nav.account}
                  </span>
                  <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', userMenuOpen && 'rotate-180')} />
                </button>

                {userMenuOpen && (
                  <div
                    className="ds-glass-strong absolute right-0 top-[calc(100%+10px)] z-50 w-64 origin-top-right rounded-2xl p-1.5 animate-slide-up-fade"
                    role="menu"
                  >
                    <div className="mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ds-text">
                          {user.displayName || viText.nav.account}
                        </p>
                        {user.email ? <p className="truncate text-xs text-ds-subtle">{user.email}</p> : null}
                      </div>
                    </div>
                    <div className="mx-2 mb-1 h-px bg-white/[0.06]" />
                    {accountItems.map((item) => {
                      const Icon = DROPDOWN_ICON[item.id as keyof typeof DROPDOWN_ICON] ?? Sparkles
                      return (
                        <Link
                          key={`dropdown-${item.id}`}
                          href={item.href}
                          role="menuitem"
                          className={menuItemCls}
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Icon className="h-4 w-4 text-ds-accent/80" />
                          {navLabel(item)}
                        </Link>
                      )
                    })}
                    {showStudio || showStudioOverride || showModerate || showAdmin ? (
                      <>
                        <div className="mx-2 my-1 h-px bg-white/[0.06]" />
                        <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ds-subtle">
                          {viText.nav.teacher} & quản trị
                        </p>
                      </>
                    ) : null}
                    {showStudio && (
                      <Link href="/studio" role="menuitem" className={menuItemCls} onClick={() => setUserMenuOpen(false)}>
                        <Clapperboard className="h-4 w-4 text-ds-accent/80" />
                        Studio
                      </Link>
                    )}
                    {showStudioOverride && (
                      <Link
                        href="/studio"
                        role="menuitem"
                        className={cn(menuItemCls, 'text-amber-200/85 hover:text-amber-100')}
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Clapperboard className="h-4 w-4 text-amber-400/80" />
                        Studio (override)
                      </Link>
                    )}
                    {showModerate && (
                      <Link
                        href="/dashboard/moderate"
                        role="menuitem"
                        className={cn(menuItemCls, 'text-violet-200/90 hover:text-violet-100')}
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Gavel className="h-4 w-4 text-violet-400/90" />
                        {viText.nav.moderate}
                      </Link>
                    )}
                    {showAdmin && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        className={cn(menuItemCls, 'text-ds-amber hover:text-ds-amber')}
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Shield className="h-4 w-4 text-ds-amber" />
                        {viText.nav.admin}
                      </Link>
                    )}
                    <div className="mx-2 my-1 h-px bg-white/[0.06]" />
                    <button
                      type="button"
                      role="menuitem"
                      className={cn(menuItemCls, 'w-full text-left text-red-300 hover:bg-red-500/10 hover:text-red-200')}
                      onClick={handleLogout}
                    >
                      <LogOut className="h-4 w-4" />
                      {viText.nav.signOut}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'h-9 rounded-full px-4' })}>
                {viText.nav.signIn}
              </Link>
              <Link href="/register" className={buttonVariants({ variant: 'solar', size: 'sm', className: 'h-9 rounded-full px-4' })}>
                {viText.nav.signUp}
              </Link>
            </>
          )}
        </div>

        {/* Mobile / tablet */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0 lg:hidden">
          {user ? <span className="md:hidden"><NotificationBell /></span> : null}
          <Link
            href="/search"
            className={buttonVariants({ variant: 'glass', size: 'sm', className: 'h-10 w-10 rounded-full px-0 md:hidden' })}
            aria-label="Tìm kiếm"
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={buttonVariants({ variant: 'glass', size: 'sm', className: 'h-10 w-10 rounded-full px-0' })}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
            aria-controls="app-mobile-menu"
          >
            {mobileOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="app-mobile-menu"
          className="relative border-t border-white/[0.06] bg-[rgba(4,6,15,0.96)] backdrop-blur-xl lg:hidden animate-slide-up-fade"
        >
          <nav
            aria-label="Menu"
            className="mx-auto max-h-[calc(100dvh-3.5rem)] max-w-2xl overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4"
          >
            <p className="ds-eyebrow mb-3 px-1">Khám phá vũ trụ</p>
            <ul className="grid grid-cols-2 gap-2">
              {primaryItems.map((item) => {
                const active = navItemIsActive(pathname, item, searchParams)
                const Icon = PRIMARY_ICON[item.id as keyof typeof PRIMARY_ICON]
                return (
                  <li key={`m-${item.id}`}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-[3.25rem] items-center gap-3 rounded-2xl border px-3.5 text-sm font-medium transition-colors',
                        active
                          ? 'border-ds-accent/35 bg-ds-accent/10 text-ds-text'
                          : 'border-white/[0.07] bg-white/[0.025] text-ds-muted hover:bg-white/[0.06] hover:text-ds-text',
                      )}
                    >
                      {Icon ? <Icon className={cn('h-[18px] w-[18px]', active ? 'text-ds-accent' : 'opacity-70')} /> : null}
                      {navLabel(item)}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {authPending ? (
              <div className="mt-5 px-1 text-sm text-ds-subtle">{viText.common.loading}</div>
            ) : user ? (
              <>
                <p className="ds-eyebrow mb-2 mt-6 px-1">{viText.nav.account}</p>
                <div className="space-y-0.5">
                  {accountItems.map((item) => {
                    const Icon = DROPDOWN_ICON[item.id as keyof typeof DROPDOWN_ICON] ?? Sparkles
                    return (
                      <Link key={`ma-${item.id}`} href={item.href} className={cn(menuItemCls, 'py-2.5 text-sm')}>
                        <Icon className="h-4 w-4 text-ds-accent/80" />
                        {navLabel(item)}
                      </Link>
                    )
                  })}
                  {showStudio && (
                    <Link href="/studio" className={cn(menuItemCls, 'py-2.5 text-sm')}>
                      <Clapperboard className="h-4 w-4 text-ds-accent/80" />
                      Studio
                    </Link>
                  )}
                  {showStudioOverride && (
                    <Link href="/studio" className={cn(menuItemCls, 'py-2.5 text-sm text-amber-200/85')}>
                      <Clapperboard className="h-4 w-4 text-amber-400/80" />
                      Studio (override)
                    </Link>
                  )}
                  {showModerate && (
                    <Link href="/dashboard/moderate" className={cn(menuItemCls, 'py-2.5 text-sm text-violet-200/90')}>
                      <Gavel className="h-4 w-4 text-violet-400/90" />
                      {viText.nav.moderate}
                    </Link>
                  )}
                  {showAdmin && (
                    <Link href="/admin" className={cn(menuItemCls, 'py-2.5 text-sm text-ds-amber')}>
                      <Shield className="h-4 w-4" />
                      {viText.nav.admin}
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={buttonVariants({ variant: 'danger', size: 'md', className: 'mt-4 w-full' })}
                >
                  <LogOut />
                  {viText.nav.signOut}
                </button>
              </>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Link href="/login" className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'w-full' })}>
                  {viText.nav.signIn}
                </Link>
                <Link href="/register" className={buttonVariants({ variant: 'solar', size: 'lg', className: 'w-full' })}>
                  {viText.nav.signUp}
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
