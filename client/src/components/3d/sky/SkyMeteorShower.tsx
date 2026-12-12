'use client'

import { useEffect, useRef } from 'react'
import { equatorialToSceneVector, type SkyObserver } from '@/features/explore/lib/skyObserver'
import { stereographicScreenPercent } from './skyScreenProject'
import type { SkyViewState } from './skyViewState'

type Props = {
  radiantRaDeg: number
  radiantDecDeg: number
  observer: SkyObserver
  view: SkyViewState
  fovDeg: number
  aspect: number
  /** 1 = đêm tối, 0 = ban ngày — ban ngày không vẽ. */
  nightVisibility: number
  /** Đất đang che (nhà, cây) → không vẽ đoạn nằm sau vật cản. */
  isOccluded?: (dir: [number, number, number]) => boolean
}

type Meteor = {
  start: [number, number, number]
  end: [number, number, number]
  born: number
  life: number
  bright: number
}

const DEG = Math.PI / 180

function norm(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

function cross(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

/** Điểm cách `r` một góc `ang` theo hướng vuông góc `u` (đường tròn lớn qua điểm phát xạ). */
function along(r: [number, number, number], u: [number, number, number], ang: number): [number, number, number] {
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  return norm([r[0] * c + u[0] * s, r[1] * c + u[1] * s, r[2] * c + u[2] * s])
}

function lerpDir(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return norm([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
}

/**
 * Mô phỏng mưa sao băng: các vệt sáng xuất hiện ngẫu nhiên, bay dọc đường tròn lớn ra xa điểm phát xạ
 * (đúng hình học thật — mọi vệt kéo dài ngược lại đều gặp nhau ở điểm phát xạ). Chạy nhanh hơn thực tế
 * để người xem kịp thấy.
 */
export function SkyMeteorShower({
  radiantRaDeg,
  radiantDecDeg,
  observer,
  view,
  fovDeg,
  aspect,
  nightVisibility,
  isOccluded,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const meteorsRef = useRef<Meteor[]>([])
  const propsRef = useRef({ radiantRaDeg, radiantDecDeg, observer, view, fovDeg, aspect, nightVisibility, isOccluded })
  propsRef.current = { radiantRaDeg, radiantDecDeg, observer, view, fovDeg, aspect, nightVisibility, isOccluded }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    let nextSpawn = performance.now() + 300

    const spawn = (now: number) => {
      const p = propsRef.current
      const r = norm(equatorialToSceneVector(p.radiantRaDeg, p.radiantDecDeg, p.observer))
      // Hướng ngẫu nhiên vuông góc với điểm phát xạ.
      const helper: [number, number, number] = Math.abs(r[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
      const e1 = norm(cross(r, helper))
      const e2 = norm(cross(r, e1))
      const phi = Math.random() * Math.PI * 2
      const u = norm([
        e1[0] * Math.cos(phi) + e2[0] * Math.sin(phi),
        e1[1] * Math.cos(phi) + e2[1] * Math.sin(phi),
        e1[2] * Math.cos(phi) + e2[2] * Math.sin(phi),
      ])
      const a0 = (6 + Math.random() * 50) * DEG
      const len = (5 + Math.random() * 14) * DEG
      const start = along(r, u, a0)
      const end = along(r, u, a0 + len)
      if (start[1] < 0.03 && end[1] < 0.03) return // cả vệt dưới chân trời
      meteorsRef.current.push({ start, end, born: now, life: 450 + Math.random() * 700, bright: 0.55 + Math.random() * 0.45 })
    }

    const frame = (now: number) => {
      const p = propsRef.current
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      if (p.nightVisibility > 0.05) {
        if (now >= nextSpawn) {
          spawn(now)
          nextSpawn = now + 250 + Math.random() * 650
        }
        const toPx = (d: [number, number, number]) => {
          const s = stereographicScreenPercent(d, p.view, p.fovDeg, p.aspect)
          return s ? { x: (s.leftPct / 100) * w, y: (s.topPct / 100) * h } : null
        }
        meteorsRef.current = meteorsRef.current.filter((m) => now - m.born < m.life)
        for (const m of meteorsRef.current) {
          const t = (now - m.born) / m.life
          const head = lerpDir(m.start, m.end, Math.min(1, t * 1.15))
          const tail = lerpDir(m.start, m.end, Math.max(0, t * 1.15 - 0.45))
          if (head[1] < 0 || (p.isOccluded && p.isOccluded(head))) continue
          const a = toPx(tail)
          const b = toPx(head)
          if (!a || !b) continue
          const fade = Math.sin(Math.PI * Math.min(1, t)) * m.bright * Math.min(1, p.nightVisibility * 1.3)
          const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
          g.addColorStop(0, 'rgba(255,255,255,0)')
          g.addColorStop(1, `rgba(235,245,255,${fade.toFixed(3)})`)
          ctx.strokeStyle = g
          ctx.lineWidth = 1.6
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden />
}
