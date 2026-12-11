import * as Astronomy from 'astronomy-engine'
import * as THREE from 'three'

/**
 * Vị trí thật của 8 hành tinh theo ngày (astronomy-engine, VSOP87 rút gọn — chạy offline).
 *
 * Hệ toạ độ cảnh: trục +Y = cực Bắc hoàng đạo; mặt phẳng XZ = mặt phẳng hoàng đạo J2000.
 *   scene.x = X_ecl,  scene.y = Z_ecl,  scene.z = −Y_ecl
 * Với cách đặt này hành tinh quay ngược chiều kim đồng hồ khi nhìn từ phía Bắc (đúng thực tế),
 * và phép quay quanh Z hoàng đạo tương ứng phép quay quanh +Y của three.js.
 *
 * Khoảng cách: cảnh dùng bố cục nén (mỗi hành tinh có bán trục lớn riêng trong cảnh). Vector
 * thật (AU) được nhân với hệ số riêng của hành tinh = a_cảnh / a_thật, nên hướng, độ lệch tâm,
 * độ nghiêng và pha là thật; chỉ tỷ lệ khoảng cách giữa các quỹ đạo bị nén.
 */

export type EphemerisPlanetName =
  | 'Mercury'
  | 'Venus'
  | 'Earth'
  | 'Mars'
  | 'Jupiter'
  | 'Saturn'
  | 'Uranus'
  | 'Neptune'

const BODY_BY_NAME: Record<EphemerisPlanetName, Astronomy.Body> = {
  Mercury: Astronomy.Body.Mercury,
  Venus: Astronomy.Body.Venus,
  Earth: Astronomy.Body.Earth,
  Mars: Astronomy.Body.Mars,
  Jupiter: Astronomy.Body.Jupiter,
  Saturn: Astronomy.Body.Saturn,
  Uranus: Astronomy.Body.Uranus,
  Neptune: Astronomy.Body.Neptune,
}

/** Bán trục lớn trung bình (AU), J2000. */
export const PLANET_SEMI_MAJOR_AXIS_AU: Record<EphemerisPlanetName, number> = {
  Mercury: 0.387098,
  Venus: 0.723332,
  Earth: 1.000001,
  Mars: 1.523679,
  Jupiter: 5.2026,
  Saturn: 9.5549,
  Uranus: 19.2184,
  Neptune: 30.1104,
}

/** Chu kỳ quỹ đạo sao (ngày). */
export const PLANET_SIDEREAL_PERIOD_DAYS: Record<EphemerisPlanetName, number> = {
  Mercury: 87.969,
  Venus: 224.701,
  Earth: 365.256,
  Mars: 686.98,
  Jupiter: 4332.59,
  Saturn: 10759.22,
  Uranus: 30688.5,
  Neptune: 60182,
}

/** Chu kỳ tự quay sao (giờ); âm = quay nghịch (Sao Kim, Sao Thiên Vương). */
export const PLANET_ROTATION_PERIOD_HOURS: Record<EphemerisPlanetName, number> = {
  Mercury: 1407.6,
  Venus: -5832.5,
  Earth: 23.9345,
  Mars: 24.6229,
  Jupiter: 9.925,
  Saturn: 10.656,
  Uranus: -17.24,
  Neptune: 16.11,
}

export function isEphemerisPlanet(name: string | null | undefined): name is EphemerisPlanetName {
  return Boolean(name && Object.prototype.hasOwnProperty.call(BODY_BY_NAME, name))
}

let eqjToEcl: Astronomy.RotationMatrix | null = null
function rotation() {
  if (!eqjToEcl) eqjToEcl = Astronomy.Rotation_EQJ_ECL()
  return eqjToEcl
}

/** Một AstroTime dùng chung cho mọi hành tinh trong cùng khung (tránh tạo lại 8 lần). */
let cachedTimeMs = NaN
let cachedTime: Astronomy.AstroTime | null = null
function astroTimeFor(ms: number): Astronomy.AstroTime {
  if (ms !== cachedTimeMs || !cachedTime) {
    cachedTime = Astronomy.MakeTime(new Date(ms))
    cachedTimeMs = ms
  }
  return cachedTime
}

/** Vector nhật tâm thật (AU) trong hệ toạ độ cảnh. */
export function planetHeliocentricSceneAu(
  name: EphemerisPlanetName,
  ms: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const eq = Astronomy.HelioVector(BODY_BY_NAME[name], astroTimeFor(ms))
  const ecl = Astronomy.RotateVector(rotation(), eq)
  return out.set(ecl.x, ecl.z, -ecl.y)
}

/** Hệ số AU → đơn vị cảnh của riêng hành tinh này (giữ bán trục lớn trong cảnh = `sceneSemiMajorAxis`). */
export function planetSceneScale(name: EphemerisPlanetName, sceneSemiMajorAxis: number): number {
  return sceneSemiMajorAxis / PLANET_SEMI_MAJOR_AXIS_AU[name]
}

/** Vị trí hành tinh trong cảnh tại thời điểm `ms`. */
export function planetScenePosition(
  name: EphemerisPlanetName,
  ms: number,
  sceneSemiMajorAxis: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  return planetHeliocentricSceneAu(name, ms, out).multiplyScalar(planetSceneScale(name, sceneSemiMajorAxis))
}

/**
 * Lấy mẫu đúng một vòng quỹ đạo quanh thời điểm `centerMs` (đường quỹ đạo khớp tuyệt đối
 * với vị trí hành tinh vì cùng nguồn). Trả về toạ độ cảnh, (segments + 1) điểm, khép kín.
 */
export function samplePlanetOrbitScene(
  name: EphemerisPlanetName,
  centerMs: number,
  sceneSemiMajorAxis: number,
  segments = 256,
): Float32Array {
  const periodMs = PLANET_SIDEREAL_PERIOD_DAYS[name] * 86_400_000
  const scale = planetSceneScale(name, sceneSemiMajorAxis)
  const out = new Float32Array((segments + 1) * 3)
  const v = new THREE.Vector3()
  const start = centerMs - periodMs / 2
  for (let i = 0; i < segments; i++) {
    planetHeliocentricSceneAu(name, start + (i / segments) * periodMs, v).multiplyScalar(scale)
    out[i * 3] = v.x
    out[i * 3 + 1] = v.y
    out[i * 3 + 2] = v.z
  }
  // Khép vòng bằng điểm đầu (quỹ đạo thật không khép tuyệt đối do nhiễu loạn — sai số không nhìn thấy).
  out[segments * 3] = out[0]
  out[segments * 3 + 1] = out[1]
  out[segments * 3 + 2] = out[2]
  return out
}

/** Góc tự quay (rad) tại thời điểm `ms`, tính từ J2000 — hàm thuần, không tích luỹ sai số. */
export function planetSpinAngleRad(name: EphemerisPlanetName, ms: number): number {
  const periodMs = PLANET_ROTATION_PERIOD_HOURS[name] * 3_600_000
  const turns = (ms - Date.UTC(2000, 0, 1, 12)) / periodMs
  return (turns - Math.floor(turns)) * Math.PI * 2
}
