'use client'

import { useRef, useMemo, useState, useEffect, useCallback } from 'react'
import { ShowcasePanelViewOffset } from './ShowcasePanelViewOffset'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { StandaloneSceneCanvas } from '../scene-host/SceneCanvas'
import { SHOWCASE_SCENE_PRESET } from '../scenePresets'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { planetsData } from '@/features/content3d/showcase/lib/solarSystemData'
import {
  NASA_SHOWCASE_ITEMS,
  resolveShowcaseOrbitParentPlanetName,
  SHOWCASE_ORBIT_ENTITIES,
  type ShowcaseOrbitEntity,
} from '@/features/content3d/showcase/lib/showcaseEntities'
import { OrbitPath } from '@/components/3d/OrbitPath'
import { AssetBoundary } from '@/components/3d/AssetBoundary'
import { Planet, Sun } from '@/components/3d/planetBodies'
import { ExploreEntityFx } from '@/components/3d/ExploreEntityFx'
import { ShowcasePerfHud, isPerfHudEnabled } from '@/components/3d/showcase/ShowcasePerfHud'
import { ShowcaseLighting } from '@/components/3d/showcase/ShowcaseLighting'
import { ShowcaseEntityLayer } from '@/components/3d/showcase/ShowcaseEntityLayer'
import {
  ShowcaseAnchorFlyTo,
  SurfaceAnchorMarkers,
  type SurfaceMarker,
} from '@/components/3d/showcase/SurfaceAnchors'
import { SmallBodyLayer } from '@/components/3d/showcase/SmallBodyLayer'
import {
  ShowcaseCameraManager,
  type ShowcaseCameraSpherical,
} from '@/components/3d/showcase/ShowcaseCameraManager'
import { ShowcaseOverviewCamera } from '@/components/3d/showcase/ShowcaseOverviewCamera'
import {
  resolveHeliocentricAuToSceneScale,
  resolvePlanetHeliocentricDistance,
} from '@/features/content3d/showcase/lib/showcaseOrbitLayout'
import {
  makeStressEntities,
  useShowcaseStore,
  type ShowcaseEntityContentDTO,
} from '@/features/content3d/showcase/public'
import { useShowcaseCatalogGen } from '@/features/content3d/showcase/public'
import { buildPlanetShowcaseEntity } from '@/features/content3d/showcase/lib/mergeShowcaseCatalog'
import { getSimTimeMs, simClockNeedsContinuousRender, useSimClockStore } from '@/features/content3d/showcase/lib/simClock'
import { isEphemerisPlanet, samplePlanetOrbitScene } from '@/features/content3d/showcase/lib/planetEphemeris'

/** Đứng yên (không kéo/cuộn/chạm, camera không đổi) thì render ~30 Hz; có tương tác thì render mỗi khung. */
const IDLE_RENDER_INTERVAL_MS = 1000 / 30
const IDLE_AFTER_MS = 1500
/** Lần cuối vòng render ở chế độ đứng yên (dùng để PerformanceMonitor không hạ DPR vì FPS thấp giả). */
const frameActivity = { idleAt: 0 }

/**
 * Canvas chạy frameloop="demand".
 * - Mỗi khung (useFrame, chạy sau camera manager và OrbitControls): camera đổi vị trí/hướng → invalidate() ngay.
 * - Sự kiện chuột/chạm/phím và mọi thay đổi store showcase → coi là đang tương tác.
 * - Vòng rAF riêng: đang tương tác thì render mỗi khung; đứng yên > 1.5 s thì ~30 Hz (không bao giờ đứng hình).
 * Thời gian mô phỏng dùng delta của useFrame nên quỹ đạo vẫn đúng tốc độ khi khung thưa.
 */
function IdleFrameDriver() {
  const invalidate = useThree((s) => s.invalidate)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const lastActiveRef = useRef(performance.now())
  const prevPos = useRef(new THREE.Vector3(NaN, NaN, NaN))
  const prevQuat = useRef(new THREE.Quaternion())
  useFrame(() => {
    if (
      prevPos.current.distanceToSquared(camera.position) > 1e-12 ||
      !(prevPos.current.x === prevPos.current.x) ||
      1 - Math.abs(prevQuat.current.dot(camera.quaternion)) > 1e-10
    ) {
      prevPos.current.copy(camera.position)
      prevQuat.current.copy(camera.quaternion)
      lastActiveRef.current = performance.now()
      invalidate()
    }
  })
  useEffect(() => {
    let raf = 0
    let lastRender = 0
    const wake = () => {
      lastActiveRef.current = performance.now()
    }
    const el = gl.domElement
    const evs = ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart', 'touchmove'] as const
    evs.forEach((e) => el.addEventListener(e, wake, { passive: true }))
    window.addEventListener('keydown', wake)
    const unsub = useShowcaseStore.subscribe(wake)
    const unsubClock = useSimClockStore.subscribe(wake)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      // Đồng hồ mô phỏng chạy nhanh → vật thể đang dịch chuyển, coi như đang tương tác (render mỗi khung).
      const idle = now - lastActiveRef.current > IDLE_AFTER_MS && !simClockNeedsContinuousRender()
      if (idle) frameActivity.idleAt = now
      if (!idle || now - lastRender >= IDLE_RENDER_INTERVAL_MS - 2) {
        lastRender = now
        // Khi đang tương tác xin 2 khung: tránh lệch pha với vòng R3F (chỉ 1 khung → render mỗi 2 rAF).
        invalidate(idle ? 1 : 2)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      evs.forEach((e) => el.removeEventListener(e, wake))
      window.removeEventListener('keydown', wake)
      unsub()
      unsubClock()
    }
  }, [invalidate, camera, gl])
  return null
}

/**
 * Nền sao bám theo vị trí camera (kiểu skybox). Trước đây các lớp sao (bán kính 180–540) đặt cố định ở gốc:
 * Toàn cảnh Hệ Mặt Trời lùi camera ra ~300 đơn vị → camera nằm giữa / ngoài các lớp sao, sao chắn trước hệ.
 */
function StarfieldFollowCamera({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    groupRef.current?.position.copy(camera.position)
  })
  return <group ref={groupRef}>{children}</group>
}

function sanitizeControlsCamera(c: OrbitControlsImpl) {
  const p = c.object.position
  const t = c.target
  if (!Number.isFinite(p.x + p.y + p.z + t.x + t.y + t.z)) {
    t.set(0, 0, 0)
    p.set(0, 19, 58)
  }
}

/** Per-orbit fade scales with semi-major axis (NASA Eyes-like behavior). */
const PLANET_HELIO_ORBIT_FADE_NEAR_SCALE = 0.75
const PLANET_HELIO_ORBIT_FADE_FAR_SCALE = 3
const TARGET_SCENE_RADIUS = 320
const SHOWCASE_MAX_DISTANCE_FLOOR = 240
const SHOWCASE_MAX_DISTANCE_CEIL = 2200

function planetEntityId(name: string): string {
  return `planet-${name.toLowerCase()}`
}
type ShowcaseContextLevel = 'solar' | 'planet' | 'moon'

function ShowcaseSceneContent({
  showcaseActiveItemId,
  onShowcaseItemSelect,
  flightTargetIndex,
  onPlanetSelect,
  observerDisableAutoTarget = false,
  observerExploreEntityId,
  observerTargetLock = false,
  initialSpherical,
  onCameraSettled,
  orbitEntities,
  showcaseContent,
  surfaceAnchors,
  selectedSurfaceAnchorId = null,
  onSelectSurfaceAnchor,
  overviewMode = false,
}: ShowcaseSceneProps) {
  const surfaceRegistry = useRef<Map<string, THREE.Object3D>>(new Map())
  /** Marker địa danh chỉ gắn lên đúng thiên thể đang focus. */
  const surfaceSlot = useMemo(() => {
    if (!surfaceAnchors?.anchors.length || surfaceAnchors.bodyId !== showcaseActiveItemId || !onSelectSurfaceAnchor) {
      return undefined
    }
    const list = surfaceAnchors.anchors
    return (radius: number) => (
      <SurfaceAnchorMarkers
        anchors={list}
        radius={radius}
        selectedId={selectedSurfaceAnchorId}
        onSelect={onSelectSurfaceAnchor}
        registry={surfaceRegistry}
      />
    )
  }, [surfaceAnchors, showcaseActiveItemId, selectedSurfaceAnchorId, onSelectSurfaceAnchor])
  const selectedSurfaceViewDistance =
    surfaceAnchors?.anchors.find((a) => a.id === selectedSurfaceAnchorId)?.viewDistance ?? 1.8
  const showcaseCatalogGen = useShowcaseCatalogGen()
  const storyTourActive = useShowcaseStore((s) => s.storyTourActive)
  // `?stress=N` thêm N thực thể giả để đo hiệu năng LOD (chỉ phía client).
  const layerOrbitEntities = useMemo(() => {
    const base = orbitEntities ?? SHOWCASE_ORBIT_ENTITIES
    if (typeof window === 'undefined') return base
    const n = Number(new URLSearchParams(window.location.search).get('stress') || 0)
    return n > 0 ? [...base, ...makeStressEntities(n)] : base
  }, [orbitEntities])
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const controlsTargetRef = useRef<[number, number, number]>([0, 0, 0])
  const programmaticMoveRef = useRef(false)
  const activeGroupById = useMemo(
    () => new Map(NASA_SHOWCASE_ITEMS.map((i) => [String(i.id || '').trim(), i.group] as const)),
    [],
  )
  const { camera, scene } = useThree()
  const planetPositionsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: planetsData.length }, () => new THREE.Vector3())
  )
  const showcaseEntityPositionsRef = useRef<Map<string, THREE.Vector3>>(new Map())
  const [internalIndex, setInternalIndex] = useState<number | null>(null)
  const [hoveredOrbitIndex, setHoveredOrbitIndex] = useState<number | null>(null)
  const [dynamicContextLevel, setDynamicContextLevel] = useState<ShowcaseContextLevel>('solar')
  const selectedIndex = flightTargetIndex !== undefined ? flightTargetIndex : internalIndex
  const runtimePlanetsData = useMemo(() => {
    const entities = orbitEntities || []
    const auToSceneUnits = resolveHeliocentricAuToSceneScale(entities)
    const byId = new Map(entities.map((e) => [String(e.id || '').trim(), e] as const))
    return planetsData.map((p) => {
      const o = byId.get(planetEntityId(p.name))
      if (!o) return p
      const periodDays = Number(o.orbitalElements?.periodDays ?? o.periodDays ?? 0)
      const nextDistance = resolvePlanetHeliocentricDistance(p, o, auToSceneUnits)
      return {
        ...p,
        // Toàn cảnh: khoảng cách AU thật dồn 4 hành tinh trong vào sát Mặt Trời (Sao Hải Vương ~30 AU)
        // → dùng bố cục nén sẵn có (Sao Thủy 14 … Sao Hải Vương 96) để thấy rõ cả 8 quỹ đạo.
        distance: overviewMode ? p.distance : nextDistance,
        period: Number.isFinite(periodDays) && periodDays > 0 ? periodDays : p.period,
        orbitColor: o.orbitColor || p.orbitColor,
        orbitEccentricity:
          Number.isFinite(Number(o.orbitalElements?.e)) ? Number(o.orbitalElements?.e) : p.orbitEccentricity,
        orbitInclinationDeg:
          Number.isFinite(Number(o.orbitalElements?.i)) ? Number(o.orbitalElements?.i) : p.orbitInclinationDeg,
        orbitAscendingNodeDeg:
          Number.isFinite(Number(o.orbitalElements?.om)) ? Number(o.orbitalElements?.om) : p.orbitAscendingNodeDeg,
        orbitPhaseDeg: Number.isFinite(Number(o.orbitalElements?.m)) ? Number(o.orbitalElements?.m) : p.orbitPhaseDeg,
      }
    })
  }, [orbitEntities, overviewMode])
  /** Đường quỹ đạo hành tinh lấy mẫu từ cùng ephemeris với vị trí hành tinh → hành tinh luôn nằm trên đường. */
  const planetOrbitPositions = useMemo(() => {
    const centerMs = getSimTimeMs()
    const m = new Map<string, Float32Array>()
    for (const p of runtimePlanetsData) {
      if (isEphemerisPlanet(p.name) && p.distance > 0) {
        m.set(p.name, samplePlanetOrbitScene(p.name, centerMs, p.distance, 256))
      }
    }
    return m
  }, [runtimePlanetsData])
  const orbitById = useMemo(
    () => new Map((orbitEntities || []).map((e) => [String(e.id || '').trim(), e] as const)),
    [orbitEntities],
  )
  const planetShowcaseByName = useMemo(() => {
    const m = new Map<string, ShowcaseOrbitEntity>()
    for (const p of runtimePlanetsData) {
      const entity = buildPlanetShowcaseEntity(p.name, showcaseContent)
      if (entity) m.set(p.name, entity)
    }
    return m
  }, [runtimePlanetsData, showcaseContent, showcaseCatalogGen])
  const catalogById = useMemo(
    () => new Map(NASA_SHOWCASE_ITEMS.map((i) => [String(i.id || '').trim(), i] as const)),
    [],
  )

  const activeGroup = showcaseActiveItemId ? activeGroupById.get(showcaseActiveItemId) ?? 'planets_moons' : 'planets_moons'
  const activeCatalogItem = showcaseActiveItemId ? catalogById.get(showcaseActiveItemId) ?? null : null
  const activeOrbitEntity = showcaseActiveItemId ? orbitById.get(showcaseActiveItemId) ?? null : null
  const isMoonSelection = useMemo(() => {
    if (!showcaseActiveItemId || showcaseActiveItemId.startsWith('planet-')) return false
    if (showcaseActiveItemId.startsWith('moon-')) return true
    if (!activeOrbitEntity) return false
    return Boolean(
      resolveShowcaseOrbitParentPlanetName(activeOrbitEntity) ||
        String(activeOrbitEntity.parentShowcaseEntityId || '').trim(),
    )
  }, [showcaseActiveItemId, activeOrbitEntity])
  const contextPlanetName = useMemo(() => {
    if (!showcaseActiveItemId) return null
    if (showcaseActiveItemId.startsWith('planet-')) {
      const slug = showcaseActiveItemId.slice('planet-'.length)
      const p = planetsData.find((x) => x.name.toLowerCase() === slug)
      return p?.name ?? null
    }
    const byOrbit = activeOrbitEntity ? resolveShowcaseOrbitParentPlanetName(activeOrbitEntity) : null
    if (byOrbit) return byOrbit
    const linked = String(activeCatalogItem?.linkedPlanetName || '').trim()
    return linked || null
  }, [showcaseActiveItemId, activeOrbitEntity, activeCatalogItem])
  const contextLevel: ShowcaseContextLevel = !showcaseActiveItemId
    ? 'solar'
    : showcaseActiveItemId.startsWith('planet-')
      ? 'planet'
      : isMoonSelection && contextPlanetName
        ? 'moon'
        : 'planet'
  const setFocusedEntity = useShowcaseStore((s) => s.setFocusedEntity)
  // Không đăng ký thẳng `cameraDistanceToSun` (đổi liên tục khi zoom → re-render cả cảnh):
  // useFrame / callback đọc qua getState(), render chỉ đăng ký kết quả boolean bên dưới.
  const readCameraDistanceToSun = () => useShowcaseStore.getState().cameraDistanceToSun

  useEffect(() => {
    setFocusedEntity(showcaseActiveItemId ?? null)
  }, [showcaseActiveItemId, setFocusedEntity])

  const setSelection = (idx: number | null) => {
    if (flightTargetIndex === undefined) setInternalIndex(idx)
    onPlanetSelect?.(idx)
  }

  const contextPlanetIndex = contextPlanetName ? runtimePlanetsData.findIndex((p) => p.name === contextPlanetName) : -1
  const effectiveSelectedIndex = selectedIndex ?? (contextPlanetIndex >= 0 ? contextPlanetIndex : null)
  const focusPlanetName =
    contextPlanetName ??
    (effectiveSelectedIndex !== null ? runtimePlanetsData[effectiveSelectedIndex]?.name ?? null : null)
  /** NASA Eyes–style: khi chọn planet/entity chỉ hiện hệ parent + con (con = chấm 2D + đường quỹ đạo). */
  const systemFocusMode = Boolean(showcaseActiveItemId || effectiveSelectedIndex !== null)
  /** Chọn hành tinh (heliocentric): Sun là parent → texture đầy đủ. Chọn moon: Sun chỉ chấm vàng. */
  const sunCompactIcon = systemFocusMode && isMoonSelection
  const selectedSemiMajorAxis =
    effectiveSelectedIndex !== null ? Math.max(1, runtimePlanetsData[effectiveSelectedIndex]?.distance ?? 1) : 1
  const hasSelectedPlanet = effectiveSelectedIndex !== null
  /** Hiệu ứng entity chỉ cần biết đã đủ gần hay chưa (focusBlend > 0.3) → selector trả boolean. */
  const focusFxNear = useShowcaseStore(
    (s) =>
      hasSelectedPlanet &&
      THREE.MathUtils.clamp(1 - s.cameraDistanceToSun / Math.max(6, selectedSemiMajorAxis * 3), 0, 1) > 0.3,
  )
  const motionScale = 1
  const maxOrbitDistance = useMemo(
    () => runtimePlanetsData.reduce((m, p) => Math.max(m, Number.isFinite(p.distance) ? p.distance : 0), 0),
    [runtimePlanetsData],
  )
  const sceneRadius = Math.max(90, maxOrbitDistance)
  const overviewDistance = THREE.MathUtils.clamp(sceneRadius * 1.85, 110, 1300)
  const dynamicMaxDistance = THREE.MathUtils.clamp(sceneRadius * 4, SHOWCASE_MAX_DISTANCE_FLOOR, SHOWCASE_MAX_DISTANCE_CEIL)
  /** Toàn cảnh: khung tới viễn điểm quỹ đạo xa nhất (Sao Hải Vương) — gồm cả độ lệch tâm. */
  const solarSystemFrameRadius = useMemo(
    () =>
      runtimePlanetsData.reduce((m, p) => {
        const a = Number.isFinite(p.distance) ? p.distance : 0
        const e = THREE.MathUtils.clamp(Number(p.orbitEccentricity ?? 0), 0, 0.95)
        return Math.max(m, a * (1 + e))
      }, 0),
    [runtimePlanetsData],
  )
  /**
   * Toàn cảnh cần lùi xa hơn trần thường (màn hẹp / tỉ lệ AU thật) — không để controls kẹp mất khung.
   * Trần đặt trực tiếp lên controls mỗi khung (không qua prop): rời toàn cảnh thì trần hạ dần theo camera
   * đang bay vào thiên thể, tránh controls kẹp giật camera về `dynamicMaxDistance` ngay khung đầu.
   */
  const controlsMaxDistance = overviewMode
    ? Math.max(dynamicMaxDistance, solarSystemFrameRadius * 8)
    : dynamicMaxDistance
  useFrame(() => {
    const c = controlsRef.current
    if (!c) return
    if (overviewMode) {
      c.maxDistance = controlsMaxDistance
      return
    }
    const d = c.object.position.distanceTo(c.target)
    const relaxed = Number.isFinite(d) ? Math.min(c.maxDistance, d * 1.02) : controlsMaxDistance
    c.maxDistance = Math.max(controlsMaxDistance, relaxed)
  })

  useFrame(() => {
    const solarRatio = readCameraDistanceToSun() / Math.max(1, sceneRadius)
    let next: ShowcaseContextLevel = 'solar'
    if (solarRatio <= 0.6 && showcaseActiveItemId) {
      if (!isMoonSelection) {
        next = 'planet'
      } else if (contextPlanetIndex >= 0) {
        const parentPos = planetPositionsRef.current[contextPlanetIndex]
        const parentRadius = Math.max(0.2, runtimePlanetsData[contextPlanetIndex]?.radius ?? 0.75)
        const camDistToParent = parentPos ? camera.position.distanceTo(parentPos) : Infinity
        if (camDistToParent > parentRadius * 40) next = 'solar'
        else if (camDistToParent > parentRadius * 15) next = 'planet'
        else next = 'moon'
      } else {
        next = 'planet'
      }
    }
    setDynamicContextLevel((prev) => (prev === next ? prev : next))
  })

  useFrame(() => {
    // Unify focus pipeline: planets are also tracked in entity position map.
    for (let i = 0; i < runtimePlanetsData.length; i++) {
      const planetName = runtimePlanetsData[i]?.name
      if (!planetName) continue
      const pid = planetEntityId(planetName)
      const p = planetPositionsRef.current[i]
      if (!p || p.lengthSq() <= 1e-8) continue
      const prev = showcaseEntityPositionsRef.current.get(pid)
      if (prev) prev.copy(p)
      else showcaseEntityPositionsRef.current.set(pid, p.clone())
    }
  })

  useEffect(() => {
    scene.fog = null
    const cam = camera as THREE.PerspectiveCamera
    if (cam.isPerspectiveCamera) {
      cam.clearViewOffset()
      cam.fov = 45
      cam.near = 0.1
      cam.far = Math.max(1500, sceneRadius * 8)
      cam.updateProjectionMatrix()
    }
    camera.up.set(0, 1, 0)
  }, [scene, camera, sceneRadius])

  useEffect(() => {
    // Chỉ reset overview khi chưa chọn entity — tránh ghi đè camera focus (Earth/Mars…).
    // Toàn cảnh Explore có camera riêng (ShowcaseOverviewCamera, bay êm) — không snap ở đây.
    if (systemFocusMode || overviewMode) return
    const c = controlsRef.current
    if (!c) return
    c.target.set(0, 0, 0)
    c.object.position.set(0, overviewDistance * 0.4, overviewDistance)
    sanitizeControlsCamera(c)
    c.update()
  }, [overviewDistance, systemFocusMode, overviewMode])

  return (
    <>
      <ShowcaseLighting />

      {runtimePlanetsData.map((data, i) => {
        const isSelected = i === effectiveSelectedIndex
        const isHovered = i === hoveredOrbitIndex
        const isContextPlanet = contextPlanetName ? data.name === contextPlanetName : false
        const orbitVisible = systemFocusMode
          ? true
          : dynamicContextLevel === 'moon'
            ? isContextPlanet
            : dynamicContextLevel === 'planet'
              ? true
              : true
        const a = Math.max(1, data.distance)
        const isFocusPlanet = isContextPlanet || isSelected
        const proximityFade = systemFocusMode
          ? isFocusPlanet
            ? {
                getWorldPosition: () => {
                  const p = planetPositionsRef.current[i]
                  return p && p.lengthSq() > 1e-8 ? p : null
                },
                near: Math.max(2.4, a * PLANET_HELIO_ORBIT_FADE_NEAR_SCALE),
                far: Math.max(6.2, a * PLANET_HELIO_ORBIT_FADE_FAR_SCALE),
                getCameraDistance: readCameraDistanceToSun,
              }
            : undefined
          : {
              getWorldPosition: () => {
                const p = planetPositionsRef.current[i]
                return p && p.lengthSq() > 1e-8 ? p : null
              },
              near: Math.max(2.4, a * PLANET_HELIO_ORBIT_FADE_NEAR_SCALE),
              far: Math.max(6.2, a * PLANET_HELIO_ORBIT_FADE_FAR_SCALE),
              getCameraDistance: readCameraDistanceToSun,
            }
        return (
          <OrbitPath
            key={data.name}
            data={data}
            positions={planetOrbitPositions.get(data.name)}
            highlighted={(isSelected || isHovered) && orbitVisible}
            visible={orbitVisible}
            interactive={false}
            proximityFade={proximityFade}
            onHoverChange={(hovered) => setHoveredOrbitIndex(hovered ? i : (prev) => (prev === i ? null : prev))}
          />
        )
      })}

      <AssetBoundary label="sun">
        <Sun
          visible
          compactIcon={sunCompactIcon}
          interactive
          onSelect={() => {
            setSelection(null)
          }}
        />
      </AssetBoundary>
      {runtimePlanetsData.map((data, i) => {
        const isContextPlanet = contextPlanetName ? data.name === contextPlanetName : false
        const isFocusPlanet = isContextPlanet || effectiveSelectedIndex === i
        return (
        <AssetBoundary key={data.name} label={data.name}>
        <Planet
          data={data}
          index={i}
          positionRef={planetPositionsRef}
          visible
          forceIconMode={systemFocusMode && !isFocusPlanet}
          forceFullBody={systemFocusMode && isFocusPlanet}
          distantIconScale={0.22}
          orbitTimeScale={motionScale}
          spinTimeScale={motionScale}
          showLabel
          compactPlanetLabel
          exploreStyleLod
          overviewHud={overviewMode}
          isSelected={isFocusPlanet}
          interactive
          showcaseOrbitEntity={planetShowcaseByName.get(data.name) ?? orbitById.get(planetEntityId(data.name)) ?? null}
          surfaceSlot={isFocusPlanet && planetEntityId(data.name) === showcaseActiveItemId ? surfaceSlot : undefined}
          onHoverChange={(hovered) => setHoveredOrbitIndex(hovered ? i : (prev) => (prev === i ? null : prev))}
          onSelect={() => {
            setSelection(i)
            onShowcaseItemSelect?.(planetEntityId(data.name))
          }}
          onPlanetSelect={onPlanetSelect}
        />
        </AssetBoundary>
        )
      })}

      <ExploreEntityFx
        entityId={observerExploreEntityId}
        planetPositionsRef={planetPositionsRef}
        selectedIndex={effectiveSelectedIndex}
        selectedRadius={effectiveSelectedIndex !== null ? runtimePlanetsData[effectiveSelectedIndex]?.radius ?? 1 : 1}
        visible={Boolean(observerExploreEntityId && focusFxNear)}
      />

      <ShowcaseEntityLayer
        planetPositionsRef={planetPositionsRef}
        activeItemId={showcaseActiveItemId}
        visible
        activeGroup={activeGroup}
        selectedPlanetName={systemFocusMode ? focusPlanetName : null}
        systemFocusMode={systemFocusMode}
        onPositionUpdate={(id, p) => {
          const prev = showcaseEntityPositionsRef.current.get(id)
          if (prev) prev.copy(p)
          else showcaseEntityPositionsRef.current.set(id, p.clone())
        }}
        onSelectEntity={(id) => onShowcaseItemSelect?.(id)}
        orbitEntities={layerOrbitEntities}
        activeSurfaceSlot={surfaceSlot}
      />

      {/* Toàn cảnh: vành đai tiểu hành tinh / Troia mờ đi để không che quỹ đạo các hành tinh trong. */}
      <SmallBodyLayer planets={runtimePlanetsData} dimmed={systemFocusMode || overviewMode} />

      <ShowcaseCameraManager
        controlsRef={controlsRef}
        planetPositionsRef={planetPositionsRef}
        showcaseEntityPositionsRef={showcaseEntityPositionsRef}
        activeItemId={showcaseActiveItemId}
        selectedIndex={effectiveSelectedIndex}
        focusPlanetName={contextPlanetName}
        focusParentSystem={false}
        orbitById={orbitById}
        initialSpherical={initialSpherical ?? undefined}
        onCameraSettled={onCameraSettled}
        onProgrammaticMoveChange={(v) => {
          programmaticMoveRef.current = v
        }}
      />
      {/* Sau camera manager (manager đứng yên khi không focus): bay / khung Toàn cảnh Hệ Mặt Trời. */}
      <ShowcaseOverviewCamera
        active={overviewMode}
        controlsRef={controlsRef}
        systemRadius={solarSystemFrameRadius}
        maxDistance={controlsMaxDistance}
        initialSpherical={initialSpherical ?? null}
        onCameraSettled={onCameraSettled}
      />
      {/* Sau camera manager: khung nào đang bay tới địa danh thì ghi đè camera của manager. */}
      <ShowcaseAnchorFlyTo
        selectedId={surfaceSlot ? selectedSurfaceAnchorId : null}
        viewDistance={selectedSurfaceViewDistance}
        registry={surfaceRegistry}
        controlsRef={controlsRef}
        programmaticMoveRef={programmaticMoveRef}
      />

      <StarfieldFollowCamera>
        <Stars radius={260} depth={120} count={9000} factor={3.6} saturation={0.85} fade speed={0.45} />
        <Stars radius={180} depth={70} count={4500} factor={5.2} saturation={1} fade speed={0.65} />
        <Stars radius={360} depth={180} count={12000} factor={2.3} saturation={0.9} fade speed={0.28} />
      </StarfieldFollowCamera>

      <ShowcasePanelViewOffset />

      <OrbitControls
        ref={controlsRef}
        enablePan={!storyTourActive}
        enableZoom={!storyTourActive}
        enableRotate={!storyTourActive}
        minDistance={0.2}
        target={controlsTargetRef.current}
        panSpeed={0.8}
        zoomSpeed={1.2}
        rotateSpeed={0.6}
        onStart={() => {
          if (!programmaticMoveRef.current) {
            useShowcaseStore.getState().setShowcaseCameraUserOverride(true)
          }
        }}
      />
    </>
  )
}

export type ShowcaseSceneProps = {
  showcaseActiveItemId: string | null
  onShowcaseItemSelect?: (id: string) => void
  flightTargetIndex?: number | null
  onPlanetSelect?: (index: number | null) => void
  observerDisableAutoTarget?: boolean
  observerExploreEntityId?: string | null
  observerTargetLock?: boolean
  initialSpherical?: ShowcaseCameraSpherical | null
  onCameraSettled?: (spherical: ShowcaseCameraSpherical) => void
  orbitEntities?: ShowcaseOrbitEntity[]
  /** Studio entity content — diffuse/normal cho planet-* (catalog id, không có trong `orbits`). */
  showcaseContent?: ShowcaseEntityContentDTO[]
  /** Điểm neo bề mặt của thiên thể đang focus (Explore nạp; cảnh chỉ vẽ + bay camera). */
  surfaceAnchors?: { bodyId: string; anchors: Array<SurfaceMarker & { viewDistance?: number }> } | null
  selectedSurfaceAnchorId?: string | null
  onSelectSurfaceAnchor?: (anchorId: string) => void
  /**
   * Toàn cảnh Hệ Mặt Trời (Explore `?entity=overview`): không focus thiên thể (truyền
   * `showcaseActiveItemId={null}`, `flightTargetIndex={null}`), camera khung cả 8 quỹ đạo,
   * chấm + nhãn hành tinh luôn đọc được ở khoảng cách xa.
   */
  overviewMode?: boolean
}

/**
 * Độ phân giải động cho Showcase, chạy được trong Canvas riêng lẫn Canvas dùng chung:
 * trần = min(devicePixelRatio, 1.5); PerformanceMonitor hạ dần về 1 khi khung chậm.
 */
function ShowcaseAdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr)
  const [dprCap] = useState(() =>
    Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 1.5),
  )
  const dprRef = useRef(dprCap)
  useEffect(() => {
    dprRef.current = dprCap
    setDpr(dprCap)
  }, [dprCap, setDpr])
  if (dprCap <= 1) return null
  const step = (delta: number) => {
    const next = Math.min(dprCap, Math.max(1, Math.round((dprRef.current + delta) * 100) / 100))
    if (next === dprRef.current) return
    dprRef.current = next
    setDpr(next)
  }
  return (
    <PerformanceMonitor
      // Khi đứng yên vòng render chỉ ~30 Hz (IdleFrameDriver) → FPS đo được thấp giả.
      // Chỉ hạ DPR khi đã render đủ tốc độ liên tục > 3 s; tăng thì luôn được.
      onDecline={() => {
        if (performance.now() - frameActivity.idleAt < 3000) return
        step(-0.25)
      }}
      onIncline={() => step(0.25)}
    />
  )
}

/** Nội dung cảnh Showcase (không có Canvas) — Explore gắn vào Canvas dùng chung. */
export function ShowcaseSceneRoot(props: ShowcaseSceneProps) {
  useEffect(() => {
    return () => {
      useShowcaseStore.getState().setPreloadGroup(null)
      useShowcaseStore.getState().setShowcaseCameraUserOverride(false)
      useShowcaseStore.getState().setFocusedEntity(null)
    }
  }, [])

  return (
    <>
      <ShowcaseSceneContent {...props} />
      <ShowcaseAdaptiveDpr />
      <IdleFrameDriver />
      {isPerfHudEnabled() && <ShowcasePerfHud />}
    </>
  )
}

export default function ShowcaseScene(props: ShowcaseSceneProps) {
  return (
    <StandaloneSceneCanvas preset={SHOWCASE_SCENE_PRESET}>
      <ShowcaseSceneRoot {...props} />
    </StandaloneSceneCanvas>
  )
}
