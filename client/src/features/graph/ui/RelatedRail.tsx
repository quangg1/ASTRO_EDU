'use client'

import Link from 'next/link'
import { useState, type ComponentType } from 'react'
import {
  BookOpen,
  CalendarDays,
  Library,
  Lightbulb,
  MapPin,
  MessagesSquare,
  Orbit,
  Route,
  Sparkles,
  Star,
  Mountain,
  Network,
} from 'lucide-react'
import type { NeighborGroup, NeighborItem, UrnKind } from '@galaxies/contracts'
import { useRelated } from '../hooks/useRelated'
import { FEATURE_COURSES, isCourseLearnerHref } from '@/lib/featureFlags'

const KIND_ICON: Record<UrnKind, ComponentType<{ className?: string }>> = {
  article: Library,
  anchor: MapPin,
  lesson: BookOpen,
  concept: Lightbulb,
  entity: Orbit,
  'small-body': Sparkles,
  event: CalendarDays,
  post: MessagesSquare,
  path: Route,
  constellation: Star,
  stage: Mountain,
}

const KIND_TONE: Record<UrnKind, string> = {
  article: 'text-rose-300',
  anchor: 'text-orange-300',
  lesson: 'text-cyan-300',
  concept: 'text-amber-300',
  entity: 'text-violet-300',
  'small-body': 'text-violet-300',
  event: 'text-emerald-300',
  post: 'text-sky-300',
  path: 'text-slate-300',
  constellation: 'text-indigo-300',
  stage: 'text-lime-300',
}

export type RelatedRailProps = {
  /** URN của trang đang xem, vd. `entity:planet-saturn`, `lesson:lp:<id>`. */
  urn: string | null | undefined
  /** Dùng khi `urn` chưa có trong đồ thị (vd. sự kiện lịch khi API offline → khái niệm của loại sự kiện). */
  fallbackUrn?: string | null
  title?: string
  /** Chỉ hiện các nhóm này (theo thứ tự cố định của đồ thị). */
  kinds?: UrnKind[]
  /** Ẩn các nhóm này (vd. trang bài học đã có điều hướng lộ trình → ẩn 'path'). */
  exclude?: UrnKind[]
  /** `page`: lưới thẻ cho trang nội dung · `panel`: danh sách gọn trong panel tối (Explore, bản đồ sao). */
  variant?: 'page' | 'panel'
  limitPerGroup?: number
  className?: string
  /** Gọi khi người dùng bấm một liên kết (đóng panel, ghi analytics…). */
  onNavigate?: (item: NeighborItem) => void
}

/**
 * Một component → mọi trang tự liên kết hai chiều: bài học ↔ khái niệm ↔ thiên thể ↔ sự kiện ↔ thảo luận.
 * Không có dữ liệu thì không chiếm chỗ.
 */
export function RelatedRail({
  urn,
  fallbackUrn,
  title = 'Liên quan',
  kinds,
  exclude,
  variant = 'page',
  limitPerGroup,
  className = '',
  onNavigate,
}: RelatedRailProps) {
  const perGroup = limitPerGroup ?? (variant === 'panel' ? 4 : 6)
  const primary = useRelated(urn, { kinds, limitPerGroup: 24 })
  const fallback = useRelated(primary.status === 'empty' ? fallbackUrn : null, { kinds, limitPerGroup: 24 })
  const { status, data } = primary.status === 'empty' && fallbackUrn ? fallback : primary
  const groups = (data?.groups ?? [])
    .filter((g) => !exclude?.includes(g.kind) && (!kinds?.length || kinds.includes(g.kind)))
    // Khóa học đang tạm tắt → bỏ bài khóa học (link /courses/… sẽ bị chuyển hướng).
    .map((g) => (FEATURE_COURSES ? g : { ...g, items: g.items.filter((i) => !isCourseLearnerHref(i.href)) }))
    .filter((g) => g.items.length > 0)

  if (status === 'idle' || status === 'empty' || (status === 'ready' && groups.length === 0)) return null
  if (status === 'loading' && !groups.length) {
    return (
      <section className={className} aria-busy="true" aria-label={title}>
        <RailHeader title={title} variant={variant} />
        <div className="mt-3 space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-white/[0.04]" />
          ))}
        </div>
      </section>
    )
  }

  return (
    <section className={className} aria-label={title}>
      <RailHeader title={title} variant={variant} />
      <div className={variant === 'page' ? 'mt-4 space-y-5' : 'mt-3 space-y-3'}>
        {groups.map((group) => (
          <RailGroup key={group.kind} group={group} variant={variant} perGroup={perGroup} onNavigate={onNavigate} />
        ))}
      </div>
    </section>
  )
}

function RailHeader({ title, variant }: { title: string; variant: 'page' | 'panel' }) {
  return (
    <div className="flex items-center gap-2">
      <Network className={variant === 'page' ? 'h-4 w-4 text-ds-accent' : 'h-3.5 w-3.5 text-ds-accent'} aria-hidden />
      <h2
        className={
          variant === 'page'
            ? 'text-sm font-semibold tracking-wide text-ds-text'
            : 'text-[11px] font-semibold uppercase tracking-wider text-ds-subtle'
        }
      >
        {title}
      </h2>
    </div>
  )
}

function RailGroup({
  group,
  variant,
  perGroup,
  onNavigate,
}: {
  group: NeighborGroup
  variant: 'page' | 'panel'
  perGroup: number
  onNavigate?: (item: NeighborItem) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const Icon = KIND_ICON[group.kind]
  const visible = expanded ? group.items : group.items.slice(0, perGroup)
  const hidden = group.items.length - visible.length

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-ds-subtle">
        <Icon className={`h-3.5 w-3.5 ${KIND_TONE[group.kind]}`} aria-hidden />
        <span className="font-medium">{group.labelVi}</span>
        <span className="tabular-nums opacity-70">{group.total}</span>
      </div>
      <ul className={variant === 'page' ? 'grid gap-2 sm:grid-cols-2' : 'space-y-1'}>
        {visible.map((item) => (
          <li key={item.urn}>
            <RailItem item={item} variant={variant} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-1.5 text-[11px] text-ds-muted underline-offset-2 hover:text-ds-text hover:underline"
        >
          Xem thêm {hidden}
        </button>
      ) : null}
    </div>
  )
}

function RailItem({
  item,
  variant,
  onNavigate,
}: {
  item: NeighborItem
  variant: 'page' | 'panel'
  onNavigate?: (item: NeighborItem) => void
}) {
  const body = (
    <>
      <span className="block truncate text-[13px] font-medium text-ds-text group-hover:text-white">{item.title}</span>
      <span className="mt-0.5 block truncate text-[11px] text-ds-subtle">
        <span className={item.inferred ? 'italic' : ''}>{item.relationVi}</span>
        {item.subtitle && item.kind !== 'concept' ? <span className="opacity-80"> · {item.subtitle}</span> : null}
      </span>
    </>
  )
  const cls =
    variant === 'page'
      ? 'group block rounded-xl border border-ds-border bg-ds-surface/40 px-3 py-2 transition-colors hover:border-ds-border-strong hover:bg-white/[0.05]'
      : 'group block rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.06]'

  if (!item.href) return <div className={cls}>{body}</div>
  return (
    <Link
      href={item.href}
      className={cls}
      title={item.kind === 'concept' && item.subtitle ? item.subtitle : undefined}
      onClick={() => onNavigate?.(item)}
    >
      {body}
    </Link>
  )
}
