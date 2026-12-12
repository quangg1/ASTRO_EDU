'use client'

import type { MeshProps } from '@react-three/fiber'
import { applyNoDataMapFill, noDataFillColor } from './noDataMapFill'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  getProceduralBodyGeometry,
  getProceduralBodyMaterial,
  guessSurfaceKind,
  isIrregularBody,
  seedFromId,
  type ProceduralBodySpec,
} from '@/features/content3d/showcase/lib/proceduralBody'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  globeScreenPx,
  hiLodDecision,
  loadGlobeTexture,
  type GlobeTextureVariant,
} from '@/features/content3d/earth/lib/planetTextureQuality'
import { resolveMediaUrl } from '@/lib/apiConfig'
import type { ShowcaseOrbitEntity } from '@/features/content3d/showcase/lib/showcaseEntities'
import { resolveShowcaseEntitySpinPeriod } from '@/features/content3d/showcase/lib/showcaseEntities'
import { isUsableShowcaseCloudMapUrl, resolveShowcaseDiffuseTextureUrl } from '@/features/content3d/showcase/lib/showcaseMediaUrl'

type TextureBundle = {
  map: THREE.Texture | null
  normalMap: THREE.Texture | null
  specularMap: THREE.Texture | null
  cloud: THREE.Texture | null
}

const emptyBundle: TextureBundle = { map: null, normalMap: null, specularMap: null, cloud: null }

function disposeBundle(b: TextureBundle) {
  b.map?.dispose()
  b.normalMap?.dispose()
  b.specularMap?.dispose()
  b.cloud?.dispose()
}

/** Cùng pipeline load diffuse như `ShowcaseEntityMesh` (studio / CDN). */
export function loadShowcaseDiffuseTexture(
  resolvedUrl: string,
  gl: THREE.WebGLRenderer,
  /** 'lo' = bản KTX2 thấp (khi xa); không có KTX2 thì luôn là JPG gốc. */
  variant: GlobeTextureVariant = 'hi',
): Promise<THREE.Texture | null> {
  return loadGlobeTexture(resolvedUrl, gl, variant)
}

export type ShowcaseDiffuseGlobeProps = {
  entity: ShowcaseOrbitEntity
  sphereRadius: number
  visualOpacity?: number
  /** Zoom scaling kiểu NASA Eyes — tắt cho Mars History (globe cố định). */
  skipDistanceBasedScale?: boolean
  /** Chỉ dùng khi không skip — boost nhẹ khi entity đang active */
  active?: boolean
  /** Tự quay quanh trục (giây/vòng); mặc định suy từ entity. */
  spinPeriod?: number
  spinTimeScale?: number
  meshProps?: Omit<MeshProps, 'children'>
  /**
   * Vật gắn lên bề mặt (marker địa danh…) — render trong nhóm tự quay nên bám đúng texture.
   * Nhận bán kính thực của quả cầu.
   */
  surfaceSlot?: (radius: number) => ReactNode
}

/**
 * Quả cầu diffuse + normal/spec/cloud như layer showcase orbit —
 * Mars History và entity sphere dùng chung để không nhân đôi loader/CMS.
 */
export function ShowcaseDiffuseGlobe({
  entity,
  sphereRadius,
  visualOpacity = 1,
  skipDistanceBasedScale = false,
  active = false,
  spinPeriod: spinPeriodProp,
  spinTimeScale = 1,
  meshProps,
  surfaceSlot,
}: ShowcaseDiffuseGlobeProps) {
  const { gl } = useThree()
  const rootRef = useRef<THREE.Group>(null)
  const spinRef = useRef<THREE.Group>(null)
  const worldPosRef = useRef(new THREE.Vector3())
  const spinPeriod = spinPeriodProp ?? resolveShowcaseEntitySpinPeriod(entity)
  const [bundle, setBundle] = useState<TextureBundle>(emptyBundle)
  /** Bản KTX2 độ phân giải cao của diffuse, chỉ giữ khi camera gần. */
  const [hiMap, setHiMap] = useState<THREE.Texture | null>(null)
  const lod = useRef({ url: '', loading: false, failed: false, tick: 0, alive: true })
  const tmpPos = useRef(new THREE.Vector3())
  const tmpScale = useRef(new THREE.Vector3())

  const diffuseKey = entity.remoteTextureUrl?.trim() || entity.texturePath || ''
  const normalKey = entity.remoteNormalMapUrl?.trim() || ''
  const specKey = entity.remoteSpecularMapUrl?.trim() || ''
  const cloudKeyRaw = entity.remoteCloudMapUrl?.trim() || ''

  useEffect(() => {
    let cancelled = false
    setBundle(emptyBundle)

    const diffuseResolved = resolveShowcaseDiffuseTextureUrl(entity) || ''
    const cloudKey = isUsableShowcaseCloudMapUrl(cloudKeyRaw, diffuseResolved || diffuseKey)
      ? cloudKeyRaw
      : ''

    void (async () => {
      const [map, normalMap, specularMap, cloud] = await Promise.all([
        diffuseResolved ? loadShowcaseDiffuseTexture(diffuseResolved, gl, 'lo') : Promise.resolve(null),
        normalKey ? loadShowcaseDiffuseTexture(resolveMediaUrl(normalKey), gl) : Promise.resolve(null),
        specKey ? loadShowcaseDiffuseTexture(resolveMediaUrl(specKey), gl) : Promise.resolve(null),
        cloudKey ? loadShowcaseDiffuseTexture(resolveMediaUrl(cloudKey), gl) : Promise.resolve(null),
      ])
      if (cancelled) {
        map?.dispose()
        normalMap?.dispose()
        specularMap?.dispose()
        cloud?.dispose()
        return
      }
      // Chỉ bản KTX2 mới có bản cao để đổi sang; JPG gốc thì giữ nguyên.
      lod.current = {
        ...lod.current,
        url: (map as THREE.CompressedTexture | null)?.isCompressedTexture ? diffuseResolved : '',
        loading: false,
        failed: false,
      }
      setBundle({ map, normalMap, specularMap, cloud })
    })()

    return () => {
      cancelled = true
      setBundle((prev) => {
        disposeBundle(prev)
        return emptyBundle
      })
    }
  }, [gl, diffuseKey, normalKey, specKey, cloudKeyRaw, entity.texturePath])

  const radius = sphereRadius
  const entityId = String(entity.id || '').trim()

  // Bản đồ NASA chỉ chụp được một phần (vệ tinh Sao Thiên Vương): lấp vùng đen "không có dữ liệu".
  const noDataFill = noDataFillColor(entityId, entity.texturePath, entity.remoteTextureUrl)
  const noDataRef = useCallback(
    (m: THREE.MeshPhongMaterial | null) => {
      if (!m || !noDataFill || m.userData.noDataFill === noDataFill) return
      m.userData.noDataFill = noDataFill
      applyNoDataMapFill(m, noDataFill, THREE.Color)
    },
    [noDataFill],
  )

  /**
   * Thiên thể sinh bằng thuật toán khi chưa có ảnh: vật không có ảnh thật thì dùng mãi (khối méo
   * nếu nhỏ), vật có ảnh thì dùng bản cầu làm "ảnh giữ chỗ" trong lúc tải.
   */
  const hasDiffuseSource = Boolean(resolveShowcaseDiffuseTextureUrl(entity))
  const procedural = useMemo(() => {
    if (entityId.startsWith('sc-')) return null
    const radiusKm = Number(entity.radiusKm)
    const spec: ProceduralBodySpec = {
      seed: seedFromId(entityId),
      kind: guessSurfaceKind(entityId, entity.name, { radiusKm }),
      irregular: !hasDiffuseSource && isIrregularBody(entityId, radiusKm),
    }
    return { geometry: getProceduralBodyGeometry(spec), material: getProceduralBodyMaterial(spec) }
  }, [entityId, entity.name, entity.radiusKm, hasDiffuseSource])
  const useProcedural =
    !bundle.map && !bundle.normalMap && !bundle.specularMap && visualOpacity >= 0.999
  const fallbackColor =
    entityId.startsWith('sc-')
      ? '#d7dbe7'
      : entityId.startsWith('comet-')
        ? '#7fbef0'
        : entityId.startsWith('moon-')
          ? '#9ca3af'
          : entityId.startsWith('asteroid-')
            ? '#5a4637'
            : entityId.startsWith('planet-')
              ? '#b48a5a'
              : entity.color

  useEffect(() => {
    lod.current.alive = true
    return () => {
      lod.current.alive = false
    }
  }, [])
  useEffect(() => () => hiMap?.dispose(), [hiMap])
  // Đổi diffuse thì bỏ bản cao cũ.
  useEffect(() => () => setHiMap(null), [diffuseKey, entity.texturePath])

  useFrame(({ camera }, delta) => {
    const spin = spinRef.current
    if (spin && spinPeriod > 0 && !active) {
      spin.rotation.y += delta * spinTimeScale * ((2 * Math.PI) / spinPeriod)
    }
    const L = lod.current
    const loTex = bundle.map
    if (L.url && loTex && rootRef.current && !L.loading && !L.failed && (++L.tick & 7) === 0) {
      rootRef.current.getWorldPosition(tmpPos.current)
      rootRef.current.getWorldScale(tmpScale.current)
      const px = globeScreenPx(gl, camera, tmpPos.current, radius * tmpScale.current.x)
      const loW = (loTex.image as { width?: number } | undefined)?.width ?? 2048
      const act = hiLodDecision(px, loW, hiMap !== null)
      if (act === 'drop') {
        setHiMap(null)
      } else if (act === 'load') {
        L.loading = true
        const url = L.url
        void loadShowcaseDiffuseTexture(url, gl, 'hi').then((t) => {
          L.loading = false
          if (!t) {
            L.failed = true
            return
          }
          if (L.alive && L.url === url) setHiMap(t)
          else t.dispose()
        })
      }
    }
    if (skipDistanceBasedScale) return
    const root = rootRef.current
    if (!root) return
    root.getWorldPosition(worldPosRef.current)
    const d = camera.position.distanceTo(worldPosRef.current)
    const near = Math.max(1.8, radius * 12)
    const far = Math.max(22, radius * 90)
    const t = THREE.MathUtils.smoothstep(d, near, far)
    const boostFar = active ? 2.4 : 2.1
    const scale = THREE.MathUtils.lerp(active ? 1.08 : 1, boostFar, t)
    root.scale.setScalar(scale)
  })

  return (
    <group ref={rootRef}>
      <group ref={spinRef}>
      {useProcedural && procedural ? (
        // Không có ảnh thật (hoặc đang tải): thiên thể sinh bằng thuật toán, có ánh sáng + hố.
        <mesh
          // key khác nhánh dưới: nếu React dùng lại cùng một mesh, R3F đặt lại `geometry` thành
          // BufferGeometry rỗng khi bỏ prop → quả cầu biến mất sau khi texture tải xong.
          key="procedural"
          {...meshProps}
          geometry={procedural.geometry}
          material={procedural.material}
          scale={[radius, radius, radius]}
        />
      ) : (
      <mesh key="textured" {...meshProps}>
        <sphereGeometry args={[radius, 96, 88]} />
        {bundle.map || bundle.normalMap || bundle.specularMap ? (
          <meshPhongMaterial
            ref={noDataRef}
            map={hiMap || bundle.map || undefined}
            normalMap={bundle.normalMap || undefined}
            specularMap={bundle.specularMap || undefined}
            color={bundle.map ? '#ffffff' : entity.color}
            specular={0xb8b8c8}
            shininess={24}
            emissive={bundle.map ? '#ffffff' : '#000000'}
            emissiveMap={hiMap || bundle.map || undefined}
            emissiveIntensity={bundle.map ? 0.38 : 0}
            transparent={visualOpacity < 0.999}
            opacity={visualOpacity}
            toneMapped
          />
        ) : (
          <meshBasicMaterial
            color={fallbackColor}
            transparent={visualOpacity < 0.999}
            opacity={visualOpacity}
            toneMapped={false}
          />
        )}
      </mesh>
      )}
      {bundle.cloud ? (
        <mesh scale={[1.012, 1.012, 1.012]}>
          <sphereGeometry args={[radius, 96, 88]} />
          <meshStandardMaterial
            map={bundle.cloud}
            transparent
            depthWrite={false}
            opacity={0.9 * visualOpacity}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ) : null}
      {surfaceSlot?.(radius)}
      </group>
    </group>
  )
}
