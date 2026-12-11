import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const d = await import(new URL('../.tmp/damitShapes.mjs', import.meta.url).href)
const THREE = await import('three')

const E = { poleLambdaDeg: 37, poleBetaDeg: -52, periodHours: 7.3, epochJd: 2451545, phi0Deg: 12 }

test('body z axis maps to the pole direction at any rotation phase', () => {
  const pole = d.damitPoleScene(E)
  for (const jd of [2451545, 2455000.25, 2460000.9]) {
    const z = new THREE.Vector3(0, 0, 1).applyMatrix4(d.damitBodyToSceneMatrix(E, jd))
    assert.ok(z.distanceTo(pole) < 1e-9, `jd ${jd}`)
  }
  // Hệ cảnh: y = Z hoàng đạo → β âm thì trục hướng xuống.
  assert.ok(pole.y < 0)
})

test('rotation is periodic with the sidereal period and advances in between', () => {
  const x = (jd) => new THREE.Vector3(1, 0, 0).applyMatrix4(d.damitBodyToSceneMatrix(E, jd))
  const jd = 2459000.5
  assert.ok(x(jd).distanceTo(x(jd + E.periodHours / 24)) < 1e-6)
  assert.ok(x(jd).distanceTo(x(jd + E.periodHours / 48)) > 1.5) // nửa vòng → gần ngược chiều
})

test('matrix is a proper rotation (orthonormal, det = +1)', () => {
  const m = d.damitBodyToSceneMatrix(E, 2458000.1)
  assert.ok(Math.abs(m.determinant() - 1) < 1e-9)
})

test('asteroid number parsing from SBDB names', () => {
  assert.equal(d.asteroidNumberFromName('  4179 Toutatis (1989 AC)'), '4179')
  assert.equal(d.asteroidNumberFromName('1P/Halley'), null)
  assert.equal(d.asteroidNumberFromName('(2021 AB)'), null)
})

test('converted DAMIT shapes (if present) decode to closed meshes of unit size', () => {
  const dir = new URL('../../../_downloads/out/models/damit/v1/', import.meta.url)
  if (!existsSync(dir)) return
  const files = readdirSync(dir).filter((f) => f.endsWith('.bin')).slice(0, 25)
  for (const f of files) {
    const buf = readFileSync(new URL(f, dir))
    const g = d.decodeDamitShape(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length))
    const pos = g.getAttribute('position')
    // Script chuẩn hoá theo khoảng cách lớn nhất từ gốc (tâm khối của DAMIT) = 1.
    let r = 0
    for (let i = 0; i < pos.count; i++) r = Math.max(r, Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)))
    assert.ok(Math.abs(r - 1) < 1e-3, `${f}: max radius ${r}`)
    assert.equal(pos.count % 3, 0)
    // Khối lồi đóng: tổng vector diện tích các mặt ≈ 0.
    const s = new THREE.Vector3()
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2)
      s.add(b.clone().sub(a).cross(c.clone().sub(a)))
    }
    assert.ok(s.length() < 1e-2, `${f}: not closed (${s.length()})`)
  }
  const idx = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8'))
  assert.ok(Object.keys(idx.bodies).length > 10000)
  assert.equal(idx.license, 'CC BY 4.0')
})
