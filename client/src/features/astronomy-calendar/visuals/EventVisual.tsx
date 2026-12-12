'use client'

import type { ReactNode } from 'react'
import type { AstronomyCalendarEvent } from '../types'
import { TYPE_COLORS } from '../lib/observingUi'
import { EventTypeIcon } from '../components/calendarUiPrimitives'
import { MoonPhaseDisc } from './MoonPhaseDisc'
import {
  EclipseContactsTable,
  LunarEclipseMoonView,
  LunarEclipseShadowMap,
  SolarEclipseDiscView,
  SunEarthMoonSchematic,
} from './EclipseVisuals'
import { MeteorRadiantChart, RadiantAltitudeProfile } from './MeteorRadiantChart'
import { PlanetHorizonSketch } from './PlanetHorizonSketch'

function FallbackVisual({ event, className }: { event: AstronomyCalendarEvent; className?: string }) {
  const accent = TYPE_COLORS[event.type] || 'var(--color-accent)'
  return (
    <div
      className={`flex items-center justify-center ${className ?? ''}`}
      style={{ background: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${accent} 28%, transparent), transparent 70%)` }}
    >
      <EventTypeIcon type={event.type} accent={accent} className="h-10 w-10" />
    </div>
  )
}

/**
 * Minh hoạ nhỏ cho thẻ sự kiện — luôn lấp đầy khung chứa (khung quyết định kích thước).
 * Tất cả vẽ bằng SVG từ số liệu thật của API, không tải ảnh ngoài.
 */
export function EventCardVisual({ event, className }: { event: AstronomyCalendarEvent; className?: string }) {
  const v = event.observing?.visual
  const place = event.observing?.observer?.labelVi
  if (!v) return <FallbackVisual event={event} className={className} />
  switch (v.kind) {
    case 'moon':
      return (
        <div className={`flex items-center justify-center ${className ?? ''}`}>
          <MoonPhaseDisc phaseDeg={v.phaseDeg} brightLimbAngleDeg={v.brightLimbAngleDeg} size={104} />
        </div>
      )
    case 'lunar_eclipse':
      return (
        <div className={`flex items-center justify-center ${className ?? ''}`}>
          <LunarEclipseMoonView visual={v} size={108} />
        </div>
      )
    case 'solar_eclipse':
      return (
        <div className={`flex items-center justify-center ${className ?? ''}`}>
          <SolarEclipseDiscView visual={v} size={112} />
        </div>
      )
    case 'meteor_shower':
      return <MeteorRadiantChart visual={v} variant="card" placeLabel={place} className={`h-full w-full ${className ?? ''}`} />
    case 'planets':
      return <PlanetHorizonSketch visual={v} variant="card" placeLabel={place} className={`h-full w-full ${className ?? ''}`} />
    default:
      return <FallbackVisual event={event} className={className} />
  }
}

function Caption({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[11px] leading-relaxed text-ds-subtle">{children}</p>
}

/** Minh hoạ đầy đủ cho trang chi tiết sự kiện. */
export function EventDetailVisual({ event }: { event: AstronomyCalendarEvent }) {
  const v = event.observing?.visual
  const place = event.observing?.observer?.labelVi
  if (!v) return <FallbackVisual event={event} className="h-40 rounded-2xl" />

  switch (v.kind) {
    case 'moon':
      return (
        <figure className="flex flex-col items-center rounded-2xl border border-ds-border/50 bg-black/30 p-4">
          <MoonPhaseDisc phaseDeg={v.phaseDeg} brightLimbAngleDeg={v.brightLimbAngleDeg} size={168} />
          <figcaption>
            <Caption>
              Mặt Trăng sáng {v.illuminationPct}%
              {v.brightLimbAngleDeg != null && place ? ` — đúng góc nghiêng khi nhìn từ ${place} (thiên đỉnh ở phía trên).` : '.'}
            </Caption>
          </figcaption>
        </figure>
      )
    case 'lunar_eclipse':
      return (
        <div className="space-y-3">
          <figure className="overflow-hidden rounded-2xl border border-ds-border/50 bg-black/40 p-2">
            <LunarEclipseShadowMap visual={v} className="h-auto w-full" />
            <figcaption className="px-2 pb-1">
              <Caption>
                Bóng Trái Đất tại khoảng cách Mặt Trăng (đúng tỉ lệ). Đường nét đứt là đường đi của Mặt Trăng; đĩa trăng vẽ ở lúc cực đại.
                Độ lớn bóng tối {v.umbralMagnitude.toFixed(3)} · nửa tối {v.penumbralMagnitude.toFixed(3)}.
              </Caption>
            </figcaption>
          </figure>
          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
            <figure className="flex flex-col items-center rounded-2xl border border-ds-border/50 bg-black/30 p-3">
              <LunarEclipseMoonView visual={v} size={120} />
              <figcaption><Caption>Mặt Trăng lúc cực đại</Caption></figcaption>
            </figure>
            <figure className="rounded-2xl border border-ds-border/50 bg-black/30 p-3">
              <SunEarthMoonSchematic mode="lunar" className="h-auto w-full" />
              <figcaption><Caption>Sơ đồ không theo tỉ lệ.</Caption></figcaption>
            </figure>
          </div>
          <div className="rounded-2xl border border-ds-border/50 bg-ds-elevated/30 p-3">
            <EclipseContactsTable contacts={v.contacts} body="moon" />
          </div>
        </div>
      )
    case 'solar_eclipse':
      return (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
            <figure className="flex flex-col items-center rounded-2xl border border-ds-border/50 bg-black/40 p-3">
              <SolarEclipseDiscView visual={v} size={150} />
              <figcaption className="max-w-[12rem] text-center">
                <Caption>
                  {v.viewLabelVi}
                  {v.obscurationPct != null ? ` · che ${v.obscurationPct}%` : ''}
                </Caption>
              </figcaption>
            </figure>
            <figure className="rounded-2xl border border-ds-border/50 bg-black/30 p-3">
              <SunEarthMoonSchematic mode="solar" className="h-auto w-full" />
              <figcaption><Caption>Sơ đồ không theo tỉ lệ: chỉ nơi nằm trong bóng Mặt Trăng mới thấy nhật thực.</Caption></figcaption>
            </figure>
          </div>
          {v.contacts.length ? (
            <div className="rounded-2xl border border-ds-border/50 bg-ds-elevated/30 p-3">
              <EclipseContactsTable contacts={v.contacts} body="sun" />
            </div>
          ) : null}
        </div>
      )
    case 'meteor_shower':
      return (
        <div className="space-y-3">
          <figure className="overflow-hidden rounded-2xl border border-ds-border/50 bg-black/40">
            <MeteorRadiantChart visual={v} variant="detail" placeLabel={place} className="h-auto w-full" />
            <figcaption className="px-3 pb-2">
              <Caption>
                Bầu trời nhìn về hướng điểm tỏa lúc xem tốt nhất. Đường nối là hình chòm {v.constellationVi}; các vệt chỉ minh hoạ hướng bay —
                sao băng có thể xuất hiện ở bất kỳ đâu trên bầu trời.
              </Caption>
            </figcaption>
          </figure>
          <figure className="rounded-2xl border border-ds-border/50 bg-black/30 p-2">
            <RadiantAltitudeProfile visual={v} className="h-auto w-full" />
            <figcaption className="px-2">
              <Caption>Độ cao điểm tỏa trong đêm. Nền tím: trời đủ tối · vạch vàng: Mặt Trăng ở trên trời.</Caption>
            </figcaption>
          </figure>
        </div>
      )
    case 'planets':
      return (
        <figure className="overflow-hidden rounded-2xl border border-ds-border/50 bg-black/40">
          <PlanetHorizonSketch visual={v} variant="detail" placeLabel={place} className="h-auto w-full" />
          <figcaption className="px-3 pb-2">
            <Caption>Phương vị theo chiều ngang, độ cao so với chân trời theo chiều dọc.</Caption>
          </figcaption>
        </figure>
      )
    default:
      return <FallbackVisual event={event} className="h-40 rounded-2xl" />
  }
}
