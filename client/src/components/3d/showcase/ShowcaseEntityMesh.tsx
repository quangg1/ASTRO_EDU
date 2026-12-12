'use client'

import type { ReactNode } from 'react'
import { getStaticAssetUrl, resolveMediaUrl } from '@/lib/apiConfig'
import { isResolvableShowcaseAssetUrl } from '@/features/content3d/showcase/lib/showcaseMediaUrl'
import type { ShowcaseOrbitEntity } from '@/features/content3d/showcase/lib/showcaseEntities'
import { ShowcaseDiffuseGlobe } from '@/components/3d/showcase/ShowcaseDiffuseGlobe'
import { ShowcaseModelEntityMesh } from '@/components/3d/showcase/ShowcaseModelEntityMesh'
import { ShowcaseGenericSpacecraft } from '@/components/3d/showcase/ShowcaseGenericSpacecraft'

export function ShowcaseEntityMesh({
  entity,
  active,
  allowModel = true,
  visualOpacity = 1,
  skipDistanceBasedScale = false,
  onSelect,
  surfaceSlot,
}: {
  entity: ShowcaseOrbitEntity
  active: boolean
  /** LOD: chỉ tải GLB khi true; ngược lại vẽ quả cầu nhẹ thay thế (không tải file model). */
  allowModel?: boolean
  visualOpacity?: number
  /** Giữ tỉ lệ mesh con/cha khi focus — không phóng theo camera. */
  skipDistanceBasedScale?: boolean
  onSelect?: () => void
  /** Marker địa danh… gắn lên bề mặt quả cầu (không áp dụng cho model GLB). */
  surfaceSlot?: (radius: number) => ReactNode
}) {
  const remoteModelRaw = entity.remoteModelUrl?.trim()
  if (allowModel && remoteModelRaw && isResolvableShowcaseAssetUrl(remoteModelRaw)) {
    return (
      <ShowcaseModelEntityMesh
        entity={entity}
        modelUrl={resolveMediaUrl(remoteModelRaw)}
        active={active}
        onSelect={onSelect}
      />
    )
  }

  if (allowModel && entity.modelPath) {
    return (
      <ShowcaseModelEntityMesh
        entity={entity}
        modelUrl={getStaticAssetUrl(entity.modelPath)}
        active={active}
        onSelect={onSelect}
      />
    )
  }

  const sphereRadius = Math.max(0.14, entity.size * 2.55)

  // Tàu vũ trụ chưa có model: tàu thăm dò chung thay vì quả cầu (nhìn gần trông như lỗi).
  if (String(entity.id || '').startsWith('sc-')) {
    return <ShowcaseGenericSpacecraft size={sphereRadius * 0.55} active={active} onSelect={onSelect} />
  }

  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.()
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <ShowcaseDiffuseGlobe
        entity={entity}
        sphereRadius={sphereRadius}
        visualOpacity={visualOpacity}
        active={active}
        skipDistanceBasedScale={skipDistanceBasedScale || active}
        surfaceSlot={surfaceSlot}
      />
    </group>
  )
}
