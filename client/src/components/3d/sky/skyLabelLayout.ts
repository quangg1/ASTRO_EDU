import { stereographicScreenPercent } from './skyScreenProject'
import type { SkyLabel } from './SkyLabelsOverlay'
import type { SkyViewState } from './skyViewState'

export type LabelCandidate = SkyLabel & {
  priority: number
  mag?: number
  altDeg?: number
  /** Thuộc chòm đang ghim — được hiện xuyên đất ngay cả khi mặt đất chưa mờ. */
  pinned?: boolean
}

type Box = { left: number; top: number; right: number; bottom: number }

function overlaps(a: Box, b: Box, pad = 0.4): boolean {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  )
}

function labelBox(
  leftPct: number,
  topPct: number,
  w: number,
  h: number,
  above = true,
): Box {
  const half = w / 2
  const top = above ? topPct - h - 1 : topPct + 1
  return {
    left: leftPct - half,
    right: leftPct + half,
    top,
    bottom: top + h,
  }
}

/** Ngưỡng mag theo FOV — FOV nhỏ (zoom sâu) → hiện thêm sao mờ. */
/** Độ cao (°) từ vector scene Y=thiên đỉnh — fallback khi thiếu altDeg. */
function candidateAltDeg(c: LabelCandidate): number | undefined {
  if (c.altDeg != null) return c.altDeg
  const y = c.dir?.[1]
  if (y == null) return undefined
  return Math.asin(Math.min(1, Math.max(-1, y))) * (180 / Math.PI)
}

export function maxLabelMagForFov(fovDeg: number, emphasis: SkyLabel['emphasis']): number {
  if (emphasis === 'body') return fovDeg >= 130 ? 2.5 : 4
  if (emphasis === 'constellation') return 99
  if (fovDeg <= 32) return 6.2
  if (fovDeg <= 45) return 5.4
  if (fovDeg <= 60) return 4.6
  if (fovDeg <= 80) return 3.8
  if (fovDeg >= 130) return 0.8
  if (fovDeg >= 105) return 1.6
  if (fovDeg >= 85) return 2.2
  return 3.2
}

export function layoutSkyLabels(
  candidates: LabelCandidate[],
  view: SkyViewState,
  fovDeg: number,
  aspect = 1,
  allowBelowHorizon = false,
): SkyLabel[] {
  const sorted = [...candidates].sort((a, b) => b.priority - a.priority)
  const placed: SkyLabel[] = []
  const boxes: Box[] = []

  for (const c of sorted) {
    const altDeg = candidateAltDeg(c)
    if (altDeg != null && altDeg < 0 && !allowBelowHorizon) continue

    if (c.selected || c.forceShow) {
      const p = stereographicScreenPercent(c.dir, view, fovDeg, aspect)
      if (!p) continue
      placed.push({ ...c, altDeg, selected: c.selected })
      boxes.push(labelBox(p.leftPct, p.topPct, 14, 4, true))
      continue
    }

    const maxMag = maxLabelMagForFov(fovDeg, c.emphasis)
    if (c.mag != null && c.mag > maxMag && c.emphasis !== 'constellation') continue
    // Sát chân trời (0–8°) dễ đè lên cây/nhà → bỏ; phía dưới chân trời đã được lọc bằng allowBelowHorizon.
    if (altDeg != null && altDeg >= 0 && altDeg < 8 && c.emphasis !== 'body' && !c.forceShow) continue

    const p = stereographicScreenPercent(c.dir, view, fovDeg, aspect)
    if (!p) continue

    const w = c.emphasis === 'body' ? 11 : c.text.length > 8 ? 13 : 9
    const h = 3.2
    const box = labelBox(p.leftPct, p.topPct, w, h, true)
    if (boxes.some((b) => overlaps(box, b))) continue

    boxes.push(box)
    placed.push({
      id: c.id,
      text: c.text,
      dir: c.dir,
      emphasis: c.emphasis,
      selected: false,
      altDeg,
      // Vật thể sâu không có chấm sao để chạm → giữ cho nhãn bấm được.
      ...(c.emphasis === 'deepsky' ? { pickId: c.pickId } : {}),
    })
  }

  return placed
}
