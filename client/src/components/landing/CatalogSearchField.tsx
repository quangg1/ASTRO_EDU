'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import clsx from 'clsx'

type Props = {
  className?: string
  placeholder?: string
  /** hero = trang chủ space-premium; panel = nền HUD tối */
  variant?: 'hero' | 'panel'
  defaultQuery?: string
}

export function CatalogSearchField({
  className,
  placeholder = 'Tìm khóa học, lộ trình, bài học…',
  variant = 'panel',
  defaultQuery = '',
}: Props) {
  const router = useRouter()
  const [value, setValue] = useState(defaultQuery)

  const go = (raw: string) => {
    const q = raw.trim()
    if (!q) {
      router.push('/search')
      return
    }
    router.push(`/search?q=${encodeURIComponent(q)}`)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    go(value)
  }

  const hero = variant === 'hero'

  return (
    <form onSubmit={onSubmit} className={clsx('w-full', className)}>
      <div
        className={clsx(
          'flex items-center gap-3 rounded-2xl border transition-[border-color,box-shadow] duration-200',
          hero
            ? 'ds-glass py-2 pl-4 pr-2 focus-within:border-ds-accent/50 focus-within:shadow-[0_0_0_4px_rgba(126,231,255,0.1)]'
            : 'cosmo-dark-panel border-ds-border py-2 pl-4 pr-2 focus-within:border-ds-accent/50 focus-within:shadow-[0_0_0_4px_rgba(126,231,255,0.1)]',
        )}
      >
        <Search
          className={clsx('h-4 w-4 shrink-0', hero ? 'text-ds-muted' : 'text-ds-accent/80')}
          aria-hidden
        />
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className={clsx(
            'min-w-0 flex-1 bg-transparent text-sm outline-none',
            'py-1.5 text-ds-text placeholder:text-ds-subtle',
          )}
          aria-label="Tìm kiếm catalog"
        />
        <button
          type="submit"
          className={clsx(
            'shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-[filter,background-color]',
            hero
              ? 'bg-white text-[#04060f] hover:bg-white/90'
              : 'bg-ds-accent text-ds-accent-fg hover:brightness-110',
          )}
        >
          Tìm
        </button>
      </div>
    </form>
  )
}
