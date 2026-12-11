import * as THREE from 'three'
import type { PlanetData } from './solarSystemData'

export const ORBIT_SEGMENTS = 128

const AXIS_X = new THREE.Vector3(1, 0, 0)
const AXIS_Y = new THREE.Vector3(0, 1, 0)

/**
 * Vị trí trên quỹ đạo conic (góc thật `angle`, rad) trong mặt phẳng nghiêng.
 * Truyền `out` để không cấp phát (gọi trong useFrame); bỏ qua thì trả Vector3 mới.
 */
export function computeOrbitalPosition(
  data: PlanetData,
  angle: number,
  orbitScale = 1,
  out: THREE.Vector3 = new THREE.Vector3(),
): THREE.Vector3 {
  const e = data.orbitEccentricity ?? 0
  const incl = THREE.MathUtils.degToRad(data.orbitInclinationDeg ?? 0)
  const node = THREE.MathUtils.degToRad(data.orbitAscendingNodeDeg ?? 0)
  const a = orbitScale * data.distance
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(angle))
  out.set(r * Math.cos(angle), 0, r * Math.sin(angle))
  out.applyAxisAngle(AXIS_X, incl)
  out.applyAxisAngle(AXIS_Y, node)
  return out
}
