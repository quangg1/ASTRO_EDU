'use client'

import { AssetBoundary } from '@/components/3d/AssetBoundary'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Billboard, Html } from '@react-three/drei'
import { Suspense, useEffect, useRef, useMemo, useLayoutEffect, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { applyGlobeTextureQuality, useDistanceGlobeTexture } from '@/features/content3d/earth/lib/planetTextureQuality'
import { getStaticAssetUrl } from '@/lib/apiConfig'
import { sunData, type PlanetData } from '@/features/content3d/showcase/lib/solarSystemData'
import { computeOrbitalPosition } from '@/features/content3d/showcase/lib/solarOrbitMath'
import {
  isEphemerisPlanet,
  planetScenePosition,
  planetSpinAngleRad,
} from '@/features/content3d/showcase/lib/planetEphemeris'
import { getSimTimeMs } from '@/features/content3d/showcase/lib/simClock'
import { useShowcaseStore } from '@/features/content3d/showcase/public'
import { ShowcaseDiffuseGlobe } from '@/components/3d/showcase/ShowcaseDiffuseGlobe'
import type { ShowcaseOrbitEntity } from '@/features/content3d/showcase/lib/showcaseEntities'
import { planetUsesShowcaseCmsTextures } from '@/features/content3d/showcase/lib/showcaseMediaUrl'

export const SUN_SPIN_PERIOD = 25

/** Explore: từ khoảng cách này trở lên, hiện chấm/vòng 2D thay vì cầu texture (style NASA Eyes). */
const EXPLORE_LOD_TEXTURE_DISTANCE = 16
const EXPLORE_ICON_ANGULAR_SCALE = 0.024
const EXPLORE_ICON_SCALE_MIN = 0.4
const EXPLORE_ICON_SCALE_MAX = 2.6
/** Chấm planet xa khi focus hệ — cố định nhỏ, không phóng theo camera. */
const DISTANT_PLANET_ICON_MIN = 0.045
const DISTANT_PLANET_ICON_MAX = 0.14
/**
 * Toàn cảnh Hệ Mặt Trời: chấm hành tinh giữ cỡ ~7 px trên màn hình ở mọi khoảng cách (không bị kẹp
 * EXPLORE_ICON_SCALE_MAX — camera ở xa vài trăm đơn vị thì chấm thường chỉ còn 1–2 px, khó bấm).
 */
const OVERVIEW_ICON_ANGULAR_SCALE = 0.011
const OVERVIEW_ICON_SCALE_MAX = 80

type PlanetLabelCollisionEntry = {
  x: number
  y: number
  priority: number
  wrapper: HTMLDivElement
}
const PLANET_LABEL_COLLISION_STATE: { frame: number; placed: PlanetLabelCollisionEntry[] } = {
  frame: -1,
  placed: [],
}

function labelFadeFromCameraZoom(sunDist: number, isSelected: boolean): number {
  if (isSelected) return 1
  if (!Number.isFinite(sunDist) || sunDist < 2) return 1
  // NASA Eyes-like: keep label fully readable across normal zoom range,
  // only fade when camera is extremely far from solar center.
  if (sunDist <= 260) return 1
  if (sunDist >= 1200) return 0
  return 1 - THREE.MathUtils.smoothstep(sunDist, 260, 1200)
}

export function useMeshRaycastEnabled(meshRef: React.RefObject<THREE.Mesh | null>, enabled: boolean) {
  const saved = useRef<THREE.Mesh['raycast'] | null>(null)
  useLayoutEffect(() => {
    let raf = 0
    let tries = 0
    const apply = () => {
      const m = meshRef.current
      if (!m && tries++ < 90) {
        raf = requestAnimationFrame(apply)
        return
      }
      if (!m) return
      if (!saved.current) saved.current = m.raycast
      m.raycast = enabled ? saved.current : () => {}
    }
    apply()
    return () => {
      cancelAnimationFrame(raf)
    }
  }, [enabled, meshRef])
}

type PlanetRenderProfile = {
  roughness: number
  metalness: number
  bumpScale: number
  atmosphereColor: string | null
  atmosphereScale: number
  atmosphereOpacity: number
}

export function getPlanetRenderProfile(name: string): PlanetRenderProfile {
  switch (name) {
    case 'Mercury':
      return {
        roughness: 0.9,
        metalness: 0.03,
        bumpScale: 0.2,
        atmosphereColor: null,
        atmosphereScale: 1.02,
        atmosphereOpacity: 0,
      }
    case 'Venus':
      return {
        roughness: 0.78,
        metalness: 0.03,
        bumpScale: 0.12,
        atmosphereColor: '#ffcc88',
        atmosphereScale: 1.045,
        atmosphereOpacity: 0.17,
      }
    case 'Earth':
      return {
        roughness: 0.7,
        metalness: 0.05,
        bumpScale: 0.1,
        atmosphereColor: '#66ccff',
        atmosphereScale: 1.05,
        atmosphereOpacity: 0.2,
      }
    case 'Mars':
      return {
        roughness: 0.82,
        metalness: 0.03,
        bumpScale: 0.16,
        atmosphereColor: '#f7a07b',
        atmosphereScale: 1.035,
        atmosphereOpacity: 0.08,
      }
    default:
      return {
        roughness: 0.76,
        metalness: 0.04,
        bumpScale: 0.11,
        atmosphereColor: '#9cc9ff',
        atmosphereScale: 1.03,
        atmosphereOpacity: 0.06,
      }
  }
}

export function PlanetLabel({
  name,
  radius,
  visible = true,
  interactive = true,
  compact = false,
  distanceFactor,
  opacity = 1,
  position: labelPosition,
  /** HUD kiểu NASA Eyes — chữ HOA, viền, tương phản cao. */
  nasaHud = false,
  /** Đặt nhãn cách điểm neo N px sang phải, canh giữa theo chiều dọc (neo đặt ở tâm chấm hành tinh). */
  hudOffsetPx,
  onSelect,
}: {
  name: string
  radius: number
  visible?: boolean
  interactive?: boolean
  compact?: boolean
  /** Mặc định: compact 5.5, full 20. */
  distanceFactor?: number
  opacity?: number
  /** Vị tré local; mặc định cạnh tâm cầu. */
  position?: [number, number, number]
  nasaHud?: boolean
  hudOffsetPx?: number
  onSelect?: () => void
}) {
  if (!visible) return null
  // NASA HUD labels must stay screen-size constant (no zoom scaling).
  const df = nasaHud ? undefined : distanceFactor ?? (compact ? 5.5 : 20)
  const pos: [number, number, number] = labelPosition ?? [radius * 1.55, radius * 0.14, 0]
  const display = nasaHud ? name.toUpperCase() : name
  const defaultCls = compact
    ? 'select-none whitespace-nowrap rounded-md px-1.5 py-0.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white'
    : 'select-none whitespace-nowrap rounded-md px-2 py-1 text-[34px] font-extrabold uppercase tracking-[0.14em] text-white'
  const nasaCls =
    'select-none whitespace-nowrap text-[16px] font-medium uppercase tracking-[0.16em] text-white'
  const { camera, size } = useThree()
  const anchorRef = useRef<THREE.Group>(null)
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const wpRef = useRef(new THREE.Vector3())
  const ndcRef = useRef(new THREE.Vector3())
  const stableVisibleRef = useRef(true)
  const blockedFramesRef = useRef(0)
  const freeFramesRef = useRef(0)
  useFrame(({ clock }) => {
    if (!nasaHud) return
    const wrapper = wrapperRef.current
    const anchor = anchorRef.current
    if (!wrapper || !anchor) return
    const frame = Math.floor(clock.elapsedTime * 60)
    if (PLANET_LABEL_COLLISION_STATE.frame !== frame) {
      PLANET_LABEL_COLLISION_STATE.frame = frame
      PLANET_LABEL_COLLISION_STATE.placed = []
    }
    const wp = wpRef.current
    anchor.getWorldPosition(wp)
    const ndc = ndcRef.current.copy(wp).project(camera)
    const sx = (ndc.x * 0.5 + 0.5) * size.width
    const sy = (-ndc.y * 0.5 + 0.5) * size.height
    const minGapX = 28
    const minGapY = 17
    const priority = Math.max(1, radius)
    const colliding = PLANET_LABEL_COLLISION_STATE.placed.find(
      (p) => Math.abs(p.x - sx) < minGapX && Math.abs(p.y - sy) < minGapY,
    )
    let shouldShow = true
    if (!colliding) {
      PLANET_LABEL_COLLISION_STATE.placed.push({ x: sx, y: sy, priority, wrapper })
    } else if (priority > colliding.priority) {
      colliding.wrapper.style.opacity = '0'
      colliding.wrapper.style.display = 'none'
      colliding.x = sx
      colliding.y = sy
      colliding.priority = priority
      colliding.wrapper = wrapper
    } else {
      shouldShow = false
    }

    // Hysteresis to avoid flicker around overlap thresholds.
    if (shouldShow) {
      freeFramesRef.current += 1
      blockedFramesRef.current = 0
      if (!stableVisibleRef.current && freeFramesRef.current >= 4) {
        stableVisibleRef.current = true
      }
    } else {
      blockedFramesRef.current += 1
      freeFramesRef.current = 0
      if (stableVisibleRef.current && blockedFramesRef.current >= 3) {
        stableVisibleRef.current = false
      }
    }
    wrapper.style.opacity = stableVisibleRef.current ? String(opacity) : '0'
    wrapper.style.display = stableVisibleRef.current ? '' : 'none'
  })
  return (
    <group ref={anchorRef} position={pos}>
      <Html
        distanceFactor={df}
        style={{ opacity, pointerEvents: interactive ? 'auto' : 'none', cursor: interactive ? 'pointer' : undefined }}
      >
        <div
          ref={wrapperRef}
          className={nasaHud ? nasaCls : defaultCls}
          style={{
            opacity: 1,
            transform: hudOffsetPx != null ? `translate(${hudOffsetPx}px, -50%)` : undefined,
            textShadow: nasaHud
              ? '0 0 10px rgba(0,0,0,1), 0 0 18px rgba(0,0,0,0.92), 0 0 30px rgba(0,0,0,0.7)'
              : compact
                ? '0 0 6px rgba(0,0,0,0.65)'
                : '0 0 14px rgba(255,255,255,0.55), 0 0 28px rgba(255,255,255,0.25)',
            WebkitTextStroke: nasaHud ? '0.35px rgba(0,0,0,0.65)' : compact ? '0.35px rgba(0,0,0,0.5)' : '0.8px rgba(0,0,0,0.45)',
            background: nasaHud
              ? 'none'
              : compact
                ? 'rgba(0,0,0,0.45)'
                : 'rgba(0,0,0,0.12)',
            border: nasaHud ? 'none' : undefined,
            boxShadow: nasaHud ? 'none' : undefined,
          }}
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          onClick={
            interactive
              ? (e) => {
                  e.stopPropagation()
                  onSelect?.()
                }
              : undefined
          }
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    onSelect?.()
                  }
                }
              : undefined
          }
          onPointerEnter={interactive ? () => { document.body.style.cursor = 'pointer' } : undefined}
          onPointerLeave={interactive ? () => { document.body.style.cursor = 'auto' } : undefined}
        >
          {display}
        </div>
      </Html>
    </group>
  )
}

export function Sun({
  onSelect,
  interactive = true,
  spinTimeScale = 1,
  visible = true,
  radiusScale = 1,
  /** NASA Eyes focus: chỉ chấm vàng nhỏ, không texture đầy đủ. */
  compactIcon = false,
}: {
  onSelect: () => void
  interactive?: boolean
  spinTimeScale?: number
  visible?: boolean
  radiusScale?: number
  compactIcon?: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const meshGlowRef = useRef<THREE.Mesh>(null)
  useMeshRaycastEnabled(meshRef, interactive)
  useMeshRaycastEnabled(meshGlowRef, interactive)
  const { gl } = useThree()
  const texture = useDistanceGlobeTexture(getStaticAssetUrl(sunData.texture), meshRef, sunData.radius * radiusScale, 'repeat')
  useFrame((_, delta) => {
    if (compactIcon || !groupRef.current) return
    const spinSpeed = (spinTimeScale * (2 * Math.PI)) / SUN_SPIN_PERIOD
    groupRef.current.rotation.y += delta * spinSpeed
  })
  if (compactIcon) {
    const r = 0.42 * radiusScale
    return (
      <group
        ref={groupRef}
        visible={visible}
        onClick={interactive ? (e) => { e.stopPropagation(); onSelect() } : undefined}
      >
        <mesh ref={meshGlowRef}>
          <sphereGeometry args={[r * 1.8, 16, 16]} />
          <meshBasicMaterial color="#ffd54f" transparent opacity={0.35} depthWrite={false} />
        </mesh>
        <mesh ref={meshRef}>
          <sphereGeometry args={[r, 16, 16]} />
          <meshBasicMaterial color="#ffca28" toneMapped={false} />
        </mesh>
      </group>
    )
  }
  return (
    <group
      ref={groupRef}
      visible={visible}
      onClick={interactive ? (e) => { e.stopPropagation(); onSelect() } : undefined}
    >
      <mesh ref={meshGlowRef}>
        <sphereGeometry args={[sunData.radius * radiusScale * 1.35, 32, 32]} />
        <meshBasicMaterial
          color="#ffeedd"
          transparent
          opacity={0.4}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>
      <mesh ref={meshRef}>
        <sphereGeometry args={[sunData.radius * radiusScale, 64, 64]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  )
}

type PlanetRingProps = {
  inner: number
  outer: number
  texturePath: string
  interactive?: boolean
}

/** Vòng lỗi texture thì chỉ ẩn vòng, hành tinh vẫn hiện. */
function PlanetRing(props: PlanetRingProps) {
  return (
    <AssetBoundary label={props.texturePath}>
      <PlanetRingImpl {...props} />
    </AssetBoundary>
  )
}

function PlanetRingImpl({
  inner,
  outer,
  texturePath,
  interactive = true,
}: PlanetRingProps) {
  const ringMeshRef = useRef<THREE.Mesh>(null)
  useMeshRaycastEnabled(ringMeshRef, interactive)
  const { gl } = useThree()
  const ringTex = useLoader(THREE.TextureLoader, texturePath) as THREE.Texture
  useLayoutEffect(() => {
    applyGlobeTextureQuality(ringTex, gl)
  }, [ringTex, gl])
  return (
    <mesh ref={ringMeshRef} rotation={[Math.PI / 2, 0, 0]}>
      <ringGeometry args={[inner, outer, 64]} />
      <meshBasicMaterial
        map={ringTex}
        transparent
        opacity={0.8}
        side={THREE.DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

function PlanetTexturedSphere({
  data,
  bodyScale,
  unlitTexture,
  profile,
  bodyMeshRef,
  interactive,
  handlePlanetPick,
  onHoverChange,
}: {
  data: PlanetData
  bodyScale: number
  unlitTexture: boolean
  profile: PlanetRenderProfile
  bodyMeshRef: RefObject<THREE.Mesh | null>
  interactive: boolean
  handlePlanetPick: () => void
  onHoverChange?: (hovered: boolean) => void
}) {
  const { gl } = useThree()
  const map = useDistanceGlobeTexture(getStaticAssetUrl(data.texture), bodyMeshRef, data.radius * bodyScale)

  return (
    <>
      <mesh
        ref={bodyMeshRef as unknown as RefObject<THREE.Mesh>}
        onClick={
          interactive
            ? (e) => {
                e.stopPropagation()
                handlePlanetPick()
              }
            : undefined
        }
        onPointerOver={interactive ? () => { document.body.style.cursor = 'pointer' } : undefined}
        onPointerOut={interactive ? () => { document.body.style.cursor = 'auto' } : undefined}
        onPointerEnter={interactive ? () => onHoverChange?.(true) : undefined}
        onPointerLeave={interactive ? () => onHoverChange?.(false) : undefined}
      >
        <sphereGeometry args={[data.radius * bodyScale, 96, 96]} />
        {unlitTexture ? (
          <meshBasicMaterial map={map} toneMapped={false} />
        ) : (
          <meshStandardMaterial
            map={map}
            bumpMap={map}
            bumpScale={profile.bumpScale}
            roughness={profile.roughness}
            metalness={profile.metalness}
            envMapIntensity={0.55}
          />
        )}
      </mesh>
      {!unlitTexture && profile.atmosphereColor && profile.atmosphereOpacity > 0 && (
        <mesh scale={[profile.atmosphereScale, profile.atmosphereScale, profile.atmosphereScale]}>
          <sphereGeometry args={[data.radius * bodyScale, 64, 64]} />
          <meshBasicMaterial
            color={profile.atmosphereColor}
            transparent
            opacity={profile.atmosphereOpacity}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
      {data.ringTexture ? (
        <PlanetRing
          inner={data.ringInner! * data.radius * bodyScale}
          outer={data.ringOuter! * data.radius * bodyScale}
          texturePath={getStaticAssetUrl(data.ringTexture)}
          interactive={interactive}
        />
      ) : null}
    </>
  )
}

function PlanetDefaultSphere({
  data,
  bodyScale,
  unlitTexture,
  profile,
  bodyMeshRef,
  interactive,
  handlePlanetPick,
  onHoverChange,
}: {
  data: PlanetData
  bodyScale: number
  unlitTexture: boolean
  profile: PlanetRenderProfile
  bodyMeshRef: RefObject<THREE.Mesh | null>
  interactive: boolean
  handlePlanetPick: () => void
  onHoverChange?: (hovered: boolean) => void
}) {
  const fallbackColor = data.orbitColor || '#b48a5a'
  const texturePath = String(data.texture || '').trim()

  if (!texturePath) {
    return (
      <>
        <mesh
          ref={bodyMeshRef as unknown as RefObject<THREE.Mesh>}
          onClick={
            interactive
              ? (e) => {
                  e.stopPropagation()
                  handlePlanetPick()
                }
              : undefined
          }
          onPointerOver={interactive ? () => { document.body.style.cursor = 'pointer' } : undefined}
          onPointerOut={interactive ? () => { document.body.style.cursor = 'auto' } : undefined}
          onPointerEnter={interactive ? () => onHoverChange?.(true) : undefined}
          onPointerLeave={interactive ? () => onHoverChange?.(false) : undefined}
        >
          <sphereGeometry args={[data.radius * bodyScale, 96, 96]} />
          <meshStandardMaterial color={fallbackColor} roughness={0.92} metalness={0.04} />
        </mesh>
        {!unlitTexture && profile.atmosphereColor && profile.atmosphereOpacity > 0 && (
          <mesh scale={[profile.atmosphereScale, profile.atmosphereScale, profile.atmosphereScale]}>
            <sphereGeometry args={[data.radius * bodyScale, 64, 64]} />
            <meshBasicMaterial
              color={profile.atmosphereColor}
              transparent
              opacity={profile.atmosphereOpacity}
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
        {data.ringTexture ? (
          <PlanetRing
            inner={data.ringInner! * data.radius * bodyScale}
            outer={data.ringOuter! * data.radius * bodyScale}
            texturePath={getStaticAssetUrl(data.ringTexture)}
            interactive={interactive}
          />
        ) : null}
      </>
    )
  }

  return (
    <PlanetTexturedSphere
      data={data}
      bodyScale={bodyScale}
      unlitTexture={unlitTexture}
      profile={profile}
      bodyMeshRef={bodyMeshRef}
      interactive={interactive}
      handlePlanetPick={handlePlanetPick}
      onHoverChange={onHoverChange}
    />
  )
}

export function Planet({
  data,
  index,
  positionRef,
  onSelect,
  onPlanetSelect,
  interactive = true,
  orbitTimeScale = 1,
  spinTimeScale = 1,
  visible = true,
  unlitTexture = false,
  orbitScale = 1,
  bodyScale = 1,
  showLabel = false,
  compactPlanetLabel = false,
  /** Khi bật: xa camera hiện chấm/vòng, gần mới thấy texture (Explore / showcase). */
  exploreStyleLod = false,
  /** Hành tinh đang chọn: luôn ưu tiên texture + nhãn rõ. */
  isSelected = false,
  /** Buộc chế độ chấm 2D (các planet ngoài hệ đang focus). */
  forceIconMode = false,
  /** Entity/parent đang focus — luôn mesh 3D, không LOD sang chấm. */
  forceFullBody = false,
  /** Hệ số nhỏ hơn cho chấm planet xa (NASA Eyes). */
  distantIconScale = 0.42,
  /** Toàn cảnh Hệ Mặt Trời: nhãn không mờ theo khoảng cách, chấm giữ cỡ cố định trên màn hình. */
  overviewHud = false,
  onHoverChange,
  showcaseOrbitEntity = null,
  surfaceSlot,
}: {
  data: PlanetData
  index: number
  positionRef: React.MutableRefObject<THREE.Vector3[]>
  onSelect: () => void
  onPlanetSelect?: (index: number | null) => void
  interactive?: boolean
  orbitTimeScale?: number
  spinTimeScale?: number
  visible?: boolean
  unlitTexture?: boolean
  orbitScale?: number
  bodyScale?: number
  showLabel?: boolean
  compactPlanetLabel?: boolean
  exploreStyleLod?: boolean
  isSelected?: boolean
  forceIconMode?: boolean
  forceFullBody?: boolean
  distantIconScale?: number
  overviewHud?: boolean
  onHoverChange?: (hovered: boolean) => void
  /** Merge orbit entity (planet-*) — khi có diffuse/normal/spec/cloud từ Studio thì thay texture `planetsData`. */
  showcaseOrbitEntity?: ShowcaseOrbitEntity | null
  /** Vật gắn lên bề mặt (marker địa danh) — nằm trong nhóm tự quay, nhận bán kính thật của quả cầu. */
  surfaceSlot?: (radius: number) => React.ReactNode
}) {
  const groupRef = useRef<THREE.Group>(null)
  const fullGroupRef = useRef<THREE.Group>(null)
  const iconGroupRef = useRef<THREE.Group>(null)
  const iconScaleRef = useRef<THREE.Group>(null)
  const spinRef = useRef<THREE.Group>(null)
  const bodyMeshRef = useRef<THREE.Mesh>(null)
  const iconHitRef = useRef<THREE.Mesh>(null)
  useMeshRaycastEnabled(bodyMeshRef, interactive)
  useMeshRaycastEnabled(iconHitRef, interactive)
  const ringMeshRef = useRef<THREE.Mesh>(null)
  useMeshRaycastEnabled(ringMeshRef, interactive)
  const { camera } = useThree()
  const hasCmsPlanetTextures = planetUsesShowcaseCmsTextures(showcaseOrbitEntity)
  const [iconMode, setIconMode] = useState(false)
  /**
   * Tải texture theo nhu cầu (kiểu NASA Eyes): hành tinh đang là biểu tượng xa thì chưa mount
   * thân có texture → không tải ảnh 8k từ CDN. Lần đầu cần hiện thân thì bật và giữ luôn.
   */
  const [bodyRequested, setBodyRequested] = useState(() => !exploreStyleLod || forceFullBody || isSelected)
  const bodyRequestedRef = useRef(bodyRequested)
  useEffect(() => {
    if ((forceFullBody || isSelected) && !bodyRequestedRef.current) {
      bodyRequestedRef.current = true
      setBodyRequested(true)
    }
  }, [forceFullBody, isSelected])
  const [labelOpacity, setLabelOpacity] = useState(1)
  const iconModeSyncRef = useRef(false)
  const lastLabelOpRef = useRef(1)
  const lastWorldPos = useRef(new THREE.Vector3())
  const handlePlanetPick = useMemo(
    () => () => {
      onSelect()
      onPlanetSelect?.(index)
    },
    [onSelect, onPlanetSelect, index],
  )
  const phaseOffset = useMemo(
    () => THREE.MathUtils.degToRad(data.orbitPhaseDeg ?? 0),
    [data.orbitPhaseDeg]
  )
  const angleRef = useRef(Math.random() * Math.PI * 2 + phaseOffset)
  const profile = useMemo(() => getPlanetRenderProfile(data.name), [data.name])
  const orbitColor = data.orbitColor || '#94a3b8'
  const iconRingArgs = useMemo((): [number, number, number] => {
    return forceIconMode ? [0.5, 0.78, 40] : [0.4, 0.58, 64]
  }, [forceIconMode])

  const ephemerisName = isEphemerisPlanet(data.name) ? data.name : null

  useFrame((_, delta) => {
    if (!groupRef.current) return
    if (ephemerisName) {
      // Vị trí + tự quay là hàm thuần của đồng hồ mô phỏng (ngày thật, astronomy-engine).
      const ms = getSimTimeMs()
      planetScenePosition(ephemerisName, ms, data.distance * orbitScale, groupRef.current.position)
      if (spinRef.current) spinRef.current.rotation.y = planetSpinAngleRad(ephemerisName, ms)
    } else {
      if (!isSelected) {
        const orbitSpeed = (orbitTimeScale * (2 * Math.PI)) / data.period
        angleRef.current += delta * orbitSpeed
        if (spinRef.current) {
          const spinSpeed = (spinTimeScale * (2 * Math.PI)) / data.spinPeriod
          spinRef.current.rotation.y += delta * spinSpeed
        }
      }
      computeOrbitalPosition(data, angleRef.current, orbitScale, groupRef.current.position)
    }
    if (positionRef.current[index]) positionRef.current[index].copy(groupRef.current.position)
    if (!exploreStyleLod) return

    lastWorldPos.current.setFromMatrixPosition(groupRef.current.matrixWorld)
    const dCam = camera.position.distanceTo(lastWorldPos.current)
    const useIcon =
      !forceFullBody && (forceIconMode || (!isSelected && dCam > EXPLORE_LOD_TEXTURE_DISTANCE))
    if (iconScaleRef.current) {
      const s = forceIconMode
        ? THREE.MathUtils.clamp(
            dCam * EXPLORE_ICON_ANGULAR_SCALE * distantIconScale * 0.1,
            DISTANT_PLANET_ICON_MIN,
            DISTANT_PLANET_ICON_MAX,
          )
        : Math.max(
            THREE.MathUtils.clamp(dCam * EXPLORE_ICON_ANGULAR_SCALE, EXPLORE_ICON_SCALE_MIN, EXPLORE_ICON_SCALE_MAX),
            overviewHud ? Math.min(dCam * OVERVIEW_ICON_ANGULAR_SCALE, OVERVIEW_ICON_SCALE_MAX) : 0,
          )
      iconScaleRef.current.scale.setScalar(s)
    }
    if (!useIcon && !bodyRequestedRef.current) {
      bodyRequestedRef.current = true
      setBodyRequested(true)
    }
    if (fullGroupRef.current) fullGroupRef.current.visible = !useIcon
    if (iconGroupRef.current) iconGroupRef.current.visible = useIcon
    if (iconModeSyncRef.current !== useIcon) {
      iconModeSyncRef.current = useIcon
      setIconMode(useIcon)
    }
    const sunD = useShowcaseStore.getState().cameraDistanceToSun
    const op = labelFadeFromCameraZoom(sunD, isSelected || overviewHud)
    if (Math.abs(op - lastLabelOpRef.current) > 0.04) {
      lastLabelOpRef.current = op
      setLabelOpacity(op)
    }
  })

  return (
    <group ref={groupRef} visible={visible}>
      <group ref={fullGroupRef} visible>
        <group ref={spinRef}>
          {!bodyRequested ? null : (
          <Suspense fallback={null}>
          {hasCmsPlanetTextures && showcaseOrbitEntity ? (
            <>
              <ShowcaseDiffuseGlobe
                entity={showcaseOrbitEntity}
                sphereRadius={Math.max(0.06, data.radius * bodyScale)}
                active={isSelected}
                skipDistanceBasedScale
                surfaceSlot={surfaceSlot}
                meshProps={{
                  ref: bodyMeshRef,
                  onClick: interactive
                    ? (e) => {
                        e.stopPropagation()
                        handlePlanetPick()
                      }
                    : undefined,
                  onPointerOver: interactive ? () => { document.body.style.cursor = 'pointer' } : undefined,
                  onPointerOut: interactive ? () => { document.body.style.cursor = 'auto' } : undefined,
                  onPointerEnter: interactive ? () => onHoverChange?.(true) : undefined,
                  onPointerLeave: interactive ? () => onHoverChange?.(false) : undefined,
                }}
              />
              {!unlitTexture && profile.atmosphereColor && profile.atmosphereOpacity > 0 ? (
                <mesh scale={[profile.atmosphereScale, profile.atmosphereScale, profile.atmosphereScale]}>
                  <sphereGeometry args={[data.radius * bodyScale, 64, 64]} />
                  <meshBasicMaterial
                    color={profile.atmosphereColor}
                    transparent
                    opacity={profile.atmosphereOpacity}
                    side={THREE.BackSide}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              ) : null}
              {data.ringTexture ? (
                <PlanetRing
                  inner={data.ringInner! * data.radius * bodyScale}
                  outer={data.ringOuter! * data.radius * bodyScale}
                  texturePath={getStaticAssetUrl(data.ringTexture)}
                  interactive={interactive}
                />
              ) : null}
            </>
          ) : (
            <PlanetDefaultSphere
              data={data}
              bodyScale={bodyScale}
              unlitTexture={unlitTexture}
              profile={profile}
              bodyMeshRef={bodyMeshRef}
              interactive={interactive}
              handlePlanetPick={handlePlanetPick}
              onHoverChange={onHoverChange}
            />
          )}
          </Suspense>
          )}
          {/* Quả cầu CMS tự có nhóm quay riêng (đã nhận surfaceSlot ở trên); quả cầu mặc định quay theo spinRef. */}
          {bodyRequested && !(hasCmsPlanetTextures && showcaseOrbitEntity) ? surfaceSlot?.(data.radius * bodyScale) : null}
        </group>
      </group>

      {exploreStyleLod && (
        <group ref={iconGroupRef} visible={false}>
          <group ref={iconScaleRef}>
            <Billboard>
              <mesh
                ref={ringMeshRef}
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation()
                        handlePlanetPick()
                      }
                    : undefined
                }
                onPointerOver={interactive ? () => { document.body.style.cursor = 'pointer' } : undefined}
                onPointerOut={interactive ? () => { document.body.style.cursor = 'auto' } : undefined}
                onPointerEnter={interactive ? () => onHoverChange?.(true) : undefined}
                onPointerLeave={interactive ? () => onHoverChange?.(false) : undefined}
              >
                <ringGeometry args={iconRingArgs} />
                <meshBasicMaterial
                  color={orbitColor}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={0.95}
                  depthWrite={false}
                />
              </mesh>
              <mesh
                ref={iconHitRef}
                renderOrder={1}
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation()
                        handlePlanetPick()
                      }
                    : undefined
                }
                onPointerOver={interactive ? () => { document.body.style.cursor = 'pointer' } : undefined}
                onPointerOut={interactive ? () => { document.body.style.cursor = 'auto' } : undefined}
                onPointerEnter={interactive ? () => onHoverChange?.(true) : undefined}
                onPointerLeave={interactive ? () => onHoverChange?.(false) : undefined}
              >
                <circleGeometry args={[1.0, 40]} />
                <meshBasicMaterial
                  color={orbitColor}
                  transparent
                  opacity={0.02}
                  depthWrite={false}
                />
              </mesh>
            </Billboard>
          </group>
        </group>
      )}

      {showLabel && (
        <PlanetLabel
          name={data.nameVi || data.name}
          radius={data.radius * bodyScale}
          visible
          nasaHud={exploreStyleLod}
          compact={exploreStyleLod ? false : compactPlanetLabel}
          distanceFactor={undefined}
          opacity={labelOpacity}
          position={
            exploreStyleLod && iconMode ? (overviewHud ? [0, 0, 0] : [0.85, 0, 0]) : undefined
          }
          hudOffsetPx={exploreStyleLod && iconMode && overviewHud ? 16 : undefined}
          interactive={interactive}
          onSelect={handlePlanetPick}
        />
      )}
    </group>
  )
}
