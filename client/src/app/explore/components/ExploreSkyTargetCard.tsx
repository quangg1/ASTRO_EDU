'use client'

import { useState } from 'react'
import { DeepSkyPhoto } from './DeepSkyPhoto'
import { BookOpen, Building2, ChevronDown, ChevronUp, Compass, MoonStar, Star, Sun, X } from 'lucide-react'
import {
  describeVisibilityVi,
  getConstellationGuideVi,
  skyTargetDisplayNames,
  type SkyExploreTarget,
  type SkyObserver,
  formatSkyClockVi,
  DEEP_SKY_EQUIPMENT_VI,
  deepSkyEquipmentFor,
  formatLightYearsVi,
} from '@/features/explore/public'
import type { SkyTargetVisibilityInfo } from '../hooks/useSkyTargetVisibility'
import type { HighlightedStarInfo } from '../hooks/useHighlightedStar'

type Props = {
  target: SkyExploreTarget | null
  targetId: string
  fallbackLabel: string
  observer: SkyObserver
  info: SkyTargetVisibilityInfo | null
  /** Mặt Trời đang cao (> −6°) ở nơi quan sát. */
  daylight: boolean
  placeLabel: string
  learnOpen: boolean
  onOpenLearn: () => void
  onOpenCatalog: () => void
  onOpenLocation: () => void
  onShowEvening: () => void
  /** Sao đang được chọn trên bầu trời (bấm chấm sao / tên sao). */
  highlightStar?: HighlightedStarInfo | null
  onClearHighlight?: () => void
  /** Danh mục đã tải xong (hoặc đã bỏ cuộc) — không có `target` nghĩa là đối tượng không có trên bầu trời. */
  catalogReady?: boolean
  /** Bỏ chọn (nhìn tự do). */
  onClose?: () => void
  /** Phần chòm (trên chân trời) đang bị nhà / cây / núi che (0–1). */
  occludedFraction?: number
}

function firstSentence(s: string): string {
  const m = s.match(/^.*?[.!?](\s|$)/)
  return (m ? m[0] : s).trim()
}

/** “Mình đang nhìn gì?” — thẻ mục tiêu đang chọn + trạng thái nhìn thấy tại nơi quan sát. */
export function ExploreSkyTargetCard({
  target,
  highlightStar = null,
  onClearHighlight,
  catalogReady = true,
  targetId,
  fallbackLabel,
  observer,
  info,
  daylight,
  placeLabel,
  learnOpen,
  onOpenLearn,
  onOpenCatalog,
  onOpenLocation,
  onShowEvening,
  onClose,
  occludedFraction = 0,
}: Props) {
  const [collapsed, setCollapsed] = useState(false)
  const names = target ? skyTargetDisplayNames(target) : { primary: fallbackLabel, secondary: null }
  const guide = getConstellationGuideVi(targetId)
  const kindLabel =
    target?.kind === 'constellation'
      ? target.zodiac
        ? 'Chòm sao hoàng đạo'
        : 'Chòm sao'
      : target?.kind === 'deepsky' && target.deepSky
        ? target.deepSky.typeVi
      : target?.kind === 'body'
        ? targetId === 'planet-moon'
          ? 'Vệ tinh'
          : targetId === 'planet-sun'
            ? 'Ngôi sao'
            : 'Hành tinh'
        : 'Thiên thể'

  const v = info?.visibility
  const status = v
    ? describeVisibilityVi(v, observer)
    : target
      ? 'Đang tính vị trí…'
      : catalogReady
        ? 'Chưa có trên bản đồ bầu trời — chọn đối tượng khác trong Danh mục'
        : 'Đang tải dữ liệu chòm sao…'
  const dot = !v
    ? 'bg-slate-500'
    : v.kind === 'never'
      ? 'bg-rose-400'
      : v.aboveHorizon
        ? v.altDeg < 15
          ? 'bg-amber-300'
          : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
        : 'bg-slate-500'

  return (
    <section
      aria-label="Đang xem"
      className={`pointer-events-auto fixed left-2 right-2 top-[6.4rem] z-[22] rounded-2xl border border-white/10 bg-[#060a14]/80 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md transition-opacity sm:left-4 sm:right-auto sm:top-[4.6rem] sm:w-[20.5rem] ${
        learnOpen ? 'max-sm:hidden' : ''
      }`}
    >
      <div className="flex items-start gap-2 px-3.5 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/80">
            Đang xem · {kindLabel}
          </p>
          <h2 className="mt-0.5 truncate text-lg font-semibold leading-tight text-white">{names.primary}</h2>
          {names.secondary ? (
            <p className="truncate text-[11px] text-slate-400">{names.secondary}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="mt-0.5 shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-white/5 hover:text-white"
          aria-label={collapsed ? 'Mở rộng thẻ' : 'Thu gọn thẻ'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="mt-0.5 shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Bỏ chọn (Esc)"
            title="Bỏ chọn — nhìn tự do (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <p className="flex items-center gap-2 px-3.5 text-xs text-slate-200">
        <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden />
        <span className="min-w-0">
          <button
            type="button"
            onClick={onOpenLocation}
            className="inline-flex items-center gap-0.5 text-slate-400 underline decoration-dotted underline-offset-2 transition hover:text-sky-200"
            title="Đổi nơi quan sát"
          >
            Tại {placeLabel}
            <ChevronDown className="h-3 w-3" />
          </button>
          <span className="text-slate-400">: </span>
          {status}
        </span>
      </p>

      {highlightStar ? (
        <div className="mx-3.5 mt-2.5 flex items-start gap-2 rounded-xl border border-sky-300/25 bg-sky-400/[0.07] px-2.5 py-2">
          <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-200" aria-hidden />
          <div className="min-w-0 flex-1 text-[12px] leading-snug">
            <p className="font-semibold text-slate-50">
              {highlightStar.nameVi ? `${highlightStar.nameVi} (${highlightStar.name})` : highlightStar.name}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Cấp sáng {highlightStar.mag.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ·{' '}
              {highlightStar.altDeg > 0
                ? `cao ${Math.round(highlightStar.altDeg)}° trên chân trời`
                : 'đang dưới chân trời'}
            </p>
          </div>
          {onClearHighlight ? (
            <button
              type="button"
              onClick={onClearHighlight}
              className="rounded-full p-1 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
              aria-label="Bỏ chọn sao"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      {!collapsed && v?.aboveHorizon && occludedFraction > 0 ? (
        <div className="mx-3.5 mt-2.5 flex items-start gap-2 rounded-xl border border-orange-300/25 bg-orange-500/[0.08] px-2.5 py-2">
          <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-200" aria-hidden />
          <div className="min-w-0 text-[11px] leading-relaxed text-orange-50/90">
            {occludedFraction >= 0.95 ? 'Đang bị nhà, cây che khuất' : `Bị nhà, cây che khoảng ${Math.round(occludedFraction * 100)}%`}{' '}
            — hình chòm được vẽ màu cam xuyên vật cản để bạn biết nó ở đâu.
            {v.transitAt && v.transitAt.getTime() > Date.now() && v.transitAltDeg > v.altDeg + 5 ? (
              <span className="mt-0.5 block text-orange-100/80">
                Lên cao nhất lúc {formatSkyClockVi(v.transitAt, observer)} (~{Math.round(v.transitAltDeg)}°), dễ thấy hơn.
              </span>
            ) : null}
            <button
              type="button"
              onClick={onOpenLocation}
              className="mt-1 block font-semibold text-orange-200 underline-offset-2 hover:underline"
            >
              Chọn nơi ngắm thoáng hơn
            </button>
          </div>
        </div>
      ) : null}

      {!collapsed ? (
        <>
          {daylight ? (
            <div className="mx-3.5 mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-500/[0.08] px-2.5 py-2">
              <Sun className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <div className="min-w-0 text-[11px] leading-relaxed text-amber-50/90">
                Trời đang sáng — ánh Mặt Trời che mất các vì sao. Đường nối chòm sao vẫn hiện mờ để bạn biết
                chúng ở đâu.
                <button
                  type="button"
                  onClick={onShowEvening}
                  className="mt-1 flex items-center gap-1 font-semibold text-amber-200 underline-offset-2 hover:underline"
                >
                  <MoonStar className="h-3 w-3" />
                  Xem bầu trời lúc 21:00 tối nay
                </button>
              </div>
            </div>
          ) : null}

          {target?.deepSky ? (
            <div className="mx-3.5 mt-2.5 rounded-xl border border-violet-300/20 bg-violet-500/[0.07] px-2.5 py-2 text-[11px] leading-relaxed text-violet-50/90">
              <DeepSkyPhoto target={target} withCredit className="mb-2" />
              <p className="flex flex-wrap gap-x-2 gap-y-0.5 text-violet-100">
                <span>Cấp sáng {target.mag?.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</span>
                <span aria-hidden>·</span>
                <span>Cần: {DEEP_SKY_EQUIPMENT_VI[deepSkyEquipmentFor(target.mag ?? 99, observer.bortle)]}</span>
                <span aria-hidden>·</span>
                <span>{formatLightYearsVi(target.deepSky.distLy)}</span>
              </p>
              {target.museumBlurbVi ? (
                <p className="mt-1 text-violet-50/75">{firstSentence(target.museumBlurbVi)}</p>
              ) : null}
            </div>
          ) : null}

          {guide ? (
            <p className="mt-2 hidden px-3.5 text-[11px] leading-relaxed text-slate-400 sm:block">
              {firstSentence(guide.storyVi)}
            </p>
          ) : null}

          <div className="flex gap-2 px-3.5 pb-3 pt-2.5">
            <button
              type="button"
              onClick={onOpenLearn}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-white/90"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {target?.kind === 'constellation' ? 'Câu chuyện & cách tìm' : 'Tìm hiểu thêm'}
            </button>
            <button
              type="button"
              onClick={onOpenCatalog}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
            >
              <Compass className="h-3.5 w-3.5" />
              Đổi
            </button>
          </div>
        </>
      ) : (
        <div className="h-2.5" />
      )}
    </section>
  )
}
