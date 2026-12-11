'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, ExternalLink, MapPin, Rocket, X } from 'lucide-react'
import {
  ANCHOR_KIND_VI,
  anchorHref,
  angularDistanceDeg,
  urn,
  type SurfaceAnchor,
  type SurfaceAnchorSummary,
} from '@galaxies/contracts'
import { Badge, Skeleton, SkeletonText } from '@/design-system'
import { cn } from '@/lib/cn'
import { RelatedRail } from '@/features/graph/public'
import { AnchorCheckpoint } from './AnchorCheckpoint'

export type AnchorObservationCardProps = {
  anchor: SurfaceAnchor | null
  loading?: boolean
  /** Các điểm neo khác trên cùng thiên thể — để gợi ý "gần đó". */
  siblings?: SurfaceAnchorSummary[]
  /** Tên hiển thị của tàu/robot theo id catalog (nếu panel cha có sẵn). */
  missionNames?: Record<string, string>
  onClose?: () => void
  onSelectAnchor?: (anchorId: string) => void
  className?: string
}

/** `sc-apollo_lunar_module` → "Apollo Lunar Module" (khi catalog chưa nạp tên). */
function humanizeEntityId(id: string) {
  return id
    .replace(/^(sc|moon|planet)-/, '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function formatCoord(lat: number, lng: number) {
  const la = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'B' : 'N'}`
  const lo = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'Đ' : 'T'}`
  return `${la} · ${lo}`
}

/** "Cửa sổ quan sát": ảnh thật + giải thích + kiểm tra nhanh cho một địa danh trên bề mặt. */
export function AnchorObservationCard({
  anchor,
  loading,
  siblings = [],
  missionNames = {},
  onClose,
  onSelectAnchor,
  className,
}: AnchorObservationCardProps) {
  const [mediaIndex, setMediaIndex] = useState(0)
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({})

  const nearby = useMemo(() => {
    if (!anchor) return []
    return siblings
      .filter((s) => s.id !== anchor.id)
      .map((s) => ({ ...s, dist: angularDistanceDeg(anchor, s) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3)
  }, [anchor, siblings])

  if (loading || !anchor) {
    return (
      <div className={cn('ds-glass-strong rounded-ds-panel p-4', className)} aria-busy="true">
        <Skeleton className="mb-4 aspect-[16/10] w-full" />
        <SkeletonText lines={4} />
      </div>
    )
  }

  const media = anchor.media.filter((m) => !imgFailed[m.url])
  const current = media[Math.min(mediaIndex, Math.max(0, media.length - 1))]

  return (
    <article
      className={cn('ds-glass-strong flex max-h-full flex-col overflow-hidden rounded-ds-panel', className)}
      aria-labelledby={`anchor-${anchor.id}-title`}
    >
      {/* Ảnh */}
      <div className="relative shrink-0 bg-black/40">
        {current ? (
          <figure>
            {/* Ảnh từ thư viện NASA (domain ngoài) — dùng <img> thường, không qua next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={current.captionVi}
              loading="lazy"
              // Màn thấp: ảnh không chiếm quá ~28% chiều cao để phần đọc còn chỗ.
              className="aspect-[16/10] max-h-[28vh] w-full object-cover"
              onError={() => setImgFailed((f) => ({ ...f, [current.url]: true }))}
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2 pt-8 text-[11px] leading-snug text-white/85">
              {current.captionVi}
              <span className="mt-0.5 block text-white/55">
                Ảnh: {current.credit}
                {current.sourceUrl && (
                  <a href={current.sourceUrl} target="_blank" rel="noreferrer noopener" className="ml-1 inline-flex items-center gap-0.5 underline-offset-2 hover:underline">
                    nguồn <ExternalLink className="h-2.5 w-2.5" aria-hidden />
                  </a>
                )}
              </span>
            </figcaption>
            {media.length > 1 && (
              <div className="absolute right-2 top-2 flex gap-1">
                <button
                  type="button"
                  className="rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                  onClick={() => setMediaIndex((i) => (i - 1 + media.length) % media.length)}
                  aria-label="Ảnh trước"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                  onClick={() => setMediaIndex((i) => (i + 1) % media.length)}
                  aria-label="Ảnh sau"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </figure>
        ) : (
          <div className="flex aspect-[16/6] items-center justify-center text-xs text-ds-muted">
            <MapPin className="mr-1.5 h-4 w-4" aria-hidden /> Chưa có ảnh cho địa danh này
          </div>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute left-2 top-2 rounded-full bg-black/55 p-1.5 text-white hover:bg-black/75"
            aria-label="Đóng cửa sổ quan sát"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nội dung */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <header>
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="solar">{ANCHOR_KIND_VI[anchor.kind]}</Badge>
            <span className="font-mono text-[11px] text-ds-muted">{formatCoord(anchor.lat, anchor.lng)}</span>
          </div>
          <h3 id={`anchor-${anchor.id}-title`} className="font-display text-lg leading-tight text-ds-text">
            {anchor.titleVi}
          </h3>
          <p className="mt-1 text-sm text-ds-muted">{anchor.blurbVi}</p>
        </header>

        {anchor.stats.length > 0 && (
          <dl className="grid grid-cols-2 gap-2">
            {anchor.stats.map((s) => (
              <div key={s.labelVi} className="rounded-ds-control border border-ds-border bg-ds-surface/40 px-3 py-2">
                <dt className="ds-eyebrow text-[10px]">{s.labelVi}</dt>
                <dd className="mt-0.5 font-mono text-sm text-ds-text">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="ds-prose text-sm">
          {anchor.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {anchor.missionEntityIds.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {anchor.missionEntityIds.map((id) => (
              <Link
                key={id}
                href={`/explore?entity=${encodeURIComponent(id)}`}
                className="inline-flex items-center gap-1 rounded-ds-chip border border-ds-border bg-ds-surface/40 px-2 py-1 text-xs text-ds-text hover:border-ds-accent/50"
              >
                <Rocket className="h-3 w-3 text-ds-accent" aria-hidden />
                {missionNames[id] || humanizeEntityId(id)}
              </Link>
            ))}
          </div>
        )}

        <div>
          <h4 className="ds-eyebrow mb-2">Kiểm tra nhanh</h4>
          <AnchorCheckpoint key={`${anchor.bodyId}/${anchor.id}`} anchor={anchor} />
        </div>

        {nearby.length > 0 && onSelectAnchor && (
          <div>
            <h4 className="ds-eyebrow mb-2">Địa danh khác trên thiên thể này</h4>
            <ul className="space-y-1">
              {nearby.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onSelectAnchor(n.id)}
                    className="flex w-full items-center gap-2 rounded-ds-control px-2 py-1.5 text-left text-sm hover:bg-ds-surface/60"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-300" aria-hidden />
                    <span className="flex-1 truncate">{n.titleVi}</span>
                    <span className="font-mono text-[11px] text-ds-muted">{Math.round(n.dist)}°</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <RelatedRail
          urn={urn.anchor(anchor.bodyId, anchor.id)}
          title="Học tiếp"
          kinds={['concept', 'lesson', 'article']}
          variant="panel"
          limitPerGroup={4}
        />

        <p className="text-[11px] text-ds-muted">
          Link chia sẻ:{' '}
          <Link href={anchorHref(anchor.bodyId, anchor.id)} className="font-mono underline-offset-2 hover:underline">
            {anchorHref(anchor.bodyId, anchor.id)}
          </Link>
        </p>
      </div>
    </article>
  )
}

/** Danh sách địa danh trong panel thiên thể. */
export function AnchorList({
  anchors,
  activeId,
  onSelect,
  className,
}: {
  anchors: SurfaceAnchorSummary[]
  activeId?: string | null
  onSelect: (anchorId: string) => void
  className?: string
}) {
  if (!anchors.length) return null
  return (
    <section className={cn('space-y-3', className)} aria-label="Địa danh trên bề mặt">
      <p className="text-[13px] leading-relaxed text-ds-muted">
        Chọn một địa danh: camera bay tới đúng vị trí trên bề mặt và mở ảnh thật, số liệu, câu hỏi kiểm tra.
      </p>
      <ul className="grid gap-2">
        {anchors.map((a) => {
          const active = activeId === a.id
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => onSelect(a.id)}
                aria-pressed={active}
                className={cn(
                  'group flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition-colors',
                  active
                    ? 'border-orange-300/60 bg-orange-300/[0.12] shadow-[inset_0_0_0_1px_rgba(253,186,116,0.35)]'
                    : 'border-white/[0.08] bg-ds-surface/30 hover:border-orange-300/40 hover:bg-ds-surface/60',
                )}
              >
                {a.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.thumbUrl} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-ds-surface/60">
                    <MapPin className="h-5 w-5 text-ds-muted" aria-hidden />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[14.5px] font-semibold text-ds-text">{a.titleVi}</span>
                  </span>
                  <span className="mt-0.5 block font-mono text-[10.5px] uppercase tracking-[0.12em] text-orange-200/80">
                    {ANCHOR_KIND_VI[a.kind]}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-ds-muted">{a.blurbVi}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
