'use client'

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'

/** `?perf=1`: overlay renderer.info + p95 frame time. Also exposes `window.__perf` for scripts. */
export function isPerfHudEnabled(): boolean {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('perf') === '1'
}

export function ShowcasePerfHud() {
  const gl = useThree((s) => s.gl)
  const times = useRef<number[]>([])
  const last = useRef(0)

  useFrame(() => {
    const n = performance.now()
    if (last.current) {
      times.current.push(n - last.current)
      if (times.current.length > 300) times.current.shift()
    }
    last.current = n
  })

  useEffect(() => {
    const el = document.createElement('pre')
    el.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:99999;margin:0;padding:6px 8px;background:rgba(0,0,0,.7);color:#7CFC00;font:11px/1.3 monospace;pointer-events:none'
    document.body.appendChild(el)
    const id = window.setInterval(() => {
      const t = [...times.current].sort((a, b) => a - b)
      if (!t.length) return
      const sum = t.reduce((a, b) => a + b, 0)
      const q = (p: number) => t[Math.min(t.length - 1, Math.floor(t.length * p))]
      const i = gl.info
      const data = {
        fps: +(t.length / (sum / 1000)).toFixed(1),
        p50: +q(0.5).toFixed(1),
        p95: +q(0.95).toFixed(1),
        p99: +q(0.99).toFixed(1),
        calls: i.render.calls,
        triangles: i.render.triangles,
        points: i.render.points,
        lines: i.render.lines,
        geometries: i.memory.geometries,
        textures: i.memory.textures,
        programs: i.programs?.length ?? 0,
        dpr: +gl.getPixelRatio().toFixed(2),
        canvas: [gl.domElement.width, gl.domElement.height],
      }
      ;(window as unknown as { __perf?: unknown }).__perf = data
      el.textContent =
        `fps ${data.fps}  p50 ${data.p50}  p95 ${data.p95}  p99 ${data.p99} ms\n` +
        `calls ${data.calls}  tris ${data.triangles}  pts ${data.points}  lines ${data.lines}\n` +
        `geom ${data.geometries}  tex ${data.textures}  prog ${data.programs}  dpr ${data.dpr}  ${data.canvas.join('x')}`
    }, 500)
    return () => {
      window.clearInterval(id)
      el.remove()
    }
  }, [gl])

  return null
}
