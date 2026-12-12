'use client'

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Billboard, Html } from '@react-three/drei'
import * as THREE from 'three'
import type { PlanetData } from '@/features/content3d/showcase/lib/solarSystemData'
import { planetsData } from '@/features/content3d/showcase/lib/solarSystemData'
import { computeOrbitalPosition } from '@/features/content3d/showcase/lib/solarOrbitMath'
import { getSimTimeMs } from '@/features/content3d/showcase/lib/simClock'
import {
  getNasaCatalogItemById,
  getShowcasePlanetIdByName,
  resolveShowcaseOrbitParentPlanetName,
  resolveShowcaseOrbitPeriodSeconds,
  SHOWCASE_ORBIT_ENTITIES,
  type ShowcaseOrbitEntity,
} from '@/features/content3d/showcase/lib/showcaseEntities'
import { OrbitPath } from '@/components/3d/OrbitPath'
import { AssetBoundary } from '@/components/3d/AssetBoundary'
import { ShowcaseEntityMesh } from '@/components/3d/showcase/ShowcaseEntityMesh'
import {
  assignLod,
  isStressEntityId,
  sameAssignment,
  screenRadiusPx,
  useShowcaseStore,
  type EntityLodTier,
  type LodAssignment,
  type LodCandidate,
} from '@/features/content3d/showcase/public'
import { ShowcaseEntityPoints } from '@/components/3d/showcase/ShowcaseEntityPoints'
import { setMajorBodyScreenPoints } from '@/components/3d/showcase/majorBodyScreenPoints'
import type { OrbitProximityFade } from '@/components/3d/orbitProximityFade'
import { hasUsableOrbitalElements } from '@/features/content3d/showcase/lib/mergeShowcaseCatalog'
import { isResolvableShowcaseAssetUrl } from '@/features/content3d/showcase/lib/showcaseMediaUrl'
import {
  buildSatelliteOrbitLayout,
  heliocentricOrbitDisplayRadius,
  initialOrbitAngleForEntity,
  resolveHeliocentricAuToSceneScale,
  resolveShowcaseEntityBodySceneSize,
  resolveShowcaseEntityMeshRadius,
  resolveSatelliteBodySceneSize,
  resolveSatelliteMeshRadius,
  satelliteOrbitDisplayRadius,
  type SatelliteOrbitLayout,
} from '@/features/content3d/showcase/lib/showcaseOrbitLayout'
import {
  resolveCraftModelBodySceneSize,
  showcaseEntityHasModel,
} from '@/features/content3d/showcase/lib/showcaseCameraFraming'

/** Cập nhật nhãn do ShowcaseEntityLayer gọi một vòng chung (~24 Hz) thay vì mỗi nhãn một useFrame. */
type LabelUpdater = (ctx: { camera: THREE.Camera; width: number; height: number; frustum: THREE.Frustum }) => void
type LabelRegistry = Map<object, LabelUpdater>
const LABEL_TICK_SECONDS = 1 / 24

const AU_IN_KM = 149_597_870.7
/** BASE scale: 1 AU = BASE_AU scene units (single source of truth). */
const BASE_AU = 26
const TARGET_SCENE_RADIUS = 320
/** DIST scale: đổi semi-major axis từ AU -> scene units (chỉ cho vị trí quỹ đạo). */
const ORBIT_DISTANCE_SCALE_AU = BASE_AU
/**
 * SIZE scale neo theo BASE_AU để tránh lệch khi tune distance.
 * `SIZE_DISTANCE_RATIO_KM` quyết định "kích thước hiển thị" so với khoảng cách quỹ đạo.
 */
const SIZE_DISTANCE_RATIO_KM = 180
const ENTITY_SIZE_SCALE_KM = (BASE_AU * SIZE_DISTANCE_RATIO_KM) / AU_IN_KM
/** Map tên hành tinh trong `planetsData` → catalog id (planet-*) để khớp `parentId` từ API. */
const showcaseIdForSolarPlanetName = getShowcasePlanetIdByName

/** Có diffuse CDN / texture tĩnh hoặc model — tránh vẽ “chấm rỗng” không có media. */
/** Tên tiếng Việt cho nhãn 3D (thiên thể chính); thiên thể khác giữ tên gốc. */
const NAME_VI_BY_EN: Record<string, string> = {
  Sun: 'Mặt Trời',
  Moon: 'Mặt Trăng',
  Luna: 'Mặt Trăng',
  Pluto: 'Diêm Vương',
  Ceres: 'Ceres',
  ...Object.fromEntries(planetsData.map((p) => [p.name, p.nameVi])),
}

function entityLabelVi(name: string): string {
  return NAME_VI_BY_EN[name] ?? name
}

function hasRenderableShowcaseMedia(e: ShowcaseOrbitEntity): boolean {
  const r = String(e.remoteTextureUrl || '').trim()
  if (isResolvableShowcaseAssetUrl(r)) return true
  const t = String(e.texturePath || '').trim()
  if (t.length > 1) return true
  const rm = String(e.remoteModelUrl || '').trim()
  if (isResolvableShowcaseAssetUrl(rm)) return true
  const mp = String(e.modelPath || '').trim()
  if (mp.length > 1) return true
  return false
}

function entityHasModel(e: ShowcaseOrbitEntity): boolean {
  if (isResolvableShowcaseAssetUrl(String(e.remoteModelUrl || '').trim())) return true
  return String(e.modelPath || '').trim().length > 1
}

function isSatelliteEntity(e: ShowcaseOrbitEntity): boolean {
  return Boolean(
    resolveShowcaseOrbitParentPlanetName(e) ||
      String(e.parentId || '').trim() ||
      String(e.parentShowcaseEntityId || '').trim(),
  )
}

/** Chỉ entity thuộc hệ đang focus (parent + con + bản thân) — không render toàn bộ catalog. */
function entityInFocusSystem(
  entity: ShowcaseOrbitEntity,
  activeItemId: string | null | undefined,
  focusPlanetName: string | null,
  orbitById: Map<string, ShowcaseOrbitEntity>,
): boolean {
  const id = String(entity.id || '').trim()
  if (!id) return false
  if (activeItemId && id === activeItemId) return true

  const active = activeItemId ? orbitById.get(activeItemId) : undefined
  const parentShowcaseId = String(
    entity.parentShowcaseEntityId || entity.parentId || '',
  ).trim()
  if (activeItemId && parentShowcaseId === activeItemId) return true

  if (active) {
    const activeParentShowcase = String(
      active.parentShowcaseEntityId || active.parentId || '',
    ).trim()
    if (activeParentShowcase && id === activeParentShowcase) return true
  }

  if (focusPlanetName) {
    const pp = resolveShowcaseOrbitParentPlanetName(entity)
    if (pp === focusPlanetName) return true
    const selPlanetId = showcaseIdForSolarPlanetName(focusPlanetName)
    const pid = String(entity.parentId || '').trim()
    if (selPlanetId && pid === selPlanetId) return true
  }

  if (active && !resolveShowcaseOrbitParentPlanetName(active) && !active.parentShowcaseEntityId) {
    return id === activeItemId || parentShowcaseId === activeItemId
  }

  return false
}

function satelliteRevealAlpha(cameraDistanceToSun: number): number {
  if (!Number.isFinite(cameraDistanceToSun)) return 0
  const near = 52
  const far = 86
  if (cameraDistanceToSun <= near) return 1
  if (cameraDistanceToSun >= far) return 0
  return 1 - THREE.MathUtils.smoothstep(cameraDistanceToSun, near, far)
}

function normalizedParentId(entity: ShowcaseOrbitEntity): string {
  const id = String(entity.id || '').trim()
  const pid = String(entity.parentId || '').trim()
  if (!pid) return ''
  // `planet-*` lives in planetsData track; treat as external root (not in showcase entity graph depth recursion).
  if (pid.startsWith('planet-')) return ''
  // Planet anchors are driven by planetsData, not by ShowcaseEntityLayer group hierarchy.
  if (id.startsWith('planet-')) return ''
  // Broken/self-referential data should not participate in hierarchy.
  if (pid === id) return ''
  return pid
}

/**
 * Mốc pha: phần tử JPL được lấy "bây giờ" khi tải trang, nên mean anomaly `m` ứng với lúc này.
 * Mọi góc quỹ đạo tính từ mốc này theo thời gian mô phỏng.
 */
const ORBIT_PHASE_EPOCH_MS = Date.now()

/**
 * Chu kỳ quỹ đạo (ngày mô phỏng). Ưu tiên chu kỳ thật (JPL / Studio); vật không có dữ liệu
 * (tàu vũ trụ tĩnh, thực thể stress) dùng chu kỳ hiển thị cũ, hiểu là ngày.
 */
function entityOrbitPeriodDays(entity: ShowcaseOrbitEntity): number {
  const real = Number(entity.orbitalElements?.periodDays ?? entity.periodDays ?? 0)
  if (Number.isFinite(real) && real > 0) return real
  const fallback = resolveShowcaseOrbitPeriodSeconds(entity)
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 30
}

function solveKeplerLocalOrbitPosition(
  entity: ShowcaseOrbitEntity,
  orbitDistanceScaleAu: number,
  angle: number,
  out: THREE.Vector3,
  axisY: THREE.Vector3,
  axisX: THREE.Vector3,
  satelliteLayout?: Map<string, SatelliteOrbitLayout>,
): THREE.Vector3 {
  const parentPlanetNameEarly = resolveShowcaseOrbitParentPlanetName(entity)
  const oe = entity.orbitalElements
  if (!oe) {
    if (parentPlanetNameEarly) {
      const a = satelliteOrbitDisplayRadius(entity, satelliteLayout)
      // −sin: thuận chiều (ngược kim đồng hồ nhìn từ cực Bắc hoàng đạo), khớp hệ toạ độ planetEphemeris.
      out.set(Math.cos(angle) * a, 0, -Math.sin(angle) * a)
      return out
    }
    const pseudo = {
      distance: entity.distance,
      orbitEccentricity: entity.orbitEccentricity ?? 0.05,
      orbitInclinationDeg: entity.inclinationDeg ?? 0,
      orbitAscendingNodeDeg: entity.ascendingNodeDeg ?? 0,
    } as PlanetData
    out.copy(computeOrbitalPosition(pseudo, angle))
    return out
  }
  const e = Math.max(0, Math.min(0.98, Number(oe.e || 0)))
  const aAu = Number(entity.semiMajorAxisAu ?? oe.a ?? 0)
  const useJplAu =
    entity.orbitSource === 'jpl-horizons' && Number.isFinite(aAu) && aAu > 0 && aAu < 500
  const parentPlanetName = resolveShowcaseOrbitParentPlanetName(entity)
  const isSatelliteAroundPlanet = Boolean(parentPlanetName)
  let a: number
  if (isSatelliteAroundPlanet) {
    a = satelliteOrbitDisplayRadius(entity, satelliteLayout)
  } else if (useJplAu) {
    a = Math.max(0.0001, aAu * orbitDistanceScaleAu)
  } else {
    a = Math.max(0.0001, Number(oe.a || entity.distance || 1))
  }
  const M = THREE.MathUtils.degToRad(Number(oe.m || entity.phaseDeg || 0)) + angle
  let E = M
  for (let k = 0; k < 5; k++) E = E - (E - e * Math.sin(E) - M) / Math.max(1e-6, 1 - e * Math.cos(E))
  // Mặt phẳng quỹ đạo (x_p, y_p) → cảnh (x, 0, −y_p): cùng quy ước với planetEphemeris
  // (scene = X_ecl, Z_ecl, −Y_ecl), nên phép quay Ω/ω quanh +Y và i quanh +X bên dưới
  // đúng là Rz(Ω)·Rx(i)·Rz(ω) của hoàng đạo. Trước đây thiếu dấu trừ → quỹ đạo bị lật gương.
  const x = a * (Math.cos(E) - e)
  const z = -a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E)
  const i = THREE.MathUtils.degToRad(Number(oe.i || entity.inclinationDeg || 0))
  const om = THREE.MathUtils.degToRad(Number(oe.om || entity.ascendingNodeDeg || 0))
  const w = THREE.MathUtils.degToRad(Number(oe.w || 0))
  out.set(x, 0, z)
  out.applyAxisAngle(axisY, w)
  out.applyAxisAngle(axisX, i)
  out.applyAxisAngle(axisY, om)
  return out
}

export function ShowcaseEntityLayer({
  planetPositionsRef,
  activeItemId,
  visible,
  activeGroup,
  onPositionUpdate,
  onSelectEntity,
  selectedPlanetName,
  systemFocusMode = false,
  orbitEntities = SHOWCASE_ORBIT_ENTITIES,
  activeSurfaceSlot,
}: {
  /** Gắn lên bề mặt thiên thể đang focus (marker địa danh) — chỉ entity `activeItemId` nhận. */
  activeSurfaceSlot?: (radius: number) => React.ReactNode
  planetPositionsRef: React.MutableRefObject<THREE.Vector3[]>
  activeItemId?: string | null
  visible: boolean
  activeGroup: string
  onPositionUpdate?: (id: string, position: THREE.Vector3) => void
  onSelectEntity?: (id: string) => void
  selectedPlanetName?: string | null
  /** Khi true: chỉ entity trong hệ focus; vệ tinh render dạng chấm 2D + đường quỹ đạo. */
  systemFocusMode?: boolean
  /** Mặc định catalog orbit trong code; Explore có thể truyền bản merge texture HTTPS từ CMS. */
  orbitEntities?: ShowcaseOrbitEntity[]
}) {
  const axisYScratch = useRef(new THREE.Vector3(0, 1, 0))
  const axisXScratch = useRef(new THREE.Vector3(1, 0, 0))
  const localOrbitScratch = useRef(new THREE.Vector3())
  const parentAddScratch = useRef(new THREE.Vector3())
  const sortedEntitiesRef = useRef<ShowcaseOrbitEntity[]>([])

  const preloadGroup = useShowcaseStore((s) => s.preloadGroup)
  // Chỉ đăng ký giá trị đã lượng tử (bước 0.05): khoảng cách camera đổi liên tục khi zoom,
  // đăng ký trực tiếp sẽ re-render cả lớp entity mỗi lần camera nhích.
  const satelliteRevealStep = useShowcaseStore(
    (s) => Math.round(satelliteRevealAlpha(s.cameraDistanceToSun) * 20) / 20,
  )
  const labelCollisionRef = useRef<{ points: Array<{ x: number; y: number }> }>({ points: [] })
  const cycleLoggedRef = useRef<Set<string>>(new Set())
  const labelRegistryRef = useRef<LabelRegistry>(new Map())
  const labelAccumRef = useRef(0)
  const parentIndexByName = useMemo(
    () => new Map(planetsData.map((p, idx) => [p.name, idx] as const)),
    [],
  )
  const groupsRef = useRef(new Map<string, THREE.Group>())
  const anglesRef = useRef(new Map<string, number>())
  /** Vị trí mọi thực thể đủ điều kiện — tính kể cả khi không mount mesh (để vẽ Points và chọn LOD). */
  const positionsRef = useRef(new Map<string, THREE.Vector3>())
  const validPosRef = useRef(new Set<string>())
  const computeIdsRef = useRef(new Set<string>())
  const getPos = (id: string) => {
    let v = positionsRef.current.get(id)
    if (!v) {
      v = new THREE.Vector3()
      positionsRef.current.set(id, v)
    }
    return v
  }
  const { camera, size: viewportSize } = useThree()
  const lodFrameRef = useRef(0)
  const lodRef = useRef<LodAssignment>({ tiers: new Map(), labels: new Set() })
  const [lod, setLod] = useState<LodAssignment>(lodRef.current)
  const frustumRef = useRef(new THREE.Frustum())
  const projScreenRef = useRef(new THREE.Matrix4())

  const orbitDistanceScaleAu = useMemo(
    () => resolveHeliocentricAuToSceneScale(orbitEntities),
    [orbitEntities],
  )
  const satelliteLayout = useMemo(
    () => buildSatelliteOrbitLayout(orbitEntities, orbitDistanceScaleAu),
    [orbitEntities, orbitDistanceScaleAu],
  )

  // Góc quỹ đạo là hàm thuần của đồng hồ mô phỏng: angle = angle0 + 2π·(t − t0)/P.
  // - Có phần tử JPL: angle0 = 0 (mean anomaly `m` đã là pha thật tại epoch ≈ lúc tải catalog).
  // - Không có: angle0 = pha bố cục cũ, chỉ để các vật không chồng lên nhau.
  useEffect(() => {
    const next = new Map<string, number>()
    for (const e of orbitEntities) {
      const preserved = anglesRef.current.get(e.id)
      const jpl = e.orbitSource === 'jpl-horizons' && hasUsableOrbitalElements(e.orbitalElements)
      next.set(e.id, preserved ?? (jpl ? 0 : initialOrbitAngleForEntity(e, satelliteLayout)))
    }
    anglesRef.current = next
  }, [orbitEntities, satelliteLayout])

  const orbitById = useMemo(
    () => new Map(orbitEntities.map((e) => [String(e.id || '').trim(), e] as const)),
    [orbitEntities],
  )
  useEffect(() => {
    const depth = new Map<string, number>()
    const depthOf = (id: string, stack: Set<string> = new Set()): number => {
      const key = String(id || '').trim()
      if (!key) return 0
      if (stack.has(key)) {
        const cycleKey = [...stack, key].join(' -> ')
        if (!cycleLoggedRef.current.has(cycleKey)) {
          cycleLoggedRef.current.add(cycleKey)
          if (typeof console !== 'undefined') {
            console.error(`[showcase-orbit] parent cycle detected: ${cycleKey}`)
          }
        }
        return 0
      }
      if (depth.has(key)) return depth.get(key) || 0
      const e = orbitById.get(key)
      if (!e) return 0
      const p = normalizedParentId(e)
      stack.add(key)
      const d = p ? Math.min(8, depthOf(p, stack) + 1) : 0
      stack.delete(key)
      depth.set(key, d)
      return d
    }
    sortedEntitiesRef.current = [...orbitEntities].sort((a, b) => depthOf(a.id) - depthOf(b.id))
  }, [orbitById, orbitEntities])

  useFrame((_, dt) => {
    if (!visible) return
    const elapsedDays = (getSimTimeMs() - ORBIT_PHASE_EPOCH_MS) / 86_400_000
    for (const entity of sortedEntitiesRef.current) {
      if (!computeIdsRef.current.has(entity.id)) continue
      validPosRef.current.delete(entity.id)
      const g = getPos(entity.id)
      const angle0 = anglesRef.current.get(entity.id) ?? 0
      const nextA = angle0 + (elapsedDays / entityOrbitPeriodDays(entity)) * Math.PI * 2

      const parentId = normalizedParentId(entity)
      const parentPlanetResolved = resolveShowcaseOrbitParentPlanetName(entity)
      const isSatellite = isSatelliteEntity(entity)
      const hasVector = Boolean(entity.vectorSim && Number.isFinite(entity.vectorSim.x))
      const jplKepler = entity.orbitSource === 'jpl-horizons' && hasUsableOrbitalElements(entity.orbitalElements)

      const placeOnParentPlanet = (parentPos: THREE.Vector3) => {
        const local = solveKeplerLocalOrbitPosition(
          entity,
          orbitDistanceScaleAu,
          nextA,
          localOrbitScratch.current,
          axisYScratch.current,
          axisXScratch.current,
          satelliteLayout,
        )
        g.copy(parentAddScratch.current.addVectors(parentPos, local))
      }

      if (jplKepler) {
        const local = solveKeplerLocalOrbitPosition(
          entity,
          orbitDistanceScaleAu,
          nextA,
          localOrbitScratch.current,
          axisYScratch.current,
          axisXScratch.current,
          satelliteLayout,
        )
        if (parentId) {
          const parentG = positionsRef.current.get(parentId)
          if (parentG) {
            g.copy(parentAddScratch.current.addVectors(parentG, local))
          } else if (parentPlanetResolved) {
            const pIdx = parentIndexByName.get(parentPlanetResolved)
            const p = pIdx != null ? planetPositionsRef.current[pIdx] : null
            if (p && p.lengthSq() >= 1e-6) g.copy(parentAddScratch.current.addVectors(p, local))
            else continue
          } else {
            g.copy(local)
          }
        } else if (parentPlanetResolved) {
          const pIdx = parentIndexByName.get(parentPlanetResolved)
          const p = pIdx != null ? planetPositionsRef.current[pIdx] : null
          if (!p || p.lengthSq() < 1e-6) continue
          g.copy(parentAddScratch.current.addVectors(p, local))
        } else {
          g.copy(local)
        }
      } else if (parentPlanetResolved) {
        const pIdx = parentIndexByName.get(parentPlanetResolved)
        if (pIdx == null) continue
        const p = planetPositionsRef.current[pIdx]
        if (!p || p.lengthSq() < 1e-6) continue
        placeOnParentPlanet(p)
      } else if (parentId && hasVector && !isSatellite) {
        const parentG = positionsRef.current.get(parentId)
        if (!parentG) continue
        const v = entity.vectorSim!
        g.set(parentG.x + v.x, parentG.y + v.y, parentG.z + v.z)
      } else if (hasVector && !isSatellite) {
        const v = entity.vectorSim!
        g.set(v.x, v.y, v.z)
      } else if (parentId) {
        const parentG = positionsRef.current.get(parentId)
        const local = solveKeplerLocalOrbitPosition(
          entity,
          orbitDistanceScaleAu,
          nextA,
          localOrbitScratch.current,
          axisYScratch.current,
          axisXScratch.current,
          satelliteLayout,
        )
        if (parentG) {
          g.copy(parentAddScratch.current.addVectors(parentG, local))
        } else {
          const pp = resolveShowcaseOrbitParentPlanetName(entity)
          if (!pp) continue
          const pIdx = parentIndexByName.get(pp)
          const p = pIdx != null ? planetPositionsRef.current[pIdx] : null
          if (!p || p.lengthSq() < 1e-6) continue
          g.copy(parentAddScratch.current.addVectors(p, local))
        }
      } else if (entity.parentShowcaseEntityId) {
        const parentG = positionsRef.current.get(entity.parentShowcaseEntityId)
        if (!parentG) continue
        const p = parentG
        const orbitRadius = satelliteOrbitDisplayRadius(entity, satelliteLayout)
        const x = Math.cos(nextA) * orbitRadius
        const z = -Math.sin(nextA) * orbitRadius
        const y = Math.sin(nextA * 0.5) * orbitRadius * 0.06
        g.set(p.x + x, p.y + y, p.z + z)
      } else {
        const pos = solveKeplerLocalOrbitPosition(
          entity,
          orbitDistanceScaleAu,
          nextA,
          localOrbitScratch.current,
          axisYScratch.current,
          axisXScratch.current,
          satelliteLayout,
        )
        g.copy(pos)
      }
      validPosRef.current.add(entity.id)
      groupsRef.current.get(entity.id)?.position.copy(g)
      onPositionUpdate?.(entity.id, g)
    }


    // Nhãn: một vòng chung ~24 Hz; vật ngoài frustum bị ẩn và không tính.
    labelAccumRef.current += dt
    if (labelAccumRef.current < LABEL_TICK_SECONDS) return
    labelAccumRef.current = 0
    const registry = labelRegistryRef.current
    if (registry.size === 0) return
    const cam = camera as THREE.PerspectiveCamera
    projScreenRef.current.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    frustumRef.current.setFromProjectionMatrix(projScreenRef.current)
    labelCollisionRef.current.points = []
    const ctx = { camera: cam, width: viewportSize.width, height: viewportSize.height, frustum: frustumRef.current }
    registry.forEach((update) => update(ctx))
    setMajorBodyScreenPoints(labelCollisionRef.current.points)
  })

  const visibleEntities = useMemo(() => {
    return orbitEntities.filter((entity) => {
      // Main planets are rendered by `Planet` in ShowcaseScene; skip duplicate `planet-*` in entity layer.
      if (String(entity.id || '').startsWith('planet-')) return false
      if (isStressEntityId(entity.id)) return true
      const c = getNasaCatalogItemById(entity.id)
      const g = c?.group
      const groupOk =
        g === activeGroup || (!!preloadGroup && g === preloadGroup) || entity.id === activeItemId
      if (!groupOk) return false
      const isActive = entity.id === activeItemId
      if (!isActive && !hasRenderableShowcaseMedia(entity)) return false

      if (systemFocusMode) {
        return entityInFocusSystem(entity, activeItemId, selectedPlanetName ?? null, orbitById)
      }

      if (!selectedPlanetName) {
        if (isActive) return true
        if (isSatelliteEntity(entity)) {
          return true
        }
        return true
      }
      if (isActive) return true
      const parentPlanet = resolveShowcaseOrbitParentPlanetName(entity)
      if (parentPlanet && parentPlanet === selectedPlanetName) return true
      const selPlanetId = showcaseIdForSolarPlanetName(selectedPlanetName)
      const pid = String(entity.parentId || '').trim()
      if (selPlanetId && pid && pid === selPlanetId) return true
      const psc = String(entity.parentShowcaseEntityId || '').trim()
      if (psc && (psc === activeItemId || (selPlanetId && psc === selPlanetId))) return true
      if (parentPlanet || pid || psc) return false
      return false
    })
  }, [activeGroup, preloadGroup, activeItemId, selectedPlanetName, orbitEntities, systemFocusMode, orbitById])

  // Tập cần tính vị trí = thực thể đủ điều kiện + toàn bộ tổ tiên (cha phải có vị trí trước con).
  useEffect(() => {
    const ids = new Set<string>()
    for (const e of visibleEntities) {
      let cur: ShowcaseOrbitEntity | undefined = e
      let guard = 0
      while (cur && !ids.has(cur.id) && guard++ < 10) {
        ids.add(cur.id)
        const pid: string = normalizedParentId(cur) || String(cur.parentShowcaseEntityId || '').trim()
        cur = pid ? orbitById.get(pid) : undefined
      }
    }
    computeIdsRef.current = ids
  }, [visibleEntities, orbitById])

  const meshRadiusById = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of visibleEntities) {
      // Cùng công thức bán kính với ShowcaseEntityRow (phần không phải vệ tinh) để LOD khớp với mesh thật.
      const size = resolveShowcaseEntityBodySceneSize(e, orbitDistanceScaleAu)
      m.set(e.id, Math.max(0.14, resolveShowcaseEntityMeshRadius({ ...e, size }, orbitDistanceScaleAu)))
    }
    return m
  }, [visibleEntities, orbitDistanceScaleAu])

  // Chọn LOD ~8 lần/giây (không cần mỗi khung); chỉ setState khi kết quả đổi.
  useFrame(() => {
    if (!visible) return
    lodFrameRef.current = (lodFrameRef.current + 1) % 8
    if (lodFrameRef.current !== 0) return
    const cam = camera as THREE.PerspectiveCamera
    projScreenRef.current.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    frustumRef.current.setFromProjectionMatrix(projScreenRef.current)
    const fov = cam.fov ?? 45
    const candidates: LodCandidate[] = []
    for (const e of visibleEntities) {
      const p = positionsRef.current.get(e.id)
      if (!p || !validPosRef.current.has(e.id)) continue
      const r = meshRadiusById.get(e.id) ?? 0.14
      const d = cam.position.distanceTo(p)
      candidates.push({
        id: e.id,
        px: screenRadiusPx(r, d, fov, viewportSize.height),
        hasModel: entityHasModel(e),
        active: e.id === activeItemId,
        offscreen: !frustumRef.current.containsPoint(p),
      })
    }
    const next = assignLod(candidates, lodRef.current.tiers)
    if (!sameAssignment(next, lodRef.current)) {
      lodRef.current = next
      setLod(next)
    }
  })

  const mountedEntities = useMemo(
    () => visibleEntities.filter((e) => e.id === activeItemId || (lod.tiers.get(e.id) ?? 'point') !== 'point'),
    [visibleEntities, lod, activeItemId],
  )
  // Vệ tinh ở góc nhìn toàn hệ đang mờ dần (satelliteRevealAlpha) → không vẽ chấm cho chúng để đỡ rối.
  const hideSatellitePoints = !selectedPlanetName && satelliteRevealStep < 0.05
  const pointEntities = useMemo(
    () =>
      visibleEntities.filter(
        (e) =>
          e.id !== activeItemId &&
          (lod.tiers.get(e.id) ?? 'point') === 'point' &&
          !(hideSatellitePoints && isSatelliteEntity(e)),
      ),
    [visibleEntities, lod, activeItemId, hideSatellitePoints],
  )

  if (!visible) return null
  const revealAlpha = !selectedPlanetName ? satelliteRevealStep : 1

  return (
    <group>
      <ShowcaseEntityPoints
        entities={pointEntities}
        positionsRef={positionsRef}
        validPosRef={validPosRef}
        onSelectEntity={onSelectEntity}
      />
      {mountedEntities.map((entity) => (
        <AssetBoundary key={entity.id} label={entity.id}>
        <Suspense fallback={null}>
          <ShowcaseEntityRow
            entity={entity}
            tier={lod.tiers.get(entity.id) ?? 'globe'}
            showLabel={entity.id === activeItemId || lod.labels.has(entity.id)}
            orbitDistanceScaleAu={orbitDistanceScaleAu}
            activeItemId={activeItemId}
            selectedPlanetName={selectedPlanetName ?? null}
            parentIndexByName={parentIndexByName}
            planetPositionsRef={planetPositionsRef}
            groupsRef={groupsRef}
            onSelectEntity={onSelectEntity}
            collisionStateRef={labelCollisionRef}
            labelRegistryRef={labelRegistryRef}
            revealAlpha={revealAlpha}
            satelliteLayout={satelliteLayout}
            systemFocusMode={systemFocusMode}
            surfaceSlot={entity.id === activeItemId ? activeSurfaceSlot : undefined}
          />
        </Suspense>
        </AssetBoundary>
      ))}
    </group>
  )
}

/** Local moon / Charon path; opacity fades as the camera nears the orbiting mesh (NASA Eyes). */
/** Nametag HTML: chữ to khi camera xa, mờ khi zoom sát (NASA Eyes). */
function ShowcaseEntityNametag({
  anchorRef,
  label,
  active,
  activeItemId,
  onSelect,
  meshLift,
  visualOpacity = 1,
  occluderPosition,
  occluderRadius = 0,
  collisionStateRef,
  labelRegistryRef,
}: {
  anchorRef: React.RefObject<THREE.Group | null>
  label: string
  active: boolean
  activeItemId?: string | null
  onSelect?: () => void
  /** Đặt Html cao hơn tâm mesh (đơn vị scene). */
  meshLift: number
  visualOpacity?: number
  occluderPosition?: THREE.Vector3 | null
  occluderRadius?: number
  collisionStateRef: React.MutableRefObject<{ points: Array<{ x: number; y: number }> }>
  labelRegistryRef: React.MutableRefObject<LabelRegistry>
}) {
  const divRef = useRef<HTMLDivElement | null>(null)
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const wpRef = useRef(new THREE.Vector3())
  const ndcRef = useRef(new THREE.Vector3())
  const camToLabelRef = useRef(new THREE.Vector3())
  const camToOccRef = useRef(new THREE.Vector3())
  const dirRef = useRef(new THREE.Vector3())

  function isOccludedBySphere(
    cam: THREE.Vector3,
    labelPos: THREE.Vector3,
    sphereCenter: THREE.Vector3,
    sphereRadius: number,
  ): boolean {
    const r = Math.max(0, sphereRadius)
    if (r <= 1e-6) return false
    const camToLabel = camToLabelRef.current.subVectors(labelPos, cam)
    const labelDist = camToLabel.length()
    if (!Number.isFinite(labelDist) || labelDist <= 1e-6) return false
    const dir = dirRef.current.copy(camToLabel).multiplyScalar(1 / labelDist)
    const camToOcc = camToOccRef.current.subVectors(sphereCenter, cam)
    const t = camToOcc.dot(dir)
    if (t <= 0 || t >= labelDist) return false
    const closestSq = camToOcc.lengthSq() - t * t
    return closestSq <= r * r
  }

  const latest = useRef({ active, activeItemId, meshLift, visualOpacity, occluderPosition, occluderRadius })
  latest.current = { active, activeItemId, meshLift, visualOpacity, occluderPosition, occluderRadius }

  useEffect(() => {
    const key = {}
    const registry = labelRegistryRef.current
    registry.set(key, (ctx) => {
    const { active, activeItemId, meshLift, visualOpacity, occluderPosition, occluderRadius } = latest.current
    const camera = ctx.camera
    const g = anchorRef.current
    const div = divRef.current
    const wrapper = wrapperRef.current
    if (!g || !div || !wrapper) return
    const wp = wpRef.current
    g.getWorldPosition(wp)
    if (!active && !ctx.frustum.containsPoint(wp)) {
      wrapper.style.display = 'none'
      return
    }
    const d = camera.position.distanceTo(wp)
    const r = Math.max(0.12, meshLift / 1.58)
    const nearHideStart = Math.max(0.6, r * 1.15)
    const nearHideEnd = Math.max(nearHideStart + 0.01, r * 2.4)
    const farFadeStart = 260
    const farFadeEnd = 1200
    const nearK =
      d <= nearHideStart ? 0 : d >= nearHideEnd ? 1 : THREE.MathUtils.smoothstep(d, nearHideStart, nearHideEnd)
    const farK =
      d <= farFadeStart ? 1 : d >= farFadeEnd ? 0 : 1 - THREE.MathUtils.smoothstep(d, farFadeStart, farFadeEnd)
    const labelK = nearK * farK
    const base = active ? 1 : activeItemId ? 0.76 : 0.9
    const ndc = ndcRef.current.copy(wp).project(camera)
    const sx = (ndc.x * 0.5 + 0.5) * ctx.width
    const sy = (-ndc.y * 0.5 + 0.5) * ctx.height
    const collisionRadius = 24
    const applyCollisionCull = true
    const collisionHidden =
      !active &&
      applyCollisionCull &&
      collisionStateRef.current.points.some((p) => {
        const dx = p.x - sx
        const dy = p.y - sy
        return dx * dx + dy * dy < collisionRadius * collisionRadius
      })
    collisionStateRef.current.points.push({ x: sx, y: sy })
    const opacity = THREE.MathUtils.clamp(base * labelK * visualOpacity, 0, 1)
    const occluded =
      Boolean(occluderPosition) &&
      isOccludedBySphere(camera.position, wp, occluderPosition as THREE.Vector3, occluderRadius)
    const hidden = collisionHidden || occluded
    wrapper.style.opacity = hidden ? '0' : String(opacity)
    wrapper.style.display = hidden ? 'none' : ''
    div.style.fontSize = active ? '12px' : '11px'
    div.style.setProperty('--dot-display', active ? 'none' : 'inline-flex')
    })
    return () => {
      registry.delete(key)
    }
  }, [anchorRef, collisionStateRef, labelRegistryRef])
  return (
    <Html position={[0, meshLift, 0]} center>
      <div ref={wrapperRef}>
      <div
        ref={divRef}
        role={onSelect ? 'button' : undefined}
        onClick={onSelect ? (e) => { e.stopPropagation(); onSelect() } : undefined}
        onPointerDown={(e) => e.stopPropagation()}
        title={onSelect ? `Xem ${label}` : undefined}
        className={`select-none whitespace-nowrap font-normal uppercase tracking-[0.12em] inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 ${onSelect ? 'pointer-events-auto cursor-pointer transition-colors hover:bg-white/10' : 'pointer-events-none'}`}
        style={{
          fontSize: 11,
          letterSpacing: '0.12em',
          color: active ? '#f8fafc' : 'rgba(248,250,252,0.95)',
          textShadow:
            '0 0 6px rgba(0,0,0,1), 0 0 12px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)',
        }}
      >
        <span
          aria-hidden
          style={{
            display: 'var(--dot-display, inline-flex)',
            width: 5,
            height: 5,
            borderRadius: '9999px',
            border: '1px solid rgba(255,255,255,0.65)',
            boxSizing: 'border-box',
          }}
        />
        <span>{label}</span>
      </div>
      </div>
    </Html>
  )
}

function FadedLocalEllipticOrbit({
  entity,
  getAnchor,
  parentSceneRadius,
  orbitDistanceScaleAu,
  baseOpacity,
  satelliteLayout,
}: {
  entity: ShowcaseOrbitEntity
  getAnchor: () => THREE.Vector3 | null
  parentSceneRadius: number
  orbitDistanceScaleAu: number
  baseOpacity: number
  satelliteLayout?: Map<string, SatelliteOrbitLayout>
}) {
  const { camera } = useThree()
  const matRef = useRef<THREE.LineBasicMaterial>(null)
  const lineRef = useRef<THREE.LineLoop>(null)
  const approxRadius = satelliteOrbitDisplayRadius(entity, satelliteLayout)
  const segs = Math.max(96, Math.min(260, Math.round(approxRadius * 60)))
  // Hình quỹ đạo trong hệ toạ độ của thiên thể mẹ chỉ phụ thuộc phần tử quỹ đạo → dựng một lần;
  // mỗi khung chỉ dời cả đường theo vị trí mẹ (trước đây giải lại Kepler + cấp phát buffer mỗi khung).
  const geometry = useMemo(() => {
    const positions = new Float32Array((segs + 1) * 3)
    const lp = new THREE.Vector3()
    const ay = new THREE.Vector3(0, 1, 0)
    const ax = new THREE.Vector3(1, 0, 0)
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI * 2
      solveKeplerLocalOrbitPosition(entity, orbitDistanceScaleAu, t, lp, ay, ax, satelliteLayout)
      positions[i * 3] = lp.x
      positions[i * 3 + 1] = lp.y
      positions[i * 3 + 2] = lp.z
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.computeBoundingSphere()
    return g
  }, [entity, orbitDistanceScaleAu, satelliteLayout, segs])
  useEffect(() => () => geometry.dispose(), [geometry])
  const parentR = Math.max(0.2, parentSceneRadius)
  useFrame(() => {
    const mat = matRef.current
    const line = lineRef.current
    const c = getAnchor()
    if (!line || !c) return
    line.position.copy(c)
    if (mat) {
      const d = camera.position.distanceTo(c)
      // Local orbit around parent (moon system):
      // - fade IN when zooming toward parent
      // - keep visible around focus range
      // - fade OUT only when too close and line merges with planet body
      const fadeInStart = parentR * 80
      const fadeInEnd = parentR * 10
      const fadeOutStart = parentR * 2
      const fadeOutEnd = parentR * 0.5
      let k = 1
      if (d > fadeInStart || d < fadeOutEnd) k = 0
      else if (d < fadeOutStart) k = THREE.MathUtils.smoothstep(d, fadeOutEnd, fadeOutStart)
      else if (d > fadeInEnd) k = 1 - THREE.MathUtils.smoothstep(d, fadeInEnd, fadeInStart)
      mat.opacity = baseOpacity * THREE.MathUtils.clamp(k, 0, 1)
    }
  })
  return (
    <lineLoop ref={lineRef} geometry={geometry} raycast={() => null}>
      <lineBasicMaterial ref={matRef} color={entity.orbitColor} transparent opacity={baseOpacity} depthWrite={false} />
    </lineLoop>
  )
}

/** Chấm 2D + vòng (NASA Eyes) — dùng cho vệ tinh khi focus hệ hành tinh. */
function ShowcaseEntityMarker({
  entity,
  active,
  onSelect,
}: {
  entity: ShowcaseOrbitEntity
  active: boolean
  onSelect?: () => void
}) {
  const { camera } = useThree()
  const scaleRef = useRef<THREE.Group>(null)
  const worldPos = useRef(new THREE.Vector3())
  const orbitColor = entity.orbitColor || entity.color || '#94a3b8'
  const inner = active ? 0.38 : 0.34
  const outer = active ? 0.58 : 0.52

  useFrame(() => {
    if (!scaleRef.current) return
    scaleRef.current.getWorldPosition(worldPos.current)
    const d = camera.position.distanceTo(worldPos.current)
    const s = THREE.MathUtils.clamp(d * 0.0055, 0.028, 0.095)
    scaleRef.current.scale.setScalar(s)
  })

  return (
    <group ref={scaleRef}>
    <Billboard>
      <mesh
        onClick={
          onSelect
            ? (e) => {
                e.stopPropagation()
                onSelect()
              }
            : undefined
        }
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <ringGeometry args={[inner, outer, 48]} />
        <meshBasicMaterial
          color={orbitColor}
          side={THREE.DoubleSide}
          transparent
          opacity={active ? 0.98 : 0.82}
          depthWrite={false}
        />
      </mesh>
      <mesh
        onClick={
          onSelect
            ? (e) => {
                e.stopPropagation()
                onSelect()
              }
            : undefined
        }
      >
        <circleGeometry args={[0.55, 32]} />
        <meshBasicMaterial color={orbitColor} transparent opacity={0.03} depthWrite={false} />
      </mesh>
    </Billboard>
    </group>
  )
}

function ShowcaseEntityRow({
  entity,
  tier,
  showLabel,
  orbitDistanceScaleAu,
  activeItemId,
  selectedPlanetName,
  parentIndexByName,
  planetPositionsRef,
  groupsRef,
  onSelectEntity,
  collisionStateRef,
  labelRegistryRef,
  revealAlpha,
  satelliteLayout,
  systemFocusMode = false,
  surfaceSlot,
}: {
  surfaceSlot?: (radius: number) => React.ReactNode
  entity: ShowcaseOrbitEntity
  tier: EntityLodTier
  showLabel: boolean
  orbitDistanceScaleAu: number
  satelliteLayout?: Map<string, SatelliteOrbitLayout>
  activeItemId?: string | null
  selectedPlanetName: string | null
  parentIndexByName: Map<string, number>
  planetPositionsRef: React.MutableRefObject<THREE.Vector3[]>
  groupsRef: React.MutableRefObject<Map<string, THREE.Group>>
  onSelectEntity?: (id: string) => void
  collisionStateRef: React.MutableRefObject<{ points: Array<{ x: number; y: number }> }>
  labelRegistryRef: React.MutableRefObject<LabelRegistry>
  revealAlpha: number
  systemFocusMode?: boolean
}) {
  const bodyWorldScratch = useRef(new THREE.Vector3())
  const active = activeItemId === entity.id
  const parentPlanetResolved = resolveShowcaseOrbitParentPlanetName(entity)
  const parentIndex = parentPlanetResolved ? parentIndexByName.get(parentPlanetResolved) : undefined
  const parentPos = parentIndex != null ? planetPositionsRef.current[parentIndex] : null
  const showcaseParentPos =
    entity.parentShowcaseEntityId != null
      ? groupsRef.current.get(entity.parentShowcaseEntityId)?.position
      : null
  const isChildOfFocusPlanet = Boolean(
    selectedPlanetName && parentPlanetResolved === selectedPlanetName,
  )
  const parentShowcaseId = String(entity.parentShowcaseEntityId || entity.parentId || '').trim()
  const isChildOfActive = Boolean(activeItemId && parentShowcaseId === activeItemId)
  /** Entity đang chọn + parent planet: mesh 3D; anh em cùng hệ: chấm 2D trên quỹ đạo. */
  const useMarkerBody =
    systemFocusMode && (isChildOfFocusPlanet || isChildOfActive) && !active
  const showSatelliteOrbit =
    Boolean(parentPos) &&
    Boolean(selectedPlanetName) &&
    parentPlanetResolved === selectedPlanetName
  const showCharonOrbit =
    Boolean(showcaseParentPos) &&
    entity.parentShowcaseEntityId != null &&
    (systemFocusMode
      ? activeItemId === entity.parentShowcaseEntityId
      : activeItemId === entity.id)

  const helioOrbitRadius = heliocentricOrbitDisplayRadius(entity, orbitDistanceScaleAu)
  const helioOrbitPeriod =
    entity.orbitalElements?.periodDays || entity.periodDays || entity.period
  const isHeliocentricBody =
    !resolveShowcaseOrbitParentPlanetName(entity) && !entity.parentShowcaseEntityId
  /**
   * Vật nhật tâm có phần tử JPL: vẽ đúng elip Kepler mà vị trí đang dùng (trước đây vẽ conic
   * xấp xỉ từ distance/e/i/Ω → vật không nằm trên đường quỹ đạo của chính nó).
   */
  const helioKeplerPositions = useMemo(() => {
    if (!isHeliocentricBody || entity.parentId) return undefined
    if (!(entity.orbitSource === 'jpl-horizons' && hasUsableOrbitalElements(entity.orbitalElements))) return undefined
    const e = Math.max(0, Math.min(0.98, Number(entity.orbitalElements?.e || 0)))
    const segs = e > 0.5 ? 512 : 256
    const out = new Float32Array((segs + 1) * 3)
    const p = new THREE.Vector3()
    const ay = new THREE.Vector3(0, 1, 0)
    const ax = new THREE.Vector3(1, 0, 0)
    const m0 = Number(entity.orbitalElements?.m || entity.phaseDeg || 0)
    for (let i = 0; i <= segs; i++) {
      // Lấy mẫu đều theo dị thường tâm sai E (mịn ở cận điểm của sao chổi) rồi đổi sang M.
      const E = (i / segs) * Math.PI * 2
      const M = E - e * Math.sin(E)
      solveKeplerLocalOrbitPosition(entity, orbitDistanceScaleAu, M - THREE.MathUtils.degToRad(m0), p, ay, ax)
      out[i * 3] = p.x
      out[i * 3 + 1] = p.y
      out[i * 3 + 2] = p.z
    }
    return out
  }, [isHeliocentricBody, entity, orbitDistanceScaleAu])
  const heliocentricProximityFade: OrbitProximityFade | undefined =
    isHeliocentricBody && activeItemId === entity.id
      ? {
          getWorldPosition: () => {
            const g = groupsRef.current.get(entity.id)
            if (!g) return null
            return g.getWorldPosition(bodyWorldScratch.current)
          },
          near: Math.max(2.0, helioOrbitRadius * 0.7),
          far: Math.max(6.5, helioOrbitRadius * 3),
        }
      : undefined

  const anchorRef = useRef<THREE.Group | null>(null)
  const storyTourActive = useShowcaseStore((s) => s.storyTourActive)
  const isSatelliteAroundPlanet = Boolean(parentPlanetResolved)
  const hasModel = showcaseEntityHasModel(entity)
  const useProportionalChildSize =
    systemFocusMode && active && isSatelliteAroundPlanet && !hasModel
  const bodySceneSize =
    active && hasModel
      ? resolveCraftModelBodySceneSize(entity)
      : useProportionalChildSize
        ? resolveSatelliteBodySceneSize(entity, parentPlanetResolved!)
        : resolveShowcaseEntityBodySceneSize(entity, orbitDistanceScaleAu)
  const meshR = useProportionalChildSize
    ? resolveSatelliteMeshRadius(entity, parentPlanetResolved!)
    : resolveShowcaseEntityMeshRadius({ ...entity, size: bodySceneSize }, orbitDistanceScaleAu)
  const hideOrbitForTourModelCloseup = storyTourActive && active && hasModel
  const nametagLift = meshR * 1.58
  const rowRevealAlpha = !selectedPlanetName && parentPlanetResolved ? revealAlpha : 1
  const parentSceneRadius =
    parentIndex != null ? Math.max(0.2, planetsData[parentIndex]?.radius ?? 0.75) : 0.75
  const nametagOccluderPosition = parentPos ?? null
  const nametagOccluderRadius = parentPos ? parentSceneRadius : 0

  return (
    <group>
      {!showLabel ? null : isHeliocentricBody ? (
            <OrbitPath
              data={{
                name: entity.name,
                nameVi: entityLabelVi(entity.name),
                explorerBlurb: '',
                texture: '',
                radius: 0.01,
                distance: helioOrbitRadius,
                period: helioOrbitPeriod,
                spinPeriod: entity.period,
                orbitColor: entity.orbitColor,
                orbitEccentricity: entity.orbitEccentricity ?? 0.05,
                orbitInclinationDeg: entity.inclinationDeg ?? 0,
                orbitAscendingNodeDeg: entity.ascendingNodeDeg ?? 0,
              }}
              positions={helioKeplerPositions}
              highlighted={active}
              visible={!activeItemId || activeItemId === entity.id}
              interactive={false}
              proximityFade={heliocentricProximityFade}
            />
      ) : parentPos && showSatelliteOrbit && !hideOrbitForTourModelCloseup ? (
        <FadedLocalEllipticOrbit
          entity={entity}
          getAnchor={() => parentPos}
          parentSceneRadius={parentSceneRadius}
          orbitDistanceScaleAu={orbitDistanceScaleAu}
          baseOpacity={(systemFocusMode ? (active ? 0.88 : 0.52) : active ? 0.95 : 0.35) * rowRevealAlpha}
          satelliteLayout={satelliteLayout}
        />
      ) : showcaseParentPos && showCharonOrbit ? (
        <FadedLocalEllipticOrbit
          entity={entity}
          getAnchor={() => showcaseParentPos ?? null}
          parentSceneRadius={0.9}
          orbitDistanceScaleAu={orbitDistanceScaleAu}
          baseOpacity={active ? 0.95 : 0.35}
          satelliteLayout={satelliteLayout}
        />
      ) : null}
      <group
        ref={(node) => {
          anchorRef.current = node
          if (!node) groupsRef.current.delete(entity.id)
          else groupsRef.current.set(entity.id, node)
        }}
      >
        {useMarkerBody ? (
          <ShowcaseEntityMarker
            entity={entity}
            active={active}
            onSelect={() => onSelectEntity?.(entity.id)}
          />
        ) : (
          <ShowcaseEntityMesh
            entity={{ ...entity, size: bodySceneSize }}
            allowModel={tier === 'model'}
            active={active}
            visualOpacity={rowRevealAlpha}
            skipDistanceBasedScale={systemFocusMode && active && isSatelliteAroundPlanet}
            onSelect={() => onSelectEntity?.(entity.id)}
            surfaceSlot={surfaceSlot}
          />
        )}
        {showLabel ? (
        <ShowcaseEntityNametag
          anchorRef={anchorRef}
          label={entityLabelVi(entity.name).toLocaleUpperCase('vi')}
          active={active}
          activeItemId={activeItemId}
          meshLift={nametagLift}
          visualOpacity={rowRevealAlpha}
          occluderPosition={nametagOccluderPosition}
          occluderRadius={nametagOccluderRadius}
          collisionStateRef={collisionStateRef}
          labelRegistryRef={labelRegistryRef}
          onSelect={() => onSelectEntity?.(entity.id)}
        />
        ) : null}
      </group>
    </group>
  )
}
