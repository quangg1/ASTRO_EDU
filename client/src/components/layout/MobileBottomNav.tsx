'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Home, ListTree, BookOpen, MessageCircle, UserRound, Orbit } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import { viText } from '@/messages/vi'
import { navItemsForSurface, navShortLabel, navItemIsActive } from '@/lib/navigationConfig'
import { cn } from '@/lib/cn'

function active(
  pathname: string,
  item: ReturnType<typeof navItemsForSurface>[number],
  searchParams: ReturnType<typeof useSearchParams>,
  rootOnly = false,
): boolean {
  if (rootOnly && item.href.split('?')[0] === '/') return pathname === '/' || pathname === ''
  return navItemIsActive(pathname, item, searchParams)
}

const ORDER = ['home', 'explore', 'learningPath', 'courses', 'community'] as const

const ICON_BY_ID = {
  home: Home,
  explore: Orbit,
  learningPath: ListTree,
  courses: BookOpen,
  community: MessageCircle,
} as const

export function MobileBottomNav() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { user } = useAuthStore()

  const accountHref = user ? '/dashboard' : '/login'
  const accountLabel = user ? viText.nav.account : viText.nav.signIn

  const accountActive =
    !!user &&
    (pathname.startsWith('/dashboard') ||
      pathname.startsWith('/profile') ||
      pathname.startsWith('/my-courses') ||
      pathname.startsWith('/my-orders') ||
      pathname.startsWith('/gem'))

  const config = navItemsForSurface('mobileBottom')
  const items = [
    ...ORDER.map((id) => config.find((c) => c.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => ({
        href: item.href,
        label: navShortLabel(item),
        icon: ICON_BY_ID[item.id as keyof typeof ICON_BY_ID],
        isActive: () => active(pathname, item, searchParams, item.href === '/'),
      })),
    {
      href: accountHref,
      label: accountLabel,
      icon: UserRound,
      isActive: () => (user ? accountActive : pathname.startsWith('/login')),
    },
  ]

  return (
    <nav
      data-mobile-bottom-nav
      className="fixed bottom-0 left-0 right-0 z-[45] border-t border-white/[0.07] bg-[rgba(4,6,15,0.9)] pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl md:hidden"
      aria-label="Điều hướng chính"
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-grad-aurora opacity-25" />
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map(({ href, label, icon: Icon, isActive }) => {
          const on = isActive()
          return (
            <li key={href + label} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 transition-colors',
                  on ? 'text-ds-text' : 'text-ds-subtle hover:text-ds-muted',
                )}
              >
                {on ? (
                  <span
                    aria-hidden
                    className="absolute top-0 h-[3px] w-7 rounded-b-full bg-ds-accent shadow-[0_0_12px_var(--color-accent)]"
                  />
                ) : null}
                <Icon
                  className={cn('h-[22px] w-[22px] shrink-0', on && 'text-ds-accent')}
                  strokeWidth={on ? 2.2 : 1.8}
                  aria-hidden
                />
                <span className={cn('max-w-full truncate text-[10.5px] font-medium leading-none', on && 'text-ds-text')}>
                  {label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
