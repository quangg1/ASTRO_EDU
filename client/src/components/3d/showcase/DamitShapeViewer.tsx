'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  damitBodyToSceneMatrix,
  damitPoleScene,
  loadDamitGeometry,
  type DamitEntry,
} from '@/features/content3d/showcase/lib/damitShapes'
import { getProceduralBodyMaterial, seedFromId } from '@/features/content3d/showcase/lib/proceduralBody'

/** Thời gian một vòng quay khi tua nhanh (giây thực). */
export const DAMIT_VIEW_SECONDS_PER_TURN = 8

const JD_UNIX = 2440587.5

function SpinningShape({ entry, geometry }: { entry: DamitEntry; geometry: THREE.BufferGeometry }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const startJd = useRef(Date.now() / 86_400_000 + JD_UNIX)
  const t0 = useRef<number | null>(null)
  const material = useMemo(
    () => getProceduralBodyMaterial({ seed: seedFromId(`damit-${entry.number}`), kind: 'c-type', irregular: true, baseColor: '#8c8277' }),
    [entry.number],
  )
  const pole = useMemo(() => damitPoleScene(entry), [entry])
  const axisGeom = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints([pole.clone().multiplyScalar(-1.45), pole.clone().multiplyScalar(1.45)])
    return g
  }, [pole])
  useEffect(() => () => axisGeom.dispose(), [axisGeom])

  useFrame(({ clock }) => {
    if (t0.current == null) t0.current = clock.elapsedTime
    const elapsed = clock.elapsedTime - t0.current
    // Tua nhanh: một vòng / DAMIT_VIEW_SECONDS_PER_TURN giây, nhưng vẫn đúng trục + chiều quay thật.
    const jd = startJd.current + (elapsed / DAMIT_VIEW_SECONDS_PER_TURN) * (entry.periodHours / 24)
    const m = meshRef.current
    if (!m) return
    damitBodyToSceneMatrix(entry, jd, m.matrix)
    m.matrixWorldNeedsUpdate = true
  })

  return (
    <>
      <mesh ref={meshRef} geometry={geometry} material={material} matrixAutoUpdate={false} />
      <lineSegments geometry={axisGeom}>
        <lineBasicMaterial color="#67e8f9" transparent opacity={0.7} />
      </lineSegments>
    </>
  )
}

/**
 * Khung xem nhỏ: hình dạng thật (DAMIT) xoay quanh trục quay thật. Camera nhìn ngang mặt phẳng
 * hoàng đạo; ánh sáng từ một phía như Mặt Trời. Canvas riêng, chỉ tồn tại khi thẻ đang mở.
 */
export function DamitShapeViewer({ entry, className }: { entry: DamitEntry; className?: string }) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    setGeometry(null)
    setFailed(false)
    loadDamitGeometry(entry.number).then((g) => {
      if (!alive) return
      if (g) setGeometry(g)
      else setFailed(true)
    })
    return () => {
      alive = false
    }
  }, [entry.number])

  if (failed) return <div className={`${className ?? ''} flex items-center justify-center text-[11px] text-slate-500`}>Không tải được hình dạng.</div>
  return (
    <div className={className}>
      {geometry ? (
        <Canvas
          frameloop="always"
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.6, 3.4], fov: 35 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
          onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
        >
          <ambientLight intensity={0.18} />
          <directionalLight position={[4, 1.5, 2]} intensity={2.4} />
          <SpinningShape entry={entry} geometry={geometry} />
        </Canvas>
      ) : (
        <div className="flex h-full items-center justify-center text-[11px] text-slate-500">Đang tải hình dạng…</div>
      )}
    </div>
  )
}
