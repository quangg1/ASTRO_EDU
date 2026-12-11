import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import * as Astronomy from 'astronomy-engine'

const sb = await import(new URL('../.tmp/smallBodies.mjs', import.meta.url).href)
const THREE = await import('three')

const DEG = Math.PI / 180
const GAUSS_K = 0.01720209895
const J2000_JD = 2451545.0

/** Đóng gói 1 vật theo định dạng của build-small-bodies.mjs. */
function packOne({ a, e, iDeg, nodeDeg, periDeg, mDeg }, classCode = 0) {
  const n = GAUSS_K / Math.pow(a, 1.5)
  return Float32Array.from([a, e, iDeg * DEG, nodeDeg * DEG, periDeg * DEG, mDeg * DEG, n, classCode])
}
const META = {
  version: 1,
  count: 1,
  stride: 8,
  epochJd: J2000_JD,
  classes: ['MBA', 'TJN'],
  groups: [
    { id: 'main-belt', labelVi: '', classes: ['MBA'], color: '#fff' },
    { id: 'trojan', labelVi: '', classes: ['TJN'], color: '#fff' },
  ],
  groupCounts: {},
  source: '',
  builtAt: '',
}

function sceneLonDeg(v) {
  return ((Math.atan2(-v.z, v.x) * 180) / Math.PI + 360) % 360
}
function angDiff(a, b) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

test('P/Q frame matches the planet frame: Jupiter mean elements vs astronomy-engine', () => {
  // Phần tử trung bình J2000 của Sao Mộc (Standish): Ω=100.464°, ϖ=14.331° → ω=ϖ−Ω, L=34.396° → M=L−ϖ.
  const raw = packOne({ a: 5.2026, e: 0.04839, iDeg: 1.3044, nodeDeg: 100.4644, periDeg: 14.3312 - 100.4644, mDeg: 34.3964 - 14.3312 })
  const d = sb.decodeSmallBodies(META, raw)
  const v = new THREE.Vector3()
  for (const days of [0, 1000, 3000]) {
    sb.smallBodyPositionAu(d, 0, days, v)
    const date = new Date(Date.UTC(2000, 0, 1, 12) + days * 86_400_000)
    const eq = Astronomy.HelioVector(Astronomy.Body.Jupiter, date)
    const ecl = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECL(), eq)
    const expected = (Math.atan2(ecl.y, ecl.x) * 180) / Math.PI
    // Phần tử trung bình bỏ qua nhiễu loạn Sao Thổ → sai ≲ 0.5°.
    assert.ok(angDiff(sceneLonDeg(v), (expected + 360) % 360) < 0.6, `day ${days}: ${sceneLonDeg(v)} vs ${expected}`)
    assert.ok(Math.abs(v.length() - Math.hypot(ecl.x, ecl.y, ecl.z)) < 0.05)
    // Độ cao trên mặt phẳng hoàng đạo: scene.y = Z_ecl.
    assert.ok(Math.abs(v.y - ecl.z) < 0.02)
  }
})

test('Kepler solver converges for high eccentricity (Halley-like e=0.967)', () => {
  for (const e of [0, 0.3, 0.8, 0.967]) {
    for (let M = -Math.PI; M <= Math.PI; M += 0.37) {
      const E = sb.solveKepler(M, e)
      assert.ok(Math.abs(E - e * Math.sin(E) - M) < 1e-9, `e=${e} M=${M}`)
    }
  }
})

test('radial map passes through planet knots, is monotonic and extrapolates beyond Neptune', () => {
  const planets = [
    { au: 0.387, scene: 14 }, { au: 0.723, scene: 15 }, { au: 1, scene: 27 }, { au: 1.524, scene: 30 },
    { au: 5.2, scene: 44 }, { au: 9.55, scene: 60 }, { au: 19.2, scene: 78 }, { au: 30.1, scene: 96 },
  ]
  const k = sb.buildRadialKnots(planets)
  assert.equal(k.au.length, sb.RADIAL_KNOTS)
  for (const p of planets) assert.ok(Math.abs(sb.mapRadiusAuToScene(k, p.au) - p.scene) < 1e-3)
  // Vành đai chính (2.7 AU) phải nằm giữa Sao Hoả (30) và Sao Mộc (44).
  const belt = sb.mapRadiusAuToScene(k, 2.7)
  assert.ok(belt > 30 && belt < 44, String(belt))
  let prev = -1
  for (let r = 0; r < 200; r += 0.5) {
    const s = sb.mapRadiusAuToScene(k, r)
    assert.ok(s > prev, `monotonic at ${r}`)
    prev = s
  }
  assert.ok(sb.mapRadiusAuToScene(k, 45) > 96)
})

test('decoded group indices follow meta.groups and class table', () => {
  const raw = new Float32Array([...packOne({ a: 2.7, e: 0.1, iDeg: 5, nodeDeg: 10, periDeg: 20, mDeg: 30 }, 0), ...packOne({ a: 5.2, e: 0.05, iDeg: 20, nodeDeg: 0, periDeg: 0, mDeg: 0 }, 1)])
  const d = sb.decodeSmallBodies({ ...META, count: 2 }, raw)
  assert.deepEqual(Array.from(d.group), [0, 1])
  // P, Q trực chuẩn.
  for (let k = 0; k < 2; k++) {
    const P = new THREE.Vector3(d.p[k * 3], d.p[k * 3 + 1], d.p[k * 3 + 2])
    const Q = new THREE.Vector3(d.q[k * 3], d.q[k * 3 + 1], d.q[k * 3 + 2])
    assert.ok(Math.abs(P.length() - 1) < 1e-6 && Math.abs(Q.length() - 1) < 1e-6 && Math.abs(P.dot(Q)) < 1e-6)
  }
})

test('built dataset (if present) is well-formed and Ceres is in the main belt', () => {
  const dir = new URL('../public/data/small-bodies/v1/', import.meta.url)
  let meta
  try {
    meta = JSON.parse(readFileSync(new URL('meta.json', dir), 'utf8'))
  } catch {
    return // dữ liệu chưa build — bỏ qua
  }
  const buf = readFileSync(new URL('elements.bin', dir))
  const raw = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4)
  assert.equal(raw.length, meta.count * meta.stride)
  const names = JSON.parse(readFileSync(new URL('names.json', dir), 'utf8'))
  assert.equal(names.length, meta.count)
  const d = sb.decodeSmallBodies(meta, raw)
  const ceres = names.findIndex((n) => n.includes('1 Ceres'))
  assert.ok(ceres >= 0)
  assert.equal(meta.groups[d.group[ceres]].id, 'main-belt')
  for (let k = 0; k < d.count; k++) {
    const e = d.orbit[k * 4 + 1]
    assert.ok(e >= 0 && e < 1 && d.orbit[k * 4] > 0 && d.orbit[k * 4 + 3] > 0, `row ${k}`)
  }
})
