'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  BookOpen,
  CalendarDays,
  Clock3,
  Eye,
  EyeOff,
  Globe2,
  Lightbulb,
  MapPin,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react'
import type { SkyExploreTarget, SkyObserver } from '@/features/explore/public'
import {
  describeVisibilityVi,
  formatMonthRangesVi,
  formatSkyClockVi,
  getConstellationGuideVi,
  latitudeVisibilityVi,
  resolveSkyTargetIllustrationUrl,
  skyTargetBrightestStars,
  skyTargetDisplayNames,
} from '@/features/explore/public'
import { ExploreLearningSteps } from './ExploreLearningSteps'
import { ExploreConceptChips } from './ExploreConceptChips'
import { ExploreSkyPanelBlocks } from './ExploreSkyPanelBlocks'
import type { useExplorePanelLearning } from '../hooks/useExplorePanelLearning'
import type { SkyTargetVisibilityInfo } from '../hooks/useSkyTargetVisibility'

type PanelLearning = ReturnType<typeof useExplorePanelLearning>

type Props = {
  open: boolean
  onClose: () => void
  target: SkyExploreTarget | null
  targetId: string
  title: string
  museumLabelVi: string
  panelLearning: PanelLearning
  loggedIn: boolean
  observer: SkyObserver
  placeLabel: string
  info: SkyTargetVisibilityInfo | null
  onOpenLocation: () => void
  solarLink?: { label: string; onOpen: () => void } | null
  lessonProgress?: { done: number; total: number }
  /** Bài học gắn với mục tiêu (nếu có). */
  lesson?: { href: string; title?: string } | null
}

export function ExploreSkyLearnPanel({
  open,
  onClose,
  target,
  targetId,
  title,
  museumLabelVi,
  panelLearning,
  loggedIn,
  observer,
  placeLabel,
  info,
  onOpenLocation,
  solarLink,
  lessonProgress,
  lesson,
}: Props) {
  const [imgFailed, setImgFailed] = useState<string | null>(null)
  const illustration = resolveSkyTargetIllustrationUrl(target)
  const showIllustration = Boolean(illustration) && imgFailed !== illustration
  const isConstellation = target?.kind === 'constellation'
  const names = target ? skyTargetDisplayNames(target) : { primary: title, secondary: null }
  const guide = getConstellationGuideVi(targetId)
  const stars = isConstellation ? skyTargetBrightestStars(target, 5) : []
  const panelBlocks = [
    ...(target?.panelConfig?.overviewBlocks || []),
    ...(target?.panelConfig?.skyBlocks || []),
  ]
  const stateBadge = String(target?.panelConfig?.stateBadge || '').trim()
  const cmsBlurb = target?.museumBlurbVi?.trim()
  const latInfo = info && isConstellation ? latitudeVisibilityVi(info.decDeg) : null
  const v = info?.visibility

  return (
    <aside
      aria-hidden={!open}
      aria-label={`Học về ${names.primary}`}
      className={`pointer-events-none fixed right-0 top-14 z-[25] flex h-[calc(100dvh-3.5rem)] w-full transition-transform duration-300 ease-out sm:w-[min(23rem,calc(100vw-1rem))] ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="pointer-events-auto flex h-full w-full flex-col border-l border-violet-500/15 bg-gradient-to-b from-[#14121f]/95 via-[#0a0f18]/97 to-[#06080f]/98 shadow-[-12px_0_40px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        <div className="flex items-start justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-violet-300/80">
              {isConstellation ? 'Chòm sao' : 'Thiên thể'}
            </p>
            {lessonProgress && lessonProgress.total > 0 ? (
              <p className="mt-0.5 text-[10px] tabular-nums text-slate-500">
                Bài học liên quan · {lessonProgress.done}/{lessonProgress.total}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:bg-white/8 hover:text-white"
            aria-label="Đóng panel học tập"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-24 md:pb-6">
          {showIllustration ? (
            <div className="relative mt-3 overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-950/40 to-black/60">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src={illustration!}
                  alt={`Hình minh họa chòm ${names.primary}`}
                  fill
                  className="object-contain p-3"
                  sizes="(max-width: 640px) 100vw, 23rem"
                  onError={() => setImgFailed(illustration)}
                />
              </div>
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0f18] via-transparent to-transparent"
                aria-hidden
              />
            </div>
          ) : null}

          <h2 className="mt-4 text-2xl font-semibold leading-tight tracking-tight text-white">
            {names.primary}
          </h2>
          {names.secondary ? <p className="mt-0.5 text-xs text-slate-400">{names.secondary}</p> : null}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {target?.iauCode ? <Chip>IAU {target.iauCode}</Chip> : null}
            {target?.zodiac ? <Chip tone="amber">Hoàng đạo</Chip> : null}
            {guide ? <Chip tone="violet">Nổi tiếng</Chip> : null}
            {stateBadge ? <Chip tone="violet">{stateBadge}</Chip> : null}
          </div>

          {/* Khi nào & ở đâu */}
          <Section icon={<MapPin className="h-3.5 w-3.5" />} title={`Tại ${placeLabel}`}>
            {v ? (
              <>
                <p className="text-sm font-medium text-white">{describeVisibilityVi(v, observer)}</p>
                {v.kind !== 'never' ? (
                  <dl className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                    <TimeCell label="Mọc" value={v.kind === 'circumpolar' ? 'Không lặn' : formatSkyClockVi(v.riseAt, observer)} />
                    <TimeCell
                      label={`Cao nhất${v.transitAltDeg > 0 ? ` · ${Math.round(Math.min(90, v.transitAltDeg))}°` : ''}`}
                      value={formatSkyClockVi(v.transitAt, observer)}
                    />
                    <TimeCell label="Lặn" value={v.kind === 'circumpolar' ? '—' : formatSkyClockVi(v.setAt, observer)} />
                  </dl>
                ) : null}
                {info?.bestMonths ? (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-300">
                    <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300/80" />
                    {info.bestMonths.length ? (
                      <span>
                        Ngắm đẹp nhất buổi tối (~21h): <b className="text-white">{formatMonthRangesVi(info.bestMonths)}</b>
                      </span>
                    ) : (
                      <span>Ở nơi này chòm sao không lên đủ cao vào buổi tối.</span>
                    )}
                  </p>
                ) : null}
                {latInfo ? (
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-400">
                    <Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300/60" />
                    <span>
                      {latInfo.seenFromVi}
                      {latInfo.neverSetsVi ? ` ${latInfo.neverSetsVi}` : ''}
                    </span>
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={onOpenLocation}
                  className="mt-2.5 text-[11px] font-medium text-sky-300 underline-offset-2 hover:underline"
                >
                  Thử ngắm từ nơi khác trên Trái Đất →
                </button>
              </>
            ) : (
              <p className="text-xs text-slate-500">Đang tính vị trí…</p>
            )}
          </Section>

          {guide ? (
            <>
              <Section icon={<BookOpen className="h-3.5 w-3.5" />} title="Câu chuyện">
                <p className="text-sm leading-relaxed text-slate-200/95">{guide.storyVi}</p>
                {guide.folkVi ? (
                  <p className="mt-2 rounded-xl border border-amber-300/15 bg-amber-500/[0.06] px-3 py-2 text-xs leading-relaxed text-amber-50/85">
                    <span className="font-semibold text-amber-200">Góc Việt Nam · </span>
                    {guide.folkVi}
                  </p>
                ) : null}
              </Section>
              <Section icon={<Lightbulb className="h-3.5 w-3.5" />} title="Cách tìm">
                <p className="text-sm leading-relaxed text-slate-200/95">{guide.findVi}</p>
                {guide.highlightsVi?.length ? (
                  <ul className="mt-2 space-y-1.5">
                    {guide.highlightsVi.map((h) => (
                      <li key={h} className="flex gap-2 text-xs leading-relaxed text-slate-300">
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-violet-300/80" />
                        {h}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Section>
            </>
          ) : cmsBlurb || museumLabelVi ? (
            <Section icon={<BookOpen className="h-3.5 w-3.5" />} title="Giới thiệu">
              <p className="text-sm leading-relaxed text-slate-300/95">{cmsBlurb || museumLabelVi}</p>
            </Section>
          ) : null}

          {stars.length ? (
            <Section icon={<Star className="h-3.5 w-3.5" />} title="Sao sáng nhất">
              <ul className="divide-y divide-white/[0.05] rounded-xl border border-white/[0.07] bg-white/[0.03]">
                {stars.map((s) => {
                  const visible = s.mag <= observer.magLimit
                  return (
                    <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-slate-100">{s.name}</span>
                        {s.nameVi ? (
                          <span className="block truncate text-[10px] text-slate-500">{s.nameVi}</span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] tabular-nums text-slate-400">cấp {s.mag.toFixed(1)}</span>
                        {visible ? (
                          <Eye className="h-3.5 w-3.5 text-emerald-300/90" aria-label="Thấy bằng mắt thường ở đây" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-slate-600" aria-label="Bị ô nhiễm ánh sáng che" />
                        )}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
                Cấp sao càng nhỏ càng sáng. <Eye className="inline h-3 w-3 align-[-2px]" /> = thấy bằng mắt
                thường với độ tối hiện tại (giới hạn cấp {observer.magLimit.toFixed(1)}).
              </p>
            </Section>
          ) : null}

          {guide && cmsBlurb ? (
            <p className="mt-4 text-sm leading-relaxed text-slate-300/95">{cmsBlurb}</p>
          ) : null}
          <ExploreSkyPanelBlocks blocks={panelBlocks} />

          {lesson?.href ? (
            <Link
              href={lesson.href}
              className="mt-5 flex items-center gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-950/30 px-3.5 py-3 transition hover:bg-cyan-900/40"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-cyan-200" />
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200/80">
                  Học tiếp
                </span>
                <span className="block truncate text-sm font-medium text-white">
                  {lesson.title || 'Bài học liên quan'}
                </span>
              </span>
            </Link>
          ) : null}

          <div className="mt-5 space-y-4 border-t border-white/[0.06] pt-4">
            <ExploreLearningSteps
              steps={panelLearning.steps}
              onStepAction={panelLearning.onStepAction}
              loggedIn={loggedIn}
            />
            <ExploreConceptChips
              chips={panelLearning.chipViews}
              loading={panelLearning.conceptsLoading}
              quizLoadingId={panelLearning.conceptQuizLoadingId}
              loggedIn={loggedIn}
              onChipClick={panelLearning.onConceptChipClick}
            />
          </div>

          {solarLink ? (
            <button
              type="button"
              onClick={solarLink.onOpen}
              className="mt-4 flex w-full items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-950/35 px-3 py-2.5 text-left text-xs text-cyan-100 transition hover:bg-cyan-900/45"
            >
              <Sun className="h-3.5 w-3.5 shrink-0" />
              {solarLink.label}
            </button>
          ) : null}

          <p className="mt-5 flex items-center gap-1.5 text-[10px] text-slate-600">
            <Clock3 className="h-3 w-3" />
            Giờ hiển thị theo giờ địa phương tại {placeLabel}.
          </p>
        </div>
      </div>
    </aside>
  )
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-200/80">
        {icon}
        <span className="truncate">{title}</span>
      </h3>
      {children}
    </section>
  )
}

function TimeCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.04] px-1.5 py-2">
      <dt className="text-[9px] uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-white">{value}</dd>
    </div>
  )
}

function Chip({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'amber' | 'violet' }) {
  const cls =
    tone === 'amber'
      ? 'border-amber-400/25 bg-amber-500/10 text-amber-100/90'
      : tone === 'violet'
        ? 'border-violet-400/25 bg-violet-500/10 text-violet-100/90'
        : 'border-white/10 bg-white/[0.04] text-slate-300'
  return <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${cls}`}>{children}</span>
}
