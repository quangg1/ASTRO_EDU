import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as Astronomy from 'astronomy-engine'

const eph = await import(new URL('../.tmp/planetEphemeris.mjs', import.meta.url).href)
const clock = await import(new URL('../.tmp/simClock.mjs', import.meta.url).href)
const THREE = await import('three')

const NAMES = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
const DATE = Date.UTC(2026, 11, 11, 0, 0, 0)

/** Kinh độ hoàng đạo (độ) từ toạ độ cảnh: scene = (X_ecl, Z_ecl, −Y_ecl). */
function sceneLongitudeDeg(v) {
  const lon = (Math.atan2(-v.z, v.x) * 180) / Math.PI
  return (lon + 360) % 360
}
function angleDiff(a, b) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

test('scene frame preserves true heliocentric ecliptic longitude', () => {
  const v = new THREE.Vector3()
  for (const name of NAMES) {
    eph.planetHeliocentricSceneAu(name, DATE, v)
    // EclipticLongitude dùng hoàng đạo của ngày đó; cảnh dùng hoàng đạo J2000 cố định.
    // Chênh = tuế sai ≈ 50.3″/năm × 27 năm ≈ 0.37° → cho phép 0.45°.
    const expected = Astronomy.EclipticLongitude(Astronomy.Body[name], new Date(DATE))
    assert.ok(angleDiff(sceneLongitudeDeg(v), expected) < 0.45, `${name}: ${sceneLongitudeDeg(v)} vs ${expected}`)
  }
})

test('planets move counter-clockwise seen from ecliptic north (+Y)', () => {
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  for (const name of NAMES) {
    const step = eph.PLANET_SIDEREAL_PERIOD_DAYS[name] * 86_400_000 * 0.01
    eph.planetHeliocentricSceneAu(name, DATE, a)
    eph.planetHeliocentricSceneAu(name, DATE + step, b)
    // (a × b).y > 0 ⇔ quay ngược kim đồng hồ khi nhìn từ +Y xuống.
    assert.ok(a.clone().cross(b).y > 0, name)
  }
})

test('scene position keeps the configured scene semi-major axis', () => {
  const v = new THREE.Vector3()
  for (const name of NAMES) {
    const P = eph.PLANET_SIDEREAL_PERIOD_DAYS[name] * 86_400_000
    let sum = 0
    const n = 64
    for (let i = 0; i < n; i++) sum += eph.planetScenePosition(name, DATE + (i / n) * P, 50, v).length()
    // Trung bình r theo thời gian = a(1 + e²/2) ≈ a với e nhỏ (Sao Thuỷ e=0.2 → +2%).
    assert.ok(Math.abs(sum / n / 50 - 1) < 0.03, `${name}: ${sum / n}`)
  }
})

test('sampled orbit passes through the planet position', () => {
  const v = new THREE.Vector3()
  for (const name of NAMES) {
    const pts = eph.samplePlanetOrbitScene(name, DATE, 40, 256)
    eph.planetScenePosition(name, DATE, 40, v)
    let best = Infinity
    for (let i = 0; i < pts.length; i += 3) {
      best = Math.min(best, Math.hypot(pts[i] - v.x, pts[i + 1] - v.y, pts[i + 2] - v.z))
    }
    // 256 đoạn trên chu vi ~2π·40 ≈ 251 đơn vị → khoảng cách tới điểm mẫu gần nhất < 1 đoạn.
    assert.ok(best < 1.0, `${name}: ${best}`)
  }
})

test('spin angle is periodic and retrograde for Venus', () => {
  const h = 3_600_000
  const a0 = eph.planetSpinAngleRad('Earth', DATE)
  const a1 = eph.planetSpinAngleRad('Earth', DATE + 23.9345 * h)
  assert.ok(Math.abs(a0 - a1) < 1e-6 || Math.abs(Math.abs(a0 - a1) - 2 * Math.PI) < 1e-6)
  const v0 = eph.planetSpinAngleRad('Venus', DATE)
  const v1 = eph.planetSpinAngleRad('Venus', DATE + 24 * h)
  const d = (v1 - v0 + 2 * Math.PI) % (2 * Math.PI)
  assert.ok(d > Math.PI, 'Venus angle should decrease (retrograde)')
})

test('sim clock: rate change and pause do not jump time', () => {
  const s = clock.useSimClockStore
  s.getState().setSimTime(DATE)
  s.getState().setRate(86400)
  const t0 = clock.getSimTimeMs()
  s.getState().setPaused(true)
  const t1 = clock.getSimTimeMs()
  assert.ok(Math.abs(t1 - t0) < 86400 * 50, 'pause must freeze near current time')
  const frozen = clock.getSimTimeMs()
  s.getState().setRate(1)
  assert.equal(clock.getSimTimeMs(), frozen)
  s.getState().setPaused(false)
  assert.ok(Math.abs(clock.getSimTimeMs() - frozen) < 1000)
})

test('sim clock: clamps to supported range and goLive returns to now', () => {
  const s = clock.useSimClockStore
  s.getState().setSimTime(Date.UTC(3000, 0, 1))
  assert.equal(clock.getSimTimeMs(), clock.SIM_MAX_MS)
  s.getState().goLive()
  assert.ok(Math.abs(clock.getSimTimeMs() - Date.now()) < 1000)
  assert.equal(clock.isSimLive(), true)
  s.getState().setRate(3600)
  assert.equal(clock.isSimLive(), false)
})
