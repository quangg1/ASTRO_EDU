'use client'



import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Canvas, useFrame, useThree } from '@react-three/fiber'

import * as THREE from 'three'

import type { SkyExploreTarget } from '@/features/explore/public'
import { isDeepSkyShowpiece, isDeepSkyTargetId, milkyWayVisibilityForBortle, skyTargetDisplayNames } from '@/features/explore/public'
import { ArrowUp, CloudOff, CloudSun, Crosshair, Minus, Orbit, Plus, Smartphone, Waypoints, X } from 'lucide-react'

import {

  equatorialToHorizontal,
  equatorialToSceneVector,
  horizontalToUnitVector,
  isAboveHorizon,
  type SkyObserver,

} from '@/features/explore/lib/skyObserver'

import { computeSunSkyState, type SunSkyState } from '@/features/explore/lib/skyAstronomy'

/**
 * "Tắt khí quyển" (như Stellarium): bầu trời vẽ như ban đêm để thấy sao/Ngân Hà cả khi Mặt Trời đã mọc.
 * Mặt đất và đĩa Mặt Trời vẫn dùng vị trí Mặt Trời thật.
 */
function effectiveSunSky(real: SunSkyState, atmosphereOff: boolean): SunSkyState {
  return atmosphereOff ? { ...real, altDeg: Math.min(real.altDeg, -18), dayFactor: 0 } : real
}
import { computeMoonIllumination, shouldShowMoonDisk } from '@/features/explore/lib/skyMoonPhase'
import {
  showScreenSunDisk,
  showScreenWeatherLayers,
  starFieldVisibility,
  useStarryWorldSky,
} from '@/features/explore/lib/skyTimeMode'
import type { SkyWeatherSnapshot } from '@/features/astronomy-calendar/types'

import type { SkyEphemerisBody } from '@/features/explore/lib/skyEphemeris'

import { useHipBrightCatalog } from '@/features/explore/hooks/useHipBrightCatalog'

import {

  useLandscapePanoramaTexture,
  useLandscapeOcclusion,

  useCatalogStarGeometry,

  useMilkyWayTexture,

  SKY_SCENE_RADIUS,

  SKY_FOV_DEFAULT_DEG,

  SKY_FOV_MAX_DEG,

  SKY_FOV_MIN_DEG,

} from './skyVisuals'

import { StereographicStarfield } from './StereographicStarfield'

import { StereographicBillboard } from './StereographicBillboard'

import { StereographicProvider } from './StereographicContext'

import { StereographicBackdrop } from './StereographicBackdrop'
import { SkyCloudLayer } from './SkyCloudLayer'
import { ScreenSunDisk } from './ScreenSunDisk'
import { WorldMoonDisk } from './WorldMoonDisk'

import { SkyAtmospherePlane } from './SkyAtmospherePlane'

import { MilkyWayPlane } from './MilkyWayPlane'
import { HorizonGlowPlane } from './HorizonGlowPlane'
import { SkySelectionRingOverlay } from './SkySelectionRingOverlay'

import { LandscapePlane } from './LandscapePlane'

import { StereographicLineSegments } from './StereographicLineSegments'
import { BelowHorizonGuides, NADIR_DIR } from './BelowHorizonGuides'

import { preloadHipBrightCatalog } from '@/features/explore/lib/hipBrightCatalogCache'
import {
  atmosphericExtinction,
  applyHorizonReddening,
  starPointCanvasSize,
} from '@/features/explore/lib/skyStarStyle'

import { SkyLabelsOverlay } from './SkyLabelsOverlay'
import { useSkyOcclusionStore } from './skyOcclusionStore'
import { deviceOrientationSupported, useDeviceSkyPointing } from './useDeviceSkyPointing'
import { SkyMeteorShower } from './SkyMeteorShower'
import { useSkyEventStore } from './skyEventStore'
import { layoutSkyLabels, type LabelCandidate } from './skyLabelLayout'

import { SKY_RENDER_ORDER } from './skyLayers'

import {
  clampViewAltRad,
  DEFAULT_SKY_VIEW,
  wrapViewAzRad,
  viewNadirLookAmount,
  type SkyViewState,
} from './skyViewState'
import { appendGreatCircleArcSegments } from './skyStereographic'
import { resolveSkyLandscapeForSite } from '@/features/explore/lib/skyLandscapePack'

import { pickNearestSkyObject, type SkyPickCandidate } from './skyPick'
import {
  resolveSkyTargetSceneDirection,
  skyViewStateFromSceneDirection,
} from './skyFocusView'



type Props = {
  targets: SkyExploreTarget[]
  /** Chòm/hành tinh chọn từ HUD (URL) — giữ khi click sao trên canvas. */
  pinnedTargetId: string
  /** Sao được click trên canvas (tùy chọn). */
  sceneHighlightId: string | null
  /** Chòm đang ghim — luôn vẽ đường nối khi có. */
  constellationTargetId: string | null
  onSkyScenePick: (id: string) => void
  observer: SkyObserver
  ephemerisBodies: SkyEphemerisBody[]
  skyWeather?: SkyWeatherSnapshot | null
}



const R = SKY_SCENE_RADIUS



/** Kích thước billboard (px) — cùng đường cong với point cloud. */
function magToGlowSize(mag: number, magLimit: number): number {
  const pt = starPointCanvasSize(Math.max(-2, Math.min(magLimit, mag)), magLimit)
  return Math.max(6, pt * 2.1)
}

const SOLAR_VISUAL_MAG: Record<string, number> = {
  'planet-sun': -26,
  'planet-moon': -11,
  'planet-mercury': 0.5,
  'planet-venus': -4.2,
  'planet-mars': 0.2,
  'planet-jupiter': -2.2,
  'planet-saturn': 0.5,
  'planet-uranus': 5.5,
  'planet-neptune': 7.8,
}



function catalogEntryTargetId(starId: string): string {

  if (starId.startsWith('hip-')) return `star-${starId}`

  if (starId.startsWith('star-')) return starId

  return starId

}



function FisheyeSky({
  targets,
  pinnedTargetId,
  sceneHighlightId,
  constellationTargetId,
  onSkyScenePick,
  observer,
  ephemerisBodies,
  skyWeather,
  hipCatalog,
  onViewChange,
  view,
  pickCandidates,
  fovDeg,
  starfield,
  labeled,
  onFovChange,
  allowPickBelow,
  atmosphereOff,
  landscapePack,
  landscapeTex,
  landscapeLoaded,
  showAllConstellations,
  activeConstellationOccluded,
}: Props & {
  showAllConstellations: boolean
  /** Chòm đang chọn bị vật cản che một phần → vẽ thêm lớp "xuyên vật cản" trên phong cảnh. */
  activeConstellationOccluded: boolean
  onFovChange: (fovDeg: number) => void
  allowPickBelow: boolean
  atmosphereOff: boolean
  landscapePack: ReturnType<typeof resolveSkyLandscapeForSite>
  landscapeTex: THREE.Texture | null
  landscapeLoaded: boolean


  hipCatalog: ReturnType<typeof useHipBrightCatalog>['stars']

  onViewChange: (v: SkyViewState) => void

  view: SkyViewState

  pickCandidates: SkyPickCandidate[]

  fovDeg: number

  starfield: THREE.BufferGeometry

  labeled: ReturnType<typeof useCatalogStarGeometry>['labeled']

}) {

  const dragRef = useRef({
    active: false,
    x: 0,
    y: 0,
    view,
    moved: false,
  })

  const viewRef = useRef(view)

  viewRef.current = view

  const realSun = useMemo(() => computeSunSkyState(observer), [observer])
  const sunSky = useMemo(() => effectiveSunSky(realSun, atmosphereOff), [realSun, atmosphereOff])
  const moonPhase = useMemo(() => computeMoonIllumination(observer.at), [observer.at.getTime()])
  const cloudCoverPct = skyWeather?.cloudCoverPct ?? 0
  const moonAltForGround = useMemo(() => {
    const m = ephemerisBodies.find((b) => b.id === 'planet-moon')
    return m ? equatorialToHorizontal(m.raDeg, m.decDeg, observer).altDeg : -90
  }, [ephemerisBodies, observer])
  const moonGroundLight =
    moonPhase.phaseFraction * Math.max(0, Math.min(1, (moonAltForGround + 2) / 20)) * (1 - cloudCoverPct / 160)
  const starrySky = useMemo(() => useStarryWorldSky(sunSky), [sunSky])
  const starVis = useMemo(() => {
    if (!starrySky) return 0
    return Math.max(starFieldVisibility(sunSky), 0.72)
  }, [sunSky, starrySky])
  const daytimeScreen = useMemo(() => showScreenWeatherLayers(sunSky), [sunSky])

  const milkyWay = useMilkyWayTexture()


  const { gl } = useThree()



  const activeConstellationId = constellationTargetId

  const focusTargetId = sceneHighlightId ?? pinnedTargetId

  const activeStar = useMemo(() => {

    const want = focusTargetId

    return labeled.find((s) => catalogEntryTargetId(s.id) === want || s.id === want) ?? null

  }, [labeled, focusTargetId])

  const constellationLines = useMemo(() => {
    const lines: Array<{ geom: THREE.BufferGeometry; constellationId: string }> = []
    if (!activeConstellationId) return lines
    for (const t of targets) {
      if (t.id !== activeConstellationId) continue
      if (!t.starNodes?.length || !t.edges?.length) continue
      const byId = new Map(t.starNodes.map((n) => [n.id, n]))
      const positions: number[] = []
      for (const [a, b] of t.edges) {
        const na = byId.get(a)
        const nb = byId.get(b)
        if (!na || !nb) continue
        const va = equatorialToSceneVector(na.raDeg, na.decDeg, observer)
        const vb = equatorialToSceneVector(nb.raDeg, nb.decDeg, observer)
        // Không cắt theo góc nhìn trên CPU (shader đã cắt) → không phải dựng lại mỗi lần kéo.
        appendGreatCircleArcSegments(va, vb, R, positions, 18, !!activeConstellationId)
      }
      if (positions.length >= 6) {
        const geom = new THREE.BufferGeometry()
        geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
        lines.push({ constellationId: t.id, geom })
      }
    }
    return lines
  }, [targets, observer, activeConstellationId])

  useEffect(() => () => constellationLines.forEach((l) => l.geom.dispose()), [constellationLines])

  /** "Hiện mọi chòm sao" (người dùng tự bật): đường nối mờ của mọi chòm, trừ chòm đang chọn. */
  const allConstellationGeom = useMemo(() => {
    if (!showAllConstellations) return null
    const positions: number[] = []
    for (const t of targets) {
      if (t.id === activeConstellationId || !t.starNodes?.length || !t.edges?.length) continue
      const byId = new Map(t.starNodes.map((n) => [n.id, n]))
      for (const [a, b] of t.edges) {
        const na = byId.get(a)
        const nb = byId.get(b)
        if (!na || !nb) continue
        const va = equatorialToSceneVector(na.raDeg, na.decDeg, observer)
        const vb = equatorialToSceneVector(nb.raDeg, nb.decDeg, observer)
        appendGreatCircleArcSegments(va, vb, R, positions, 12, true)
      }
    }
    if (positions.length < 6) return null
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    return geom
  }, [showAllConstellations, targets, observer, activeConstellationId])

  useEffect(() => () => allConstellationGeom?.dispose(), [allConstellationGeom])

  const solarBillboards = useMemo(() => {
    return ephemerisBodies.map((b) => {
      const hor = equatorialToHorizontal(b.raDeg, b.decDeg, observer)
      const ext = atmosphericExtinction(hor.altDeg)
      const p = equatorialToSceneVector(b.raDeg, b.decDeg, observer)
      const mag = SOLAR_VISUAL_MAG[b.id] ?? 0
      return {
        id: b.id,
        label: b.label,
        pos: [p[0] * R, p[1] * R, p[2] * R] as [number, number, number],
        dir: p,
        mag,
        altDeg: hor.altDeg,
        ext,
        aboveHorizon: hor.altDeg > 0,
      }
    })
  }, [ephemerisBodies, observer])



  // ── Điều khiển: "nắm bầu trời mà kéo" (bầu trời đi theo ngón tay), tốc độ theo FOV, quán tính,
  //    chụm 2 ngón để zoom, pointer capture (kéo ra ngoài khung vẫn giữ), chạm nhẹ để chọn.
  const fovRef = useRef(fovDeg)
  fovRef.current = fovDeg
  const pickRef = useRef({ pickCandidates, allowPickBelow, onSkyScenePick, onFovChange })
  pickRef.current = { pickCandidates, allowPickBelow, onSkyScenePick, onFovChange }
  const inertiaRef = useRef({ az: 0, alt: 0, active: false })

  useEffect(() => {
    const el = gl.domElement
    el.style.cursor = 'grab'
    const pointers = new Map<number, { x: number; y: number }>()
    let downAt = { x: 0, y: 0, t: 0 }
    let moved = false
    let pinch: { dist: number; fov: number } | null = null
    let lastMove = { t: 0 }

    const radPerPx = () => (4 * Math.tan((fovRef.current * Math.PI) / 180 / 4)) / Math.max(el.clientHeight, 1)
    const pinchDist = () => {
      const [a, b] = [...pointers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }

    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return
      try {
        el.setPointerCapture?.(ev.pointerId)
      } catch {
        // một số trình duyệt / con trỏ ảo không cho capture — vẫn kéo được trong khung
      }
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
      inertiaRef.current = { az: 0, alt: 0, active: false }
      if (pointers.size === 1) {
        downAt = { x: ev.clientX, y: ev.clientY, t: performance.now() }
        moved = false
        lastMove = { t: performance.now() }
        el.style.cursor = 'grabbing'
      } else if (pointers.size === 2) {
        pinch = { dist: pinchDist(), fov: fovRef.current }
        moved = true
      }
    }

    const onMove = (ev: PointerEvent) => {
      const prev = pointers.get(ev.pointerId)
      if (!prev) return
      const cur = { x: ev.clientX, y: ev.clientY }
      pointers.set(ev.pointerId, cur)

      if (pinch && pointers.size >= 2) {
        const d = pinchDist()
        if (d > 0) pickRef.current.onFovChange(pinch.fov * (pinch.dist / d))
        return
      }
      if (pointers.size !== 1) return
      if (!moved && Math.hypot(cur.x - downAt.x, cur.y - downAt.y) > 5) moved = true
      if (!moved) return

      const dx = cur.x - prev.x
      const dy = cur.y - prev.y
      const k = radPerPx()
      const v = viewRef.current
      // Nhìn càng cao, một đoạn kéo ngang quét càng nhiều phương vị.
      const dAz = (dx * k) / Math.max(0.25, Math.cos(v.viewAltRad))
      const dAlt = dy * k
      const next = {
        viewAzRad: wrapViewAzRad(v.viewAzRad - dAz),
        viewAltRad: clampViewAltRad(v.viewAltRad + dAlt),
      }
      viewRef.current = next
      onViewChange(next)

      const now = performance.now()
      const dt = Math.max(1, now - lastMove.t) / 1000
      lastMove = { t: now }
      const a = 0.35
      const inr = inertiaRef.current
      inertiaRef.current = { az: inr.az * (1 - a) + (-dAz / dt) * a, alt: inr.alt * (1 - a) + (dAlt / dt) * a, active: false }
    }

    const onUp = (ev: PointerEvent) => {
      if (!pointers.has(ev.pointerId)) return
      pointers.delete(ev.pointerId)
      try {
        el.releasePointerCapture?.(ev.pointerId)
      } catch {
        // bỏ qua
      }
      if (pointers.size < 2) pinch = null
      if (pointers.size > 0) return
      el.style.cursor = 'grab'

      if (!moved) {
        const { pickCandidates: cands, allowPickBelow: below, onSkyScenePick: pick } = pickRef.current
        const picked = pickNearestSkyObject(ev.clientX, ev.clientY, el.getBoundingClientRect(), viewRef.current, cands, fovRef.current, below)
        if (picked) pick(picked)
        return
      }
      // Thả tay khi còn đang lướt → quán tính; dừng hẳn trước khi thả → không trôi.
      const idle = performance.now() - lastMove.t
      const inr = inertiaRef.current
      inertiaRef.current = idle < 80 ? { ...inr, active: true } : { az: 0, alt: 0, active: false }
    }

    const onCancel = (ev: PointerEvent) => {
      pointers.delete(ev.pointerId)
      if (pointers.size < 2) pinch = null
      if (pointers.size === 0) el.style.cursor = 'grab'
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
    }
  }, [gl.domElement, onViewChange])

  useFrame((_, delta) => {
    const inr = inertiaRef.current
    if (!inr.active) return
    const dt = Math.min(delta, 0.05)
    const v = viewRef.current
    const next = {
      viewAzRad: wrapViewAzRad(v.viewAzRad + inr.az * dt),
      viewAltRad: clampViewAltRad(v.viewAltRad + inr.alt * dt),
    }
    const decay = Math.exp(-dt * 4.5)
    inertiaRef.current = { az: inr.az * decay, alt: inr.alt * decay, active: Math.hypot(inr.az, inr.alt) * decay > 0.01 }
    viewRef.current = next
    onViewChange(next)
  })



  return (

    <>

      <StereographicBackdrop />

      <SkyAtmospherePlane sun={sunSky} />
      <HorizonGlowPlane sun={sunSky} />

      {daytimeScreen && cloudCoverPct > 4 ? (
        <SkyCloudLayer
          cloudCoverPct={cloudCoverPct}
          isDay={sunSky.dayFactor > 0.35}
          view={view}
        />
      ) : null}
      {showScreenSunDisk(realSun) ? (
        <ScreenSunDisk
          sun={realSun}
          cloudCoverPct={cloudCoverPct}
          active={focusTargetId === 'planet-sun'}
        />
      ) : null}

      <MilkyWayPlane
        texture={milkyWay}
        fovDeg={fovDeg}
        observer={observer}
        nightVisibility={starVis * milkyWayVisibilityForBortle(observer.bortle ?? 3)}
      />

      {landscapeLoaded && landscapeTex ? (
        <LandscapePlane
          texture={landscapeTex}
          pack={landscapePack}
          view={view}
          sun={realSun}
          constellationActive={!!activeConstellationId}
          moonLight={moonGroundLight}
        />
      ) : null}

      <BelowHorizonGuides radius={R * 0.999} reveal={viewNadirLookAmount(view)} />

      <StereographicStarfield
        geometry={starfield}
        fovDeg={fovDeg}
        nightVisibility={starVis}
      />

      {allConstellationGeom ? (
        <StereographicLineSegments
          geometry={allConstellationGeom}
          color="#8fb3dc"
          opacity={0.34 * Math.max(starVis, 0.55)}
          renderOrder={SKY_RENDER_ORDER.constellationLines}
        />
      ) : null}

      {constellationLines.map(({ geom, constellationId }, idx) => (
        <StereographicLineSegments
          key={`const-${constellationId}-${idx}`}
          geometry={geom}
          color={starVis > 0.3 ? '#b8d4f0' : '#ffffff'}
          opacity={0.88 * Math.max(starVis, 0.6)}
          renderOrder={SKY_RENDER_ORDER.constellationLines}
        />
      ))}

      {/* Chòm đang chọn nằm sau nhà / cây: vẽ thêm một lớp mờ trên phong cảnh để vẫn thấy hình chòm. */}
      {activeConstellationOccluded
        ? constellationLines.map(({ geom, constellationId }, idx) => (
            <StereographicLineSegments
              key={`xray-${constellationId}-${idx}`}
              geometry={geom}
              color="#ffd79a"
              opacity={0.5}
              renderOrder={SKY_RENDER_ORDER.landscape + 2}
            />
          ))
        : null}

      {activeStar ? (() => {
        const altDeg = Math.asin(Math.min(1, Math.max(-1, activeStar.dir[1]))) * (180 / Math.PI)
        const ext = atmosphericExtinction(altDeg)
        const [cr, cg, cb] = applyHorizonReddening(1, 0.95, 0.85, ext.redness)
        const tint = `rgb(${Math.round(cr * 255)},${Math.round(cg * 255)},${Math.round(cb * 255)})`
        const glow = magToGlowSize(activeStar.mag, observer.magLimit)
        return (
          <group key={`sel-${activeStar.id}`}>
            <StereographicBillboard
              position={activeStar.pos}
              size={glow * 2}
              color={tint}
              opacity={0.45 * ext.opacity * starVis}
            />
            <StereographicBillboard
              position={activeStar.pos}
              size={glow * 1.2}
              color="#ffffff"
              opacity={0.98 * ext.opacity * starVis}
            />
          </group>
        )
      })() : null}



      {starrySky ? (() => {
        const moon = solarBillboards.find((b) => b.id === 'planet-moon')
        const sun = solarBillboards.find((b) => b.id === 'planet-sun')
        if (!moon?.aboveHorizon) return null
        return (
          <WorldMoonDisk
            position={moon.pos}
            sunDir={sun?.dir ?? [0, -1, 0]}
            moonAltDeg={moon.altDeg}
            sunAltDeg={sunSky.altDeg}
            moonPhase={moonPhase}
            active={focusTargetId === 'planet-moon'}
          />
        )
      })() : null}

      {solarBillboards.map(({ id, pos, mag, aboveHorizon, ext }) => {
        if (!aboveHorizon) return null
        if (id === 'planet-sun' || id === 'planet-moon') return null
        const isActive = id === focusTargetId
        const glow = magToGlowSize(mag, observer.magLimit) * (isActive ? 1.35 : 1)
        const base = id === 'planet-moon' ? [0.93, 0.92, 0.88] : [1, 0.98, 0.92]
        const [r, g, b] = applyHorizonReddening(base[0], base[1], base[2], ext.redness)
        const color = `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`
        const op = ext.opacity * starVis
        if (op < 0.02) return null
        return (
          <group key={id}>
            <StereographicBillboard
              position={pos}
              size={glow * 1.5}
              color={color}
              opacity={(isActive ? 0.65 : 0.35) * op}
            />
            <StereographicBillboard
              position={pos}
              size={glow}
              color={color}
              opacity={(isActive ? 0.98 : 0.82) * op}
            />
          </group>
        )
      })}



    </>

  )

}



function clampFovDeg(deg: number): number {
  return Math.max(SKY_FOV_MIN_DEG, Math.min(SKY_FOV_MAX_DEG, deg))
}

/** Tên riêng (Betelgeuse, Rigil Kentaurus) — không phải ký hiệu Flamsteed/Bayer như “54Chi1Ori”. */
function isProperStarName(name: string): boolean {
  return /^[A-Z][a-z]+(?: [A-Z][a-z]+)?$/.test(name.trim())
}

const CARDINALS: Array<{ id: string; text: string; azDeg: number }> = [
  { id: 'n', text: 'Bắc', azDeg: 0 },
  { id: 'e', text: 'Đông', azDeg: 90 },
  { id: 's', text: 'Nam', azDeg: 180 },
  { id: 'w', text: 'Tây', azDeg: 270 },
]

const SHOW_ALL_CONSTELLATIONS_KEY = 'cosmo-sky-show-all-constellations'
const SHOW_DEEP_SKY_KEY = 'cosmo-sky-show-deep-sky'

export function SkyPlanetariumScene(props: Props) {
  const [atmosphereOff, setAtmosphereOff] = useState(false)
  /** Mặc định chỉ chòm đang chọn; người dùng tự bật để xem mọi chòm (nhớ lựa chọn). */
  const [showAllConstellations, setShowAllConstellations] = useState(false)
  useEffect(() => {
    try {
      setShowAllConstellations(localStorage.getItem(SHOW_ALL_CONSTELLATIONS_KEY) === '1')
    } catch {
      /* bỏ qua */
    }
  }, [])
  const toggleShowAllConstellations = useCallback(() => {
    setShowAllConstellations((v) => {
      const next = !v
      try {
        localStorage.setItem(SHOW_ALL_CONSTELLATIONS_KEY, next ? '1' : '0')
      } catch {
        /* bỏ qua */
      }
      return next
    })
  }, [])
  /** Lớp "Thiên hà & tinh vân" (Messier) — người dùng bật/tắt, nhớ lựa chọn. */
  const [showDeepSky, setShowDeepSky] = useState(false)
  useEffect(() => {
    try {
      setShowDeepSky(localStorage.getItem(SHOW_DEEP_SKY_KEY) === '1')
    } catch {
      /* bỏ qua */
    }
  }, [])
  const toggleShowDeepSky = useCallback(() => {
    setShowDeepSky((v) => {
      const next = !v
      try {
        localStorage.setItem(SHOW_DEEP_SKY_KEY, next ? '1' : '0')
      } catch {
        /* bỏ qua */
      }
      return next
    })
  }, [])
  // Phong cảnh theo nơi ngắm (phố, núi, sa mạc, biển, tuyết) — tải ở đây để cả cảnh 3D lẫn nhãn/chạm dùng chung.
  const landscapePack = useMemo(() => resolveSkyLandscapeForSite(props.observer.siteId), [props.observer.siteId])
  const { texture: landscapeTex, loaded: landscapeLoaded } = useLandscapePanoramaTexture(landscapePack.path)
  /** Hướng nhìn bị nhà/cây/núi che → ẩn nhãn, không cho chọn. */
  const isOccludedByLandscape = useLandscapeOcclusion(landscapeLoaded ? landscapeTex : null, landscapePack.angleRotateZDeg)
  const realSunOuter = useMemo(() => computeSunSkyState(props.observer), [props.observer])
  const sunSky = useMemo(() => effectiveSunSky(realSunOuter, atmosphereOff), [realSunOuter, atmosphereOff])
  const isDaylight = realSunOuter.dayFactor > 0.5
  const starrySkyOuter = useMemo(() => useStarryWorldSky(sunSky), [sunSky])
  const starVis = useMemo(() => {
    if (!starrySkyOuter) return 0
    return Math.max(starFieldVisibility(sunSky), 0.72)
  }, [sunSky, starrySkyOuter])

  const [view, setView] = useState<SkyViewState>(DEFAULT_SKY_VIEW)

  const [fovDeg, setFovDeg] = useState(SKY_FOV_DEFAULT_DEG)

  // "Giơ điện thoại lên trời" — chỉ hiện nút trên máy cảm ứng có cảm biến hướng (kiểm tra sau khi mount).
  const [canPoint, setCanPoint] = useState(false)
  useEffect(() => setCanPoint(deviceOrientationSupported()), [])
  const pointing = useDeviceSkyPointing(setView)
  const skyEvent = useSkyEventStore((s) => s.event)

  const discRef = useRef<HTMLDivElement>(null)
  const [aspect, setAspect] = useState(1)

  const { stars: hipCatalog } = useHipBrightCatalog()

  const { geometry: starfield, labeled: catalogLabeled } = useCatalogStarGeometry(
    props.observer,
    R * 0.998,
    hipCatalog,
  )

  useEffect(() => {
    preloadHipBrightCatalog()
  }, [])

  // Geometry ~9k sao dựng lại khi đổi thời điểm / nơi ngắm — giải phóng bản cũ (trước đây rò GPU mỗi lần).
  useEffect(() => () => starfield.dispose(), [starfield])

  useEffect(() => {
    const el = discRef.current
    if (!el) return
    const sync = () => {
      const h = el.clientHeight || 1
      setAspect(el.clientWidth / h)
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])



  const pickCandidates = useMemo((): SkyPickCandidate[] => {
    const out: SkyPickCandidate[] = []
    const seen = new Set<string>()
    const push = (c: SkyPickCandidate) => {
      if (seen.has(c.id)) return
      seen.add(c.id)
      out.push(c)
    }

    const sunBody = props.ephemerisBodies.find((b) => b.id === 'planet-sun')
    const moonBody = props.ephemerisBodies.find((b) => b.id === 'planet-moon')
    const sunAlt = sunBody ? equatorialToHorizontal(sunBody.raDeg, sunBody.decDeg, props.observer).altDeg : -90
    const moonAlt = moonBody ? equatorialToHorizontal(moonBody.raDeg, moonBody.decDeg, props.observer).altDeg : -90

    // Mặt Trời: chọn qua cùng bộ xử lý chạm (phân biệt kéo / nhấp). Trước đây đĩa Mặt Trời là một mặt
    // phẳng phủ cả màn hình gắn onClick → ban ngày nhấp/kéo ở đâu cũng chọn Mặt Trời, chòm sao mất focus.
    if (sunBody && sunAlt > 0.5) {
      push({ id: 'planet-sun', dir: equatorialToSceneVector(sunBody.raDeg, sunBody.decDeg, props.observer), hitRadiusPx: 36, mag: -26 })
    }

    // Hành tinh / Mặt Trăng — vùng chạm rộng hơn.
    for (const b of props.ephemerisBodies) {
      if (b.id === 'planet-sun') continue
      const dir = equatorialToSceneVector(b.raDeg, b.decDeg, props.observer)
      if (b.id === 'planet-moon') {
        if (shouldShowMoonDisk(sunAlt, moonAlt)) push({ id: b.id, dir, hitRadiusPx: 30, mag: -11 })
        continue
      }
      const mag = SOLAR_VISUAL_MAG[b.id] ?? 0
      if (mag > 6) continue
      push({ id: b.id, dir, hitRadiusPx: 24, mag })
    }

    // Sao của chòm đang ghim (kể cả sao mờ có nhãn trong chòm).
    const pinned = props.constellationTargetId ? props.targets.find((t) => t.id === props.constellationTargetId) : null
    for (const node of pinned?.starNodes ?? []) {
      push({
        id: catalogEntryTargetId(node.id),
        dir: equatorialToSceneVector(node.raDeg, node.decDeg, props.observer),
        hitRadiusPx: 20,
        mag: node.mag,
      })
    }

    // Mọi sao có tên (đúng những sao có thể hiện nhãn) + sao rất sáng.
    for (const s of catalogLabeled) {
      if (!s.name && s.mag > 1.8) continue
      push({ id: catalogEntryTargetId(s.id), dir: s.dir, hitRadiusPx: s.mag < 1.5 ? 22 : 18, mag: s.mag })
    }

    // Tâm chòm sao — vùng chạm rộng, ưu tiên thấp (sao/hành tinh gần hơn sẽ thắng).
    for (const t of props.targets) {
      if (t.kind === 'body') continue
      if (t.kind === 'deepsky') {
        // Vật thể sâu chỉ chạm được khi lớp đang bật (hoặc chính nó đang được chọn).
        if (!showDeepSky && t.id !== props.pinnedTargetId) continue
        push({ id: t.id, dir: equatorialToSceneVector(t.raDeg, t.decDeg, props.observer), hitRadiusPx: 18, mag: 5 })
        continue
      }
      push({ id: t.id, dir: equatorialToSceneVector(t.raDeg, t.decDeg, props.observer), hitRadiusPx: 40, mag: 6 })
    }

    return out
  }, [props.targets, props.observer, props.ephemerisBodies, catalogLabeled, sunSky, props.constellationTargetId, showDeepSky, props.pinnedTargetId])



  const focusTargetId = props.sceneHighlightId ?? props.pinnedTargetId
  const [recenterNonce, setRecenterNonce] = useState(0)

  // Chỉ căn lại khi đổi mục tiêu / đổi nơi quan sát / bấm "Quay về" — KHÔNG theo đồng hồ (trước đây cứ 30 s
  // là kéo góc nhìn về mục tiêu, người dùng đang lướt xem cảnh thì bị giật về).
  const observerFocusKey = `${props.observer.latDeg}|${props.observer.lonDeg}`
  // Chạm trực tiếp vào vật thể trên trời: nó đã nằm trong khung nhìn → chọn mà không xoay góc nhìn.
  const inPlacePickRef = useRef<string | null>(null)
  const onSkySceneProp = props.onSkyScenePick
  const pickInPlace = useCallback(
    (id: string) => {
      inPlacePickRef.current = id
      onSkySceneProp(id)
    },
    [onSkySceneProp],
  )
  const focusSnapKeyRef = useRef<string | null>(null)
  // Đồng hồ nhảy cóc (bấm sự kiện, đổi Sáng/Chiều/Tối) → căn lại mục tiêu theo giờ mới.
  // Đồng hồ chạy đều từng giây thì không (tránh giật góc nhìn khi đang lướt).
  const lastAtRef = useRef(props.observer.at.getTime())
  const [timeJumpNonce, setTimeJumpNonce] = useState(0)
  useEffect(() => {
    const t = props.observer.at.getTime()
    if (Math.abs(t - lastAtRef.current) > 5 * 60_000) setTimeJumpNonce((n) => n + 1)
    lastAtRef.current = t
  }, [props.observer.at])

  useEffect(() => {
    if (!focusTargetId) {
      focusSnapKeyRef.current = null
      return
    }
    const snapKey = `${focusTargetId}|${observerFocusKey}|${recenterNonce}|${timeJumpNonce}`
    if (focusSnapKeyRef.current === snapKey) return
    if (inPlacePickRef.current === focusTargetId) {
      inPlacePickRef.current = null
      focusSnapKeyRef.current = snapKey
      return
    }

    const dir = resolveSkyTargetSceneDirection(focusTargetId, {
      targets: props.targets,
      ephemerisBodies: props.ephemerisBodies,
      catalogLabeled,
      observer: props.observer,
    })
    if (!dir) return

    focusSnapKeyRef.current = snapKey
    setView(skyViewStateFromSceneDirection(dir))
  }, [focusTargetId, observerFocusKey, recenterNonce, timeJumpNonce, props.targets, props.ephemerisBodies, catalogLabeled, props.observer])

  const labelCandidates = useMemo((): LabelCandidate[] => {
    const active = focusTargetId
    const out: LabelCandidate[] = []
    const constellationId = props.constellationTargetId
    const constellationStarIds = new Set<string>()

    if (constellationId) {
      const t = props.targets.find((x) => x.id === constellationId)
      const nameById = new Map<string, string>()
      for (const s of catalogLabeled) {
        if (s.name) nameById.set(s.id, s.name)
      }
      for (const s of hipCatalog ?? []) {
        if (s.name && !nameById.has(s.id)) nameById.set(s.id, s.name)
      }

      for (const node of t?.starNodes ?? []) {
        constellationStarIds.add(node.id)
        const name = nameById.get(node.id)
        if (!name) continue
        const mappedId = catalogEntryTargetId(node.id)
        const isStarPicked =
          active === node.id ||
          active === mappedId ||
          props.sceneHighlightId === node.id ||
          props.sceneHighlightId === mappedId
        const dir = equatorialToSceneVector(node.raDeg, node.decDeg, props.observer)
        const altDeg = Math.asin(Math.min(1, Math.max(-1, dir[1]))) * (180 / Math.PI)
        // Chỉ ép hiện tên riêng của sao sáng — ký hiệu kiểu “54Chi1Ori” chỉ hiện khi còn chỗ / khi zoom.
        const proper = isProperStarName(name)
        out.push({
          id: `lbl-${node.id}`,
          pickId: mappedId,
          text: name,
          dir,
          emphasis: 'star',
          mag: node.mag,
          altDeg,
          priority: (proper ? 160 : 90) + Math.max(0, 4 - node.mag) * 10 + (isStarPicked ? 200 : 0),
          selected: isStarPicked,
          pinned: true,
          forceShow: isStarPicked || (proper && node.mag <= 3.5),
        })
      }
    }

    for (const s of catalogLabeled) {
      if (constellationStarIds.has(s.id)) continue
      if (!s.name) continue
      // Chỉ tên riêng (Sirius, Rigel…); ký hiệu kiểu "35Lam Tau" làm rối khung nhìn rộng.
      if (!isProperStarName(s.name) && catalogEntryTargetId(s.id) !== active && s.id !== active) continue
      const id = catalogEntryTargetId(s.id)
      const isActive = id === active || s.id === active
      const altDeg = Math.asin(Math.min(1, Math.max(-1, s.dir[1]))) * (180 / Math.PI)
      out.push({
        id: `lbl-${s.id}`,
        pickId: id,
        text: s.name,
        dir: s.dir,
        emphasis: 'star',
        mag: s.mag,
        altDeg,
        priority: 40 + Math.max(0, 4 - s.mag) * 12 + (isActive ? 200 : 0),
        selected: isActive,
      })
    }

    const sunEph = props.ephemerisBodies.find((b) => b.id === 'planet-sun')
    const moonEph = props.ephemerisBodies.find((b) => b.id === 'planet-moon')
    const sunAltLbl = sunEph
      ? equatorialToHorizontal(sunEph.raDeg, sunEph.decDeg, props.observer).altDeg
      : -90
    const moonAltLbl = moonEph
      ? equatorialToHorizontal(moonEph.raDeg, moonEph.decDeg, props.observer).altDeg
      : -90

    for (const b of props.ephemerisBodies) {
      if (b.id === 'planet-sun') continue
      if (b.id === 'planet-moon') {
        if (!useStarryWorldSky(sunSky) || !shouldShowMoonDisk(sunAltLbl, moonAltLbl)) continue
      }
      const mag = SOLAR_VISUAL_MAG[b.id] ?? 0
      const hor = equatorialToHorizontal(b.raDeg, b.decDeg, props.observer)
      if (hor.altDeg <= 0) continue
      const dir = equatorialToSceneVector(b.raDeg, b.decDeg, props.observer)
      const isActive = b.id === active
      const label =
        b.id === 'planet-sun' ? 'Mặt Trời' : b.id === 'planet-moon' ? 'Mặt Trăng' : b.label
      out.push({
        id: `lbl-${b.id}`,
        pickId: b.id,
        text: label,
        dir,
        emphasis: 'body',
        mag,
        altDeg: hor.altDeg,
        priority: 70 + Math.max(0, 3 - mag) * 15 + (isActive ? 200 : 0),
        selected: isActive,
      })
    }

    if (constellationId) {
      const t = props.targets.find((x) => x.id === constellationId)
      if (t) {
        const hor = equatorialToHorizontal(t.raDeg, t.decDeg, props.observer)
        out.push({
          id: `lbl-${constellationId}`,
          pickId: constellationId,
          text: skyTargetDisplayNames(t).primary,
          dir: equatorialToSceneVector(t.raDeg, t.decDeg, props.observer),
          emphasis: 'constellation',
          altDeg: hor.altDeg,
          priority: 250,
          selected: !props.sceneHighlightId,
          pinned: true,
        })
      }
    }

    // Tên mọi chòm sao — chỉ khi người dùng bật "Hiện mọi chòm sao" (không tự bung khi nhìn xuống).
    for (const t of showAllConstellations ? props.targets : []) {
      if (t.id === constellationId || !t.starNodes?.length) continue
      const hor = equatorialToHorizontal(t.raDeg, t.decDeg, props.observer)
      out.push({
        id: `lbl-const-${t.id}`,
        pickId: t.id,
        text: skyTargetDisplayNames(t).primary,
        dir: equatorialToSceneVector(t.raDeg, t.decDeg, props.observer),
        emphasis: 'constellation',
        altDeg: hor.altDeg,
        priority: 110,
        selected: false,
      })
    }
    // Thiên hà, tinh vân, cụm sao (Messier): vật đang chọn luôn hiện; khi bật lớp thì hiện vật "đáng xem",
    // phóng to (FOV < 40°) thì hiện tất cả.
    for (const t of props.targets) {
      if (t.kind !== 'deepsky') continue
      const isActive = t.id === active
      if (!isActive && !(showDeepSky && (fovDeg < 40 || isDeepSkyShowpiece(t)))) continue
      const hor = equatorialToHorizontal(t.raDeg, t.decDeg, props.observer)
      out.push({
        id: `lbl-${t.id}`,
        pickId: t.id,
        text: t.nameVi,
        dir: equatorialToSceneVector(t.raDeg, t.decDeg, props.observer),
        emphasis: 'deepsky',
        altDeg: hor.altDeg,
        priority: isActive ? 260 : 60 + Math.max(0, 8 - (t.mag ?? 8)) * 6,
        selected: isActive,
        pinned: isActive,
        forceShow: isActive,
      })
    }

    out.push({
      id: 'lbl-nadir',
      text: 'Thiên để',
      dir: NADIR_DIR,
      emphasis: 'cardinal',
      altDeg: -90,
      priority: 290,
      selected: false,
      forceShow: true,
    })

    for (const c of CARDINALS) {
      out.push({
        id: `lbl-cardinal-${c.id}`,
        faceAzDeg: c.azDeg,
        text: c.text,
        dir: horizontalToUnitVector(0, (c.azDeg * Math.PI) / 180),
        emphasis: 'cardinal',
        altDeg: 0,
        priority: 300,
        selected: false,
        forceShow: true,
      })
    }

    return out
  }, [
    catalogLabeled,
    hipCatalog,
    props.ephemerisBodies,
    props.observer,
    focusTargetId,
    props.constellationTargetId,
    props.sceneHighlightId,
    props.targets,
    sunSky,
    showAllConstellations,
    showDeepSky,
    fovDeg,
  ])

  /**
   * Chỉ lộ sao/chòm dưới chân trời khi người dùng ghim chòm (landscape đã mờ).
   * Không ghim → không dán nhãn lên ảnh đất.
   */
  const groundReveal = viewNadirLookAmount(view)
  const allowBelowHorizon = !!props.constellationTargetId || groundReveal > 0.3

  // Chòm đang chọn bị che bao nhiêu (trên các sao đang ở trên chân trời) — vẽ xuyên vật cản + báo cho thẻ.
  const activeOccludedFraction = useMemo(() => {
    const id = props.constellationTargetId
    if (!id || !isOccludedByLandscape) return 0
    const t = props.targets.find((x) => x.id === id)
    const dirs = (t?.starNodes ?? [])
      .map((n) => equatorialToSceneVector(n.raDeg, n.decDeg, props.observer))
      .filter((d) => d[1] > 0)
    if (!dirs.length) return 0
    const hidden = dirs.filter((d) => isOccludedByLandscape(d)).length
    return Math.round((hidden / dirs.length) * 10) / 10
  }, [props.constellationTargetId, props.targets, props.observer, isOccludedByLandscape])
  const setOcclusion = useSkyOcclusionStore((s) => s.setOcclusion)
  useEffect(() => {
    setOcclusion(props.constellationTargetId, activeOccludedFraction)
  }, [props.constellationTargetId, activeOccludedFraction, setOcclusion])

  // Không chọn được sao / hành tinh nằm sau nhà, cây, núi (chạm vào đó là chạm vào vật cản).
  const pickableCandidates = useMemo(
    () => (isOccludedByLandscape ? pickCandidates.filter((c) => !isOccludedByLandscape(c.dir)) : pickCandidates),
    [pickCandidates, isOccludedByLandscape],
  )

  const screenLabels = useMemo(() => {
    // Mặt đất còn đục: dưới chân trời chỉ hiện nhãn của chòm đang ghim (không dán chữ lên ảnh đất).
    const seeThrough = groundReveal > 0.3
    // Nhìn xuyên đất: chỉ nhãn của chòm đang chọn (và mọi chòm nếu người dùng bật) — không bung tên sao lẻ.
    const visible = seeThrough
      ? labelCandidates.filter(
          (c) =>
            c.altDeg == null ||
            c.altDeg >= 0 ||
            c.pinned ||
            c.forceShow ||
            c.selected ||
            c.emphasis === 'cardinal' ||
            (showAllConstellations && c.emphasis === 'constellation'),
        )
      : labelCandidates.filter((c) => c.altDeg == null || c.altDeg >= 0 || c.pinned || c.forceShow && c.altDeg > -1)
    // Nhãn của vật nằm sau nhà / cây / núi thì ẩn (trừ hướng Đông Tây Nam Bắc và đối tượng đang chọn).
    const unblocked = isOccludedByLandscape
      ? visible.filter((c) => c.emphasis === 'cardinal' || c.selected || c.pinned || c.forceShow || !isOccludedByLandscape(c.dir))
      : visible
    return layoutSkyLabels(unblocked, view, fovDeg, aspect, allowBelowHorizon)
  }, [labelCandidates, view, fovDeg, aspect, allowBelowHorizon, groundReveal, isOccludedByLandscape, showAllConstellations])

  const selectionRing = useMemo((): {
    dir: [number, number, number]
    sizePct: number
  } | null => {
    const id =
      props.sceneHighlightId ?? (isDeepSkyTargetId(props.pinnedTargetId) ? props.pinnedTargetId : null)
    if (!id || id.startsWith('constellation-')) return null

    if (isDeepSkyTargetId(id)) {
      const t = props.targets.find((x) => x.id === id)
      if (!t) return null
      const hor = equatorialToHorizontal(t.raDeg, t.decDeg, props.observer)
      if (hor.altDeg <= 0 && viewNadirLookAmount(view) < 0.55) return null
      return { dir: equatorialToSceneVector(t.raDeg, t.decDeg, props.observer), sizePct: 5 }
    }

    const star = catalogLabeled.find(
      (s) => catalogEntryTargetId(s.id) === id || s.id === id,
    )
    const groundReveal = viewNadirLookAmount(view)

    if (star) {
      const altDeg = Math.asin(Math.min(1, Math.max(-1, star.dir[1]))) * (180 / Math.PI)
      if (altDeg < 0 && groundReveal < 0.55) return null
      return {
        dir: star.dir,
        sizePct: Math.max(3.5, 7 - star.mag * 1.2),
      }
    }

    const body = props.ephemerisBodies.find((b) => b.id === id)
    if (body) {
      const hor = equatorialToHorizontal(body.raDeg, body.decDeg, props.observer)
      if (hor.altDeg <= 0 && groundReveal < 0.55) return null
      return {
        dir: equatorialToSceneVector(body.raDeg, body.decDeg, props.observer),
        sizePct: 6.5,
      }
    }
    return null
  }, [catalogLabeled, props.sceneHighlightId, props.pinnedTargetId, props.targets, props.ephemerisBodies, props.observer, view])



  // Bàn phím: ←→↑↓ xoay (bước theo FOV), +/− phóng to/thu nhỏ. Bỏ qua khi đang gõ chữ.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return
      const step = ((fovDeg / 72) * 4 * Math.PI) / 180
      let handled = true
      if (ev.key === 'ArrowLeft') setView((v) => ({ ...v, viewAzRad: wrapViewAzRad(v.viewAzRad - step) }))
      else if (ev.key === 'ArrowRight') setView((v) => ({ ...v, viewAzRad: wrapViewAzRad(v.viewAzRad + step) }))
      else if (ev.key === 'ArrowUp') setView((v) => ({ ...v, viewAltRad: clampViewAltRad(v.viewAltRad + step) }))
      else if (ev.key === 'ArrowDown') setView((v) => ({ ...v, viewAltRad: clampViewAltRad(v.viewAltRad - step) }))
      else if (ev.key === '+' || ev.key === '=') setFovDeg((d) => clampFovDeg(d * 0.85))
      else if (ev.key === '-' || ev.key === '_') setFovDeg((d) => clampFovDeg(d / 0.85))
      else handled = false
      if (handled) ev.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fovDeg])

  useEffect(() => {
    const el = discRef.current
    if (!el) return
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault()
      setFovDeg((d) => {
        const step = Math.max(1.5, d * 0.055) * (ev.deltaY > 0 ? 1 : -1)
        return clampFovDeg(d + step)
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  return (

    <div ref={discRef} className="absolute inset-0 bg-[#010308]">

        <Canvas

          className="h-full w-full touch-none"

          dpr={[1, 1.5]}

          orthographic

          camera={{ position: [0, 0, 1], near: 0.5, far: 2, zoom: 1 }}

          gl={{
            antialias: true,
            alpha: false,
            depth: true,
            powerPreference: 'high-performance',
          }}

          onCreated={({ gl }) => {
            gl.setClearColor(0x010308, 1)
            gl.toneMapping = THREE.NoToneMapping
          }}

        >

          <StereographicProvider view={view} fovDeg={fovDeg}>
            <FisheyeSky
              {...props}
              landscapePack={landscapePack}
              landscapeTex={landscapeTex}
              landscapeLoaded={landscapeLoaded}
              showAllConstellations={showAllConstellations}
              activeConstellationOccluded={activeOccludedFraction > 0}
              hipCatalog={hipCatalog}
              onViewChange={setView}
              view={view}
              pickCandidates={pickableCandidates}
              fovDeg={fovDeg}
              starfield={starfield}
              labeled={catalogLabeled}
              onFovChange={(d) => setFovDeg(clampFovDeg(d))}
              allowPickBelow={groundReveal > 0.3}
              atmosphereOff={atmosphereOff}
              onSkyScenePick={pickInPlace}
            />
          </StereographicProvider>

        </Canvas>

        {skyEvent?.radiantRaDeg != null && skyEvent.radiantDecDeg != null ? (
          <SkyMeteorShower
            radiantRaDeg={skyEvent.radiantRaDeg}
            radiantDecDeg={skyEvent.radiantDecDeg}
            observer={props.observer}
            view={view}
            fovDeg={fovDeg}
            aspect={aspect}
            nightVisibility={starVis}
            isOccluded={isOccludedByLandscape ?? undefined}
          />
        ) : null}

        <SkyLabelsOverlay
          labels={screenLabels}
          onPick={pickInPlace}
          onFaceAzimuth={(azDeg) => setView((v) => ({ viewAzRad: wrapViewAzRad((azDeg * Math.PI) / 180), viewAltRad: Math.max(v.viewAltRad, 0.35) }))}
          view={view}
          fovDeg={fovDeg}
          aspect={aspect}
          allowBelowHorizon={allowBelowHorizon}
          nightVisibility={starVis}
        />

        <SkySelectionRingOverlay
          dir={selectionRing?.dir ?? null}
          sizePct={selectionRing?.sizePct}
          view={view}
          fovDeg={fovDeg}
          aspect={aspect}
        />

        {groundReveal > 0.55 ? (
          // Đang nhìn xuyên mặt đất: nói rõ mình đang thấy gì và cho một đường quay lại nhanh.
          <div className="pointer-events-none absolute inset-x-0 top-[7.2rem] z-30 flex justify-center px-3 sm:top-[5.4rem]">
            <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/10 bg-slate-950/75 py-1.5 pl-4 pr-1.5 text-xs text-slate-200 shadow-lg backdrop-blur-md">
              <span>Đang nhìn xuyên mặt đất — sao ở đây chưa mọc</span>
              <button
                type="button"
                onClick={() => setView((v) => ({ ...v, viewAltRad: 0.35 }))}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-medium text-white transition hover:bg-white/20"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Nhìn lên trời
              </button>
            </div>
          </div>
        ) : null}

        {pointing.status !== 'off' ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-[11.5rem] z-30 flex justify-center px-3 sm:bottom-28">
            <div
              role="status"
              className={`pointer-events-auto flex items-center gap-2 rounded-full border py-1.5 pl-3.5 pr-1.5 text-xs shadow-lg backdrop-blur-md ${
                pointing.status === 'on'
                  ? 'border-emerald-300/30 bg-emerald-950/80 text-emerald-50'
                  : 'border-amber-300/30 bg-slate-950/85 text-amber-50'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>
                {pointing.status === 'on'
                  ? 'Giơ máy lên trời — bầu trời xoay theo hướng camera'
                  : pointing.status === 'denied'
                    ? 'Chưa được phép đọc cảm biến hướng. Bật trong cài đặt trình duyệt rồi thử lại.'
                    : pointing.status === 'no-compass'
                      ? 'Máy này không có la bàn nên không biết hướng Bắc — kéo màn hình để xoay.'
                      : 'Trình duyệt này không hỗ trợ cảm biến hướng.'}
              </span>
              <button
                type="button"
                onClick={pointing.stop}
                className="rounded-full p-1 transition hover:bg-white/10"
                aria-label="Tắt"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : null}

        <div className="absolute right-2 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1 rounded-2xl border border-white/10 bg-black/55 p-1 backdrop-blur-md sm:right-3">
          <button
            type="button"
            onClick={() => setFovDeg((d) => clampFovDeg(d * 0.8))}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 transition hover:bg-white/10"
            aria-label="Phóng to"
            title="Phóng to"
          >
            <Plus className="h-4 w-4" />
          </button>
          <span className="font-mono text-[9px] tabular-nums text-white/55" title="Trường nhìn (FOV)">
            {Math.round(fovDeg)}°
          </span>
          <button
            type="button"
            onClick={() => setFovDeg((d) => clampFovDeg(d * 1.25))}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 transition hover:bg-white/10"
            aria-label="Thu nhỏ"
            title="Thu nhỏ"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="my-0.5 h-px w-6 bg-white/10" aria-hidden />
          <button
            type="button"
            onClick={() => {
              setFovDeg(SKY_FOV_DEFAULT_DEG)
              setRecenterNonce((n) => n + 1)
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-sky-200 transition hover:bg-white/10"
            aria-label="Quay về mục tiêu đang xem"
            title="Quay về mục tiêu đang xem"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <span className="my-0.5 h-px w-6 bg-white/10" aria-hidden />
          <button
            type="button"
            onClick={toggleShowAllConstellations}
            aria-pressed={showAllConstellations}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white/10 ${showAllConstellations ? 'bg-sky-400/20 text-sky-200' : 'text-slate-200'}`}
            aria-label={showAllConstellations ? 'Ẩn các chòm sao khác' : 'Hiện mọi chòm sao'}
            title={showAllConstellations ? 'Ẩn các chòm sao khác' : 'Hiện mọi chòm sao'}
          >
            <Waypoints className="h-4 w-4" />
          </button>
          {canPoint ? (
            <button
              type="button"
              onClick={() => void pointing.toggle()}
              aria-pressed={pointing.status === 'on'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white/10 ${pointing.status === 'on' ? 'bg-emerald-400/20 text-emerald-200' : 'text-slate-200'}`}
              aria-label={pointing.status === 'on' ? 'Tắt chế độ giơ điện thoại' : 'Giơ điện thoại lên trời'}
              title={pointing.status === 'on' ? 'Tắt chế độ giơ điện thoại' : 'Giơ điện thoại lên trời'}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={toggleShowDeepSky}
            aria-pressed={showDeepSky}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white/10 ${showDeepSky ? 'bg-violet-400/20 text-violet-200' : 'text-slate-200'}`}
            aria-label={showDeepSky ? 'Ẩn thiên hà & tinh vân' : 'Hiện thiên hà & tinh vân (Messier)'}
            title={showDeepSky ? 'Ẩn thiên hà & tinh vân' : 'Hiện thiên hà & tinh vân (Messier)'}
          >
            <Orbit className="h-4 w-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setAtmosphereOff((v) => !v)}
              aria-pressed={atmosphereOff}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white/10 ${atmosphereOff ? 'bg-sky-400/20 text-sky-200' : 'text-slate-200'}`}
              aria-label={atmosphereOff ? 'Bật lại khí quyển' : 'Tắt khí quyển — xem sao cả ban ngày'}
              title={atmosphereOff ? 'Bật lại khí quyển' : 'Tắt khí quyển — xem sao cả ban ngày'}
            >
              {atmosphereOff ? <CloudOff className="h-4 w-4" /> : <CloudSun className="h-4 w-4" />}
            </button>
            {isDaylight && !atmosphereOff ? (
              <button
                type="button"
                onClick={() => setAtmosphereOff(true)}
                className="absolute right-11 top-1/2 w-max max-w-[13rem] -translate-y-1/2 rounded-xl border border-sky-300/30 bg-slate-950/85 px-3 py-2 text-left text-[11px] leading-snug text-sky-100 shadow-lg backdrop-blur-md transition hover:border-sky-300/60"
              >
                Ban ngày, ánh nắng che hết sao.
                <span className="block font-semibold text-sky-300">Bấm để tắt khí quyển và xem sao →</span>
              </button>
            ) : null}
          </div>
        </div>

    </div>

  )

}


