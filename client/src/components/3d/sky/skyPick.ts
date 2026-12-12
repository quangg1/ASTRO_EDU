import type { SkyViewState } from './skyViewState'
import { stereographicScreenPercent } from './skyScreenProject'
import { SKY_FOV_DEG } from './skyVisuals'

export type SkyPickCandidate = {
  id: string
  dir: [number, number, number]
  /** Bán kính hit-test (px). Mặc định 18 px — đủ cho ngón tay / chấm sao nhỏ. */
  hitRadiusPx?: number
  /** Độ sáng (nhỏ = sáng) — khi hai đối tượng cùng gần, ưu tiên cái sáng hơn. */
  mag?: number
}

const DEFAULT_HIT_PX = 18

/**
 * Chọn đối tượng gần điểm chạm nhất — đo bằng pixel (không méo theo tỉ lệ khung như cách đo % cũ).
 * `allowBelowHorizon`: khi mặt đất còn đục thì không chọn xuyên đất.
 */
export function pickNearestSkyObject(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  view: SkyViewState,
  candidates: SkyPickCandidate[],
  fovDeg = SKY_FOV_DEG,
  allowBelowHorizon = false,
): string | null {
  const w = Math.max(rect.width, 1)
  const h = Math.max(rect.height, 1)
  const aspect = w / h
  const px = clientX - rect.left
  const py = clientY - rect.top

  let bestId: string | null = null
  let bestScore = Infinity

  for (const c of candidates) {
    if (!allowBelowHorizon && c.dir[1] < -0.01) continue
    const p = stereographicScreenPercent(c.dir, view, fovDeg, aspect)
    if (!p) continue
    const dx = (p.leftPct / 100) * w - px
    const dy = (p.topPct / 100) * h - py
    const dist = Math.hypot(dx, dy)
    const hit = c.hitRadiusPx ?? DEFAULT_HIT_PX
    if (dist > hit) continue
    // Khoảng cách là chính; đối tượng sáng hơn được cộng điểm nhẹ.
    const score = dist + Math.max(-2, Math.min(6, c.mag ?? 3)) * 1.5
    if (score < bestScore) {
      bestScore = score
      bestId = c.id
    }
  }

  return bestId
}
