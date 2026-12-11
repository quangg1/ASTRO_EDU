import Link from 'next/link'
import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/**
 * Button v3 — một nguồn style cho <button> và <Link>.
 *
 *  - `primary`   — accent đặc (plasma cyan / theo surface), glow nhẹ. Hành động chính trong UI sản phẩm.
 *  - `solar`     — gradient amber. CTA marketing / chuyển đổi (Đăng ký, Bắt đầu học). Tối đa 1 / màn.
 *  - `soft`      — accent nhạt (style "primary" cũ). Hành động phụ có nhấn.
 *  - `secondary` — mặt tối có viền. Mặc định.
 *  - `glass`     — kính mờ, dùng trên nền 3D / hero.
 *  - `ghost`     — chỉ chữ.
 *  - `danger`    — hủy / xoá.
 */
export type ButtonVariant = 'primary' | 'solar' | 'soft' | 'secondary' | 'glass' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const BASE =
  'relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-ds-control border font-medium ' +
  'transition-[background-color,border-color,color,box-shadow,transform,filter] duration-ds-base ease-ds ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ds-base ' +
  'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-ds-accent text-ds-accent-fg font-semibold shadow-[0_6px_24px_-6px_var(--color-accent-strong)] hover:brightness-110 hover:shadow-ds-glow',
  solar:
    'border-transparent bg-ds-solar bg-grad-solar text-[#1a0e00] font-semibold shadow-[0_8px_28px_-8px_rgba(255,150,40,0.7)] hover:brightness-110 hover:shadow-ds-glow-solar',
  soft:
    'bg-ds-accent-soft text-ds-accent border-ds-accent-strong hover:bg-ds-accent-strong hover:text-ds-accent-fg',
  secondary:
    'bg-ds-surface text-ds-text border-ds-border hover:bg-ds-elevated hover:border-ds-border-strong',
  glass:
    'ds-glass text-ds-text hover:border-ds-border-strong hover:bg-white/[0.08]',
  ghost:
    'bg-transparent text-ds-muted border-transparent hover:bg-white/[0.06] hover:text-ds-text',
  danger:
    'bg-ds-danger-soft text-ds-danger border-ds-danger-strong hover:bg-ds-danger-strong hover:text-white',
}

const SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1 [&_svg]:h-3.5 [&_svg]:w-3.5',
  sm: 'h-8 px-3 text-xs gap-1.5 [&_svg]:h-3.5 [&_svg]:w-3.5',
  md: 'h-10 px-4 text-sm gap-2 [&_svg]:h-4 [&_svg]:w-4',
  lg: 'h-12 px-6 text-[0.9375rem] gap-2.5 rounded-full [&_svg]:h-[18px] [&_svg]:w-[18px]',
  xl: 'h-14 px-8 text-base gap-3 rounded-full [&_svg]:h-5 [&_svg]:w-5',
}

/** Dùng khi cần class của Button cho phần tử khác (vd. <a> ngoài next/link). */
export function buttonVariants({
  variant = 'secondary',
  size = 'md',
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className)
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'secondary', size = 'md', type = 'button', ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonVariants({ variant, size, className })} {...props} />
})

export type ButtonLinkProps = ComponentProps<typeof Link> &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
    variant?: ButtonVariant
    size?: ButtonSize
  }

/** Link điều hướng mang style Button (next/link). */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { className, variant = 'secondary', size = 'md', ...props },
  ref,
) {
  return <Link ref={ref} className={buttonVariants({ variant, size, className })} {...props} />
})
