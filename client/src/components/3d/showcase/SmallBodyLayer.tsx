'use client'

import { isNearMajorBody } from './majorBodyScreenPoints'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  buildRadialKnots,
  loadSmallBodies,
  mapRadiusAuToScene,
  RADIAL_KNOTS,
  smallBodyDaysSinceEpoch,
  smallBodyOrbitPointAu,
  smallBodyPositionAu,
  type RadialKnots,
  type SmallBodyData,
} from '@/features/content3d/showcase/lib/smallBodies'
import { getSimTimeMs } from '@/features/content3d/showcase/lib/simClock'
import { isSmallBodyGroupVisible, useSmallBodyStore } from '@/features/content3d/showcase/stores/smallBodyStore'

/**
 * Hàng chục nghìn → hàng trăm nghìn vật thể nhỏ trong MỘT draw call (kiểu NASA Eyes).
 *
 * - Phần tử quỹ đạo nằm trong attribute; vertex shader giải phương trình Kepler theo thời gian
 *   mô phỏng (uniform uDays) → CPU không làm gì mỗi khung ngoài cập nhật 1 uniform.
 * - Khoảng cách AU được ánh xạ qua cùng hàm nội suy với quỹ đạo hành tinh (uKnotAu/uKnotScene).
 * - Click: tính vị trí trên CPU (cùng thuật toán) chỉ khi người dùng bấm, chọn điểm gần nhất
 *   trên màn hình trong bán kính vài pixel.
 */

const MAX_GROUPS = 8

const vertexShader = /* glsl */ `
  attribute vec4 aOrbit;   // a (AU), e, M0 (rad), n (rad/ngày)
  attribute vec3 aP;
  attribute vec3 aQ;
  attribute float aGroup;
  attribute float aIndex;

  uniform float uDays;
  uniform float uKnotAu[${RADIAL_KNOTS}];
  uniform float uKnotScene[${RADIAL_KNOTS}];
  uniform float uGroupOn[${MAX_GROUPS}];
  uniform vec3 uGroupColor[${MAX_GROUPS}];
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uHighlight;
  uniform float uDim;

  varying vec3 vColor;
  varying float vAlpha;

  const float PI = 3.141592653589793;
  const float TWO_PI = 6.283185307179586;

  float mapRadius(float r) {
    for (int k = 1; k < ${RADIAL_KNOTS}; k++) {
      if (r <= uKnotAu[k] || k == ${RADIAL_KNOTS - 1}) {
        float t = (r - uKnotAu[k - 1]) / max(1e-6, uKnotAu[k] - uKnotAu[k - 1]);
        return mix(uKnotScene[k - 1], uKnotScene[k], t);
      }
    }
    return r;
  }

  void main() {
    int g = int(aGroup + 0.5);
    if (uGroupOn[g] < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    float a = aOrbit.x;
    float e = aOrbit.y;
    float M = mod(aOrbit.z + aOrbit.w * uDays + PI, TWO_PI) - PI;
    float E = e < 0.8 ? M : (M < 0.0 ? -PI : PI);
    for (int k = 0; k < 12; k++) {
      E -= (E - e * sin(E) - M) / (1.0 - e * cos(E));
    }
    vec3 pos = a * ((cos(E) - e) * aP + sqrt(1.0 - e * e) * sin(E) * aQ);
    float r = length(pos);
    pos *= mapRadius(r) / max(r, 1e-6);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float hl = abs(aIndex - uHighlight) < 0.5 ? 1.0 : 0.0;
    // Gần camera thì to hơn một chút để thấy rõ từng vật khi bay vào vành đai.
    float near = clamp(40.0 / max(1.0, -mv.z), 1.0, 2.2);
    gl_PointSize = (uSize * near + hl * 7.0) * uPixelRatio;
    vColor = mix(uGroupColor[g], vec3(1.0), hl);
    vAlpha = mix(0.55 * uDim, 1.0, hl);
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.15, d));
  }
`

type PlanetKnotSource = ReadonlyArray<{ name: string; distance: number }>

/** Bán trục lớn thật (AU) của 8 hành tinh — nút của hàm ánh xạ khoảng cách. */
const PLANET_AU: Record<string, number> = {
  Mercury: 0.387098,
  Venus: 0.723332,
  Earth: 1.000001,
  Mars: 1.523679,
  Jupiter: 5.2026,
  Saturn: 9.5549,
  Uranus: 19.2184,
  Neptune: 30.1104,
}

export function SmallBodyLayer({ planets, dimmed = false }: { planets: PlanetKnotSource; dimmed?: boolean }) {
  const [data, setData] = useState<SmallBodyData | null>(null)
  const layerOn = useSmallBodyStore((s) => s.layerOn)
  const groupVisible = useSmallBodyStore((s) => s.groupVisible)
  const selectedIndex = useSmallBodyStore((s) => s.selectedIndex)
  const { gl, camera, size } = useThree()

  useEffect(() => {
    if (!layerOn || data) return
    let alive = true
    useSmallBodyStore.getState().setStatus('loading')
    loadSmallBodies()
      .then((d) => {
        if (!alive) return
        setData(d)
        useSmallBodyStore.getState().setStatus('ready')
      })
      .catch(() => alive && useSmallBodyStore.getState().setStatus('error'))
    return () => {
      alive = false
    }
  }, [layerOn, data])

  const knots: RadialKnots = useMemo(
    () =>
      buildRadialKnots(
        planets.map((p) => ({ au: PLANET_AU[p.name] ?? NaN, scene: p.distance })),
      ),
    [planets],
  )

  const geometry = useMemo(() => {
    if (!data) return null
    const g = new THREE.BufferGeometry()
    // `position` chỉ để three biết số đỉnh; vị trí thật tính trong shader.
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(data.count * 3), 3))
    g.setAttribute('aOrbit', new THREE.BufferAttribute(data.orbit, 4))
    g.setAttribute('aP', new THREE.BufferAttribute(data.p, 3))
    g.setAttribute('aQ', new THREE.BufferAttribute(data.q, 3))
    g.setAttribute('aGroup', new THREE.BufferAttribute(data.group, 1))
    const idx = new Float32Array(data.count)
    for (let k = 0; k < data.count; k++) idx[k] = k
    g.setAttribute('aIndex', new THREE.BufferAttribute(idx, 1))
    return g
  }, [data])
  useEffect(() => () => geometry?.dispose(), [geometry])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uDays: { value: 0 },
          uKnotAu: { value: Array.from({ length: RADIAL_KNOTS }, () => 0) },
          uKnotScene: { value: Array.from({ length: RADIAL_KNOTS }, () => 0) },
          uGroupOn: { value: Array.from({ length: MAX_GROUPS }, () => 1) },
          uGroupColor: { value: Array.from({ length: MAX_GROUPS }, () => new THREE.Color('#9aa4b2')) },
          uSize: { value: 2 },
          uPixelRatio: { value: 1 },
          uHighlight: { value: -1 },
          uDim: { value: 1 },
        },
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])

  // Đồng bộ uniform ít thay đổi (nút khoảng cách, nhóm, màu, vật được chọn).
  useEffect(() => {
    const u = material.uniforms
    u.uKnotAu.value = Array.from(knots.au)
    u.uKnotScene.value = Array.from(knots.scene)
  }, [material, knots])
  useEffect(() => {
    if (!data) return
    const u = material.uniforms
    data.meta.groups.forEach((gr, k) => {
      if (k >= MAX_GROUPS) return
      u.uGroupOn.value[k] = isSmallBodyGroupVisible(groupVisible, gr.id) ? 1 : 0
      ;(u.uGroupColor.value[k] as THREE.Color).set(gr.color)
    })
  }, [material, data, groupVisible])
  useEffect(() => {
    material.uniforms.uHighlight.value = selectedIndex ?? -1
  }, [material, selectedIndex])
  useEffect(() => {
    material.uniforms.uDim.value = dimmed ? 0.45 : 1
  }, [material, dimmed])

  useFrame(() => {
    if (!data) return
    material.uniforms.uDays.value = smallBodyDaysSinceEpoch(data.meta, getSimTimeMs())
    material.uniforms.uPixelRatio.value = gl.getPixelRatio()
  })

  // ---- Chọn bằng click (CPU, chỉ khi bấm) ------------------------------------------------
  const dataRef = useRef(data)
  dataRef.current = data
  const groupVisibleRef = useRef(groupVisible)
  groupVisibleRef.current = groupVisible
  const knotsRef = useRef(knots)
  knotsRef.current = knots
  useEffect(() => {
    if (!layerOn) return
    const el = gl.domElement
    let down: { x: number; y: number; t: number } | null = null
    const onDown = (ev: PointerEvent) => {
      down = { x: ev.clientX, y: ev.clientY, t: performance.now() }
    }
    const onUp = (ev: PointerEvent) => {
      const d0 = down
      down = null
      const d = dataRef.current
      if (!d0 || !d) return
      if (Math.hypot(ev.clientX - d0.x, ev.clientY - d0.y) > 5 || performance.now() - d0.t > 500) return
      const rect = el.getBoundingClientRect()
      // Bấm gần hành tinh / vệ tinh có nhãn → nhường cho thiên thể đó (không chọn nhầm tiểu hành tinh).
      if (isNearMajorBody(ev.clientX - rect.left, ev.clientY - rect.top)) return
      const hit = pickSmallBody(
        d,
        camera,
        knotsRef.current,
        groupVisibleRef.current,
        ev.clientX - rect.left,
        ev.clientY - rect.top,
        rect.width,
        rect.height,
      )
      if (hit != null) useSmallBodyStore.getState().select(hit)
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
    }
  }, [gl, camera, layerOn, size.width, size.height])

  if (!layerOn || !data || !geometry) return null
  return (
    <>
      <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} renderOrder={-1} />
      {selectedIndex != null && selectedIndex < data.count ? (
        <SelectedSmallBodyOrbit data={data} index={selectedIndex} knots={knots} />
      ) : null}
    </>
  )
}

/** Đường quỹ đạo của vật đang chọn (dựng một lần khi chọn). */
function SelectedSmallBodyOrbit({ data, index, knots }: { data: SmallBodyData; index: number; knots: RadialKnots }) {
  const geometry = useMemo(() => {
    const e = data.orbit[index * 4 + 1]
    const segs = e > 0.5 ? 720 : 360
    const pts = new Float32Array((segs + 1) * 3)
    const v = new THREE.Vector3()
    for (let s = 0; s <= segs; s++) {
      smallBodyOrbitPointAu(data, index, (s / segs) * Math.PI * 2, v)
      const r = v.length()
      v.multiplyScalar(mapRadiusAuToScene(knots, r) / Math.max(r, 1e-9))
      pts[s * 3] = v.x
      pts[s * 3 + 1] = v.y
      pts[s * 3 + 2] = v.z
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3))
    return g
  }, [data, index, knots])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineLoop geometry={geometry} raycast={() => null}>
      <lineBasicMaterial color="#ffffff" transparent opacity={0.7} depthWrite={false} />
    </lineLoop>
  )
}

const pickScratch = new THREE.Vector3()
const pickMatrix = new THREE.Matrix4()

/**
 * Tìm vật gần con trỏ nhất trên màn hình (≤ 8 px). Duyệt toàn bộ vật đang bật trên CPU —
 * ~113k lần giải Kepler, chỉ chạy khi click (vài chục ms), không chạy mỗi khung.
 */
export function pickSmallBody(
  d: SmallBodyData,
  camera: THREE.Camera,
  knots: RadialKnots,
  groupVisible: Record<string, boolean>,
  px: number,
  py: number,
  width: number,
  height: number,
  maxPx = 6,
): number | null {
  const days = smallBodyDaysSinceEpoch(d.meta, getSimTimeMs())
  camera.updateMatrixWorld()
  pickMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const m = pickMatrix.elements
  const groupOn = d.meta.groups.map((g) => isSmallBodyGroupVisible(groupVisible, g.id))
  let best = -1
  let bestD2 = maxPx * maxPx
  let bestDepth = Infinity
  for (let k = 0; k < d.count; k++) {
    if (!groupOn[d.group[k]]) continue
    smallBodyPositionAu(d, k, days, pickScratch)
    const r = pickScratch.length()
    const s = mapRadiusAuToScene(knots, r) / Math.max(r, 1e-9)
    const x = pickScratch.x * s
    const y = pickScratch.y * s
    const z = pickScratch.z * s
    const w = m[3] * x + m[7] * y + m[11] * z + m[15]
    if (w <= 0) continue
    const sx = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * width
    const sy = (1 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5 + 0.5)) * height
    const dx = sx - px
    const dy = sy - py
    const d2 = dx * dx + dy * dy
    // Gần con trỏ hơn thì thắng; bằng nhau thì vật gần camera hơn thắng.
    if (d2 < bestD2 - 1e-6 || (Math.abs(d2 - bestD2) <= 1e-6 && w < bestDepth)) {
      best = k
      bestD2 = d2
      bestDepth = w
    }
  }
  return best >= 0 ? best : null
}
