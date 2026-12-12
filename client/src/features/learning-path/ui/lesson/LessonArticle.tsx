'use client'

import dynamic from 'next/dynamic'
import type { MouseEventHandler } from 'react'
import { Info, Lightbulb, OctagonAlert, TriangleAlert } from 'lucide-react'
import { SectionPreview } from '@/components/studio/LessonPreview'
import type { ArticleBlock } from './lessonArticleModel'
import { LessonSlider } from './LessonSlider'

const LessonChart = dynamic(() => import('./LessonChart'), {
  ssr: false,
  loading: () => <div className="h-[320px] w-full animate-pulse rounded-md bg-white/[0.03]" />,
})
const MathBlock = dynamic(() => import('@/components/studio/blocks/MathBlock'), { ssr: false })

const CALLOUT = {
  info: { cls: 'lp-callout--info', Icon: Info, label: 'Ghi chú' },
  tip: { cls: 'lp-callout--tip', Icon: Lightbulb, label: 'Gợi ý' },
  warning: { cls: 'lp-callout--warning', Icon: TriangleAlert, label: 'Lưu ý' },
  danger: { cls: 'lp-callout--danger', Icon: OctagonAlert, label: 'Cảnh báo' },
} as const

function Html({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** richtext có thể lưu `html` hoặc chỉ `bullets` (mục tiêu, tóm tắt) — ghép cả hai. */
function richHtml(b: ArticleBlock): string {
  const html = String(b.sec.html || b.sec.content || '').trim()
  const bullets = (b.sec.bullets || []).map((x) => String(x).trim()).filter(Boolean)
  const list = bullets.length ? `<ul>${bullets.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''
  return html + list
}

function Caption({ label, title, caption }: { label: string; title?: string; caption?: string }) {
  const t = String(title || '').trim()
  const c = String(caption || '').trim()
  if (!t && !c) return null
  return (
    <figcaption>
      <span className="lp-fig-label">{label}.</span> {t ? <span className="text-slate-200">{t.replace(/\.$/, '')}.</span> : null}{' '}
      {c}
    </figcaption>
  )
}

function Block({ b }: { b: ArticleBlock }) {
  const s = b.sec
  switch (b.role) {
    case 'intro':
      return (
        <div className="lp-intro">
          {s.title ? <h2 className="lp-intro-title">{s.title}</h2> : null}
          <Html html={richHtml(b)} className="lp-prose lp-lede" />
        </div>
      )
    case 'objectives':
      return (
        <div className="lp-box lp-box--objectives">
          <p className="lp-kicker">Mục tiêu bài học</p>
          <Html html={richHtml(b)} className="lp-prose lp-prose--compact" />
        </div>
      )
    case 'heading':
      return (
        <>
          <h2 className="lp-h2">
            <span className="lp-h-num">{b.sectionNo}</span>
            {s.title}
          </h2>
          <Html html={richHtml(b)} className="lp-prose" />
        </>
      )
    case 'subheading':
      return (
        <>
          <h3 className="lp-h3">{s.title}</h3>
          <Html html={richHtml(b)} className="lp-prose" />
        </>
      )
    case 'summary':
      return (
        <div className="lp-box lp-box--summary">
          <p className="lp-kicker">Tóm tắt</p>
          <Html html={richHtml(b)} className="lp-prose lp-prose--compact" />
        </div>
      )
    case 'references':
      return (
        <div className="lp-references">
          <h2 className="lp-references-title">Tài liệu tham khảo</h2>
          <Html html={richHtml(b)} className="lp-prose lp-prose--refs" />
        </div>
      )
    case 'figure': {
      if (s.type === 'chart') {
        return (
          <figure className="lp-figure lp-wide">
            <div className="lp-chart-frame">
              <LessonChart section={s} />
            </div>
            <Caption label={`Hình ${b.figureNo}`} title={s.title} caption={s.caption} />
          </figure>
        )
      }
      const pct = Number(s.imageWidthPct)
      const narrow = Number.isFinite(pct) && pct > 0 && pct < 90
      return (
        <figure className={`lp-figure ${narrow ? '' : 'lp-wide'}`}>
          {s.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- ảnh ngoài (NASA), kích thước không biết trước
            <img
              src={s.imageUrl}
              alt={String(s.title || s.caption || '')}
              loading="lazy"
              decoding="async"
              style={narrow ? { maxWidth: `${pct}%` } : undefined}
            />
          ) : null}
          <Caption label={`Hình ${b.figureNo}`} title={s.title} caption={s.caption} />
        </figure>
      )
    }
    case 'equation':
      return (
        <div className="lp-equation">
          {s.title ? <p className="lp-equation-title">{s.title}</p> : null}
          <div className="lp-equation-row">
            <div className="lp-equation-math">{s.latex ? <MathBlock latex={s.latex} displayMode /> : null}</div>
            <span className="lp-equation-no">({b.equationNo})</span>
          </div>
          {s.caption ? <p className="lp-equation-caption">{s.caption}</p> : null}
        </div>
      )
    case 'interactive':
      return <LessonSlider section={s} />
    case 'callout': {
      const v = CALLOUT[(s.calloutVariant as keyof typeof CALLOUT) || 'info'] ?? CALLOUT.info
      const Icon = v.Icon
      return (
        <aside className={`lp-callout ${v.cls}`}>
          <p className="lp-callout-title">
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {s.title || v.label}
          </p>
          <p className="lp-callout-body">{s.content}</p>
        </aside>
      )
    }
    default:
      return (
        <div className="my-8">
          <SectionPreview sec={s} />
        </div>
      )
  }
}

type Props = {
  blocks: ArticleBlock[]
  onMouseMove?: MouseEventHandler<HTMLElement>
  onMouseLeave?: MouseEventHandler<HTMLElement>
  onClick?: MouseEventHandler<HTMLElement>
}

/** Thân bài Lộ trình: một cột đọc liền mạch, hình/công thức đánh số, chú thích dưới hình. */
export function LessonArticle({ blocks, onMouseMove, onMouseLeave, onClick }: Props) {
  return (
    <article className="lp-article" onMouseMove={onMouseMove} onMouseLeave={onMouseLeave} onClick={onClick}>
      {blocks.map((b) => (
        <section key={b.id} id={b.id} data-role={b.role} className="scroll-mt-28">
          <Block b={b} />
        </section>
      ))}
    </article>
  )
}
