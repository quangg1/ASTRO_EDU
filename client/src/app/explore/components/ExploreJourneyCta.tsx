'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen, PlayCircle, Route } from 'lucide-react'
import { useLearnerNextAction } from '@/features/learning-path/public'
import { saveEduJourneyContext } from '@/lib/eduJourney'
import { buttonVariants } from '@/design-system'

type Props = {
  entityLabel?: string
  /** Lesson linked to current entity — preferred over global next-action when present. */
  lessonHref?: string
  lessonTitle?: string
  exploreHref?: string
}

/**
 * Sticky single CTA for Explore — replaces full LearningStartGuide overlay.
 * Prefer entity→lesson link; otherwise “Tiếp tục lộ trình” from next-action.
 */
export function ExploreJourneyCta({
  entityLabel,
  lessonHref,
  lessonTitle,
  exploreHref,
}: Props) {
  const { nextAction } = useLearnerNextAction()

  const relatedHref = lessonHref || null
  const continueHref = nextAction.href
  const primaryHref = relatedHref || continueHref
  const primaryLabel = relatedHref
    ? 'Học bài liên quan'
    : nextAction.hasProgress
      ? 'Tiếp tục lộ trình'
      : 'Bắt đầu lộ trình'
  const subtitle = relatedHref
    ? lessonTitle || (entityLabel ? `Từ ${entityLabel} sang lộ trình học` : 'Bài học gắn với thiên thể đang xem')
    : nextAction.lessonTitle || nextAction.title

  const onClick = () => {
    saveEduJourneyContext({
      entityLabel,
      lessonHref: primaryHref,
      lessonTitle: lessonTitle || nextAction.lessonTitle,
      exploreHref: exploreHref || (typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/explore'),
      view: 'showcase',
    })
  }

  return (
    // md+: đứng bên trái trợ lý Cosmo (Live2D 148 px ở góc phải dưới) thay vì nằm dưới nó.
    <div className="pointer-events-none fixed bottom-[calc(9.25rem+env(safe-area-inset-bottom))] left-4 right-4 z-[23] sm:left-auto sm:right-5 md:bottom-[5.25rem] md:right-[10rem] min-[1440px]:bottom-5 sm:w-[min(22rem,calc(100vw-2rem))]">
      <div className="ds-glass-strong ds-hairline pointer-events-auto relative overflow-hidden rounded-2xl p-3.5">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[radial-gradient(closest-side,rgba(126,231,255,0.25),transparent)]"
        />
        <p className="relative flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-cyan-200">
          <Route className="h-3 w-3" aria-hidden />
          {relatedHref ? '3D → Lộ trình' : 'Bước tiếp theo'}
        </p>
        <p className="relative mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-ds-text">{subtitle}</p>
        <div className="relative mt-3 flex flex-wrap gap-2">
          <Link
            href={primaryHref}
            onClick={onClick}
            className={buttonVariants({
              variant: 'primary',
              size: 'sm',
              className: 'group h-9 flex-1 rounded-full !bg-[#7ee7ff] !text-[#042028]',
            })}
          >
            {relatedHref ? <BookOpen /> : <PlayCircle />}
            {primaryLabel}
            <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          {relatedHref && continueHref !== relatedHref ? (
            <Link
              href={continueHref}
              onClick={onClick}
              className={buttonVariants({ variant: 'glass', size: 'sm', className: 'h-9 rounded-full' })}
            >
              Lộ trình
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  )
}
