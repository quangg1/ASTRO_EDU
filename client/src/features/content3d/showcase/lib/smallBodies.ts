import * as THREE from 'three'

/**
 * Dữ liệu vật thể nhỏ (tiểu hành tinh + sao chổi, JPL SBDB) cho lớp điểm GPU.
 * File do `scripts/build-small-bodies.mjs` sinh ra trong `public/data/small-bodies/v1/`.
 *
 * Mỗi vật lưu sẵn hai vector đơn vị P, Q của mặt phẳng quỹ đạo (đã đổi sang hệ toạ độ cảnh,
 * cùng quy ước với planetEphemeris: scene = X_ecl, Z_ecl, −Y_ecl), nên GPU chỉ cần giải
 * phương trình Kepler rồi  r = a·[(cos E − e)·P + √(1−e²)·sin E·Q].
 */

export const SMALL_BODY_DATA_BASE = '/data/small-bodies/v1'

export type SmallBodyGroup = { id: string; labelVi: string; classes: string[]; color: string }

export type SmallBodyMeta = {
  version: number
  count: number
  stride: number
  epochJd: number
  classes: string[]
  groups: SmallBodyGroup[]
  groupCounts: Record<string, number>
  source: string
  builtAt: string
}

export type SmallBodyData = {
  meta: SmallBodyMeta
  count: number
  /** a (AU), e, M0 (rad tại epoch), n (rad/ngày) — 4 số mỗi vật. */
  orbit: Float32Array
  /** Vector P, Q (hệ cảnh) — 3 số mỗi vật. */
  p: Float32Array
  q: Float32Array
  /** Chỉ số nhóm hiển thị (theo `meta.groups`). */
  group: Float32Array
  /** Mã lớp SBDB (theo `meta.classes`). */
  classCode: Uint8Array
  /** Góc nghiêng (rad) — chỉ để hiển thị thông tin. */
  inclination: Float32Array
}

let dataPromise: Promise<SmallBodyData> | null = null
let namesPromise: Promise<string[]> | null = null

export function loadSmallBodies(base = SMALL_BODY_DATA_BASE): Promise<SmallBodyData> {
  if (!dataPromise) {
    dataPromise = (async () => {
      const [metaRes, binRes] = await Promise.all([fetch(`${base}/meta.json`), fetch(`${base}/elements.bin`)])
      if (!metaRes.ok || !binRes.ok) throw new Error('Không tải được dữ liệu vật thể nhỏ')
      const meta = (await metaRes.json()) as SmallBodyMeta
      const raw = new Float32Array(await binRes.arrayBuffer())
      return decodeSmallBodies(meta, raw)
    })().catch((e) => {
      dataPromise = null
      throw e
    })
  }
  return dataPromise
}

/** Tên chỉ cần khi người dùng chọn một vật → tải lười, riêng file. */
export function loadSmallBodyNames(base = SMALL_BODY_DATA_BASE): Promise<string[]> {
  if (!namesPromise) {
    namesPromise = fetch(`${base}/names.json`)
      .then((r) => {
        if (!r.ok) throw new Error('names.json')
        return r.json() as Promise<string[]>
      })
      .catch((e) => {
        namesPromise = null
        throw e
      })
  }
  return namesPromise
}

/** Tách dữ liệu thô (8 số / vật) thành các mảng attribute cho GPU. Xuất ra để test. */
export function decodeSmallBodies(meta: SmallBodyMeta, raw: Float32Array): SmallBodyData {
  const stride = meta.stride || 8
  const count = Math.min(meta.count, Math.floor(raw.length / stride))
  const orbit = new Float32Array(count * 4)
  const p = new Float32Array(count * 3)
  const q = new Float32Array(count * 3)
  const group = new Float32Array(count)
  const classCode = new Uint8Array(count)
  const inclination = new Float32Array(count)
  const classToGroup = meta.classes.map((c) => {
    const g = meta.groups.findIndex((gr) => gr.classes.includes(c))
    return g < 0 ? meta.groups.length - 1 : g
  })
  for (let k = 0; k < count; k++) {
    const o = k * stride
    const a = raw[o]
    const e = raw[o + 1]
    const i = raw[o + 2]
    const node = raw[o + 3]
    const peri = raw[o + 4]
    orbit[k * 4] = a
    orbit[k * 4 + 1] = e
    orbit[k * 4 + 2] = raw[o + 5]
    orbit[k * 4 + 3] = raw[o + 6]
    const cO = Math.cos(node)
    const sO = Math.sin(node)
    const cw = Math.cos(peri)
    const sw = Math.sin(peri)
    const ci = Math.cos(i)
    const si = Math.sin(i)
    // P, Q trong hệ hoàng đạo J2000…
    const px = cO * cw - sO * sw * ci
    const py = sO * cw + cO * sw * ci
    const pz = sw * si
    const qx = -cO * sw - sO * cw * ci
    const qy = -sO * sw + cO * cw * ci
    const qz = cw * si
    // …đổi sang hệ cảnh (X, Z, −Y).
    p[k * 3] = px
    p[k * 3 + 1] = pz
    p[k * 3 + 2] = -py
    q[k * 3] = qx
    q[k * 3 + 1] = qz
    q[k * 3 + 2] = -qy
    const code = raw[o + 7] | 0
    classCode[k] = code
    group[k] = classToGroup[code] ?? meta.groups.length - 1
    inclination[k] = i
  }
  return { meta, count, orbit, p, q, group, classCode, inclination }
}

const JD_UNIX_EPOCH = 2440587.5
/** Số ngày kể từ epoch chung của dữ liệu tới thời điểm `ms` (Unix). */
export function smallBodyDaysSinceEpoch(meta: Pick<SmallBodyMeta, 'epochJd'>, ms: number): number {
  return ms / 86_400_000 + JD_UNIX_EPOCH - meta.epochJd
}

/** Giải Kepler (Newton) — cùng thuật toán với shader để click khớp với điểm đang vẽ. */
export function solveKepler(M: number, e: number): number {
  let E = e < 0.8 ? M : M < 0 ? -Math.PI : Math.PI
  // Shader chạy đủ 12 vòng (GPU không có lợi khi rẽ nhánh); CPU dừng sớm khi đã hội tụ.
  for (let k = 0; k < 12; k++) {
    const f = E - e * Math.sin(E) - M
    const dE = f / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-10) break
  }
  return E
}

/** Vị trí nhật tâm (AU, hệ cảnh) của vật `k` sau `days` ngày từ epoch. */
export function smallBodyPositionAu(d: SmallBodyData, k: number, days: number, out: THREE.Vector3): THREE.Vector3 {
  const a = d.orbit[k * 4]
  const e = d.orbit[k * 4 + 1]
  const twoPi = Math.PI * 2
  let M = (d.orbit[k * 4 + 2] + d.orbit[k * 4 + 3] * days + Math.PI) % twoPi
  if (M < 0) M += twoPi
  M -= Math.PI
  const E = solveKepler(M, e)
  const x = a * (Math.cos(E) - e)
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E)
  return out.set(
    x * d.p[k * 3] + y * d.q[k * 3],
    x * d.p[k * 3 + 1] + y * d.q[k * 3 + 1],
    x * d.p[k * 3 + 2] + y * d.q[k * 3 + 2],
  )
}

/** Vị trí theo dị thường tâm sai E (để vẽ đường quỹ đạo, mịn ở cận điểm). */
export function smallBodyOrbitPointAu(d: SmallBodyData, k: number, E: number, out: THREE.Vector3): THREE.Vector3 {
  const a = d.orbit[k * 4]
  const e = d.orbit[k * 4 + 1]
  const x = a * (Math.cos(E) - e)
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E)
  return out.set(
    x * d.p[k * 3] + y * d.q[k * 3],
    x * d.p[k * 3 + 1] + y * d.q[k * 3 + 1],
    x * d.p[k * 3 + 2] + y * d.q[k * 3 + 2],
  )
}

/* ------------------------------------------------------------------------------------------ */
/* Ánh xạ khoảng cách AU → đơn vị cảnh                                                         */
/* ------------------------------------------------------------------------------------------ */

/** Số nút cố định (shader dùng mảng uniform cùng kích thước). */
export const RADIAL_KNOTS = 10

export type RadialKnots = { au: Float32Array; scene: Float32Array }

/**
 * Cảnh có thể nén khoảng cách (bố cục tay) hoặc tuyến tính (khi có dữ liệu JPL) → dựng hàm
 * nội suy tuyến tính từng đoạn đi qua đúng (a_thật, a_cảnh) của 8 hành tinh. Vì vậy vành đai
 * chính luôn nằm giữa quỹ đạo Sao Hoả và Sao Mộc dù cảnh dùng tỷ lệ nào.
 * Ngoài Sao Hải Vương: kéo dài theo độ dốc trung bình của cả hệ.
 */
export function buildRadialKnots(planets: ReadonlyArray<{ au: number; scene: number }>): RadialKnots {
  const pts = planets
    .filter((p) => Number.isFinite(p.au) && p.au > 0 && Number.isFinite(p.scene) && p.scene > 0)
    .sort((x, y) => x.au - y.au)
  // Đảm bảo đơn điệu (dữ liệu xấu có thể đảo thứ tự).
  const mono: { au: number; scene: number }[] = [{ au: 0, scene: 0 }]
  for (const p of pts) {
    const last = mono[mono.length - 1]
    if (p.au > last.au && p.scene > last.scene) mono.push(p)
  }
  while (mono.length > RADIAL_KNOTS - 1) mono.splice(1, 1)
  const last = mono[mono.length - 1]
  const slope = last.au > 0 ? last.scene / last.au : 26
  const farAu = 5000
  mono.push({ au: farAu, scene: last.scene + (farAu - last.au) * slope })
  // Đệm cho đủ RADIAL_KNOTS (lặp nút cuối với au tăng dần để tránh chia 0).
  while (mono.length < RADIAL_KNOTS) {
    const l = mono[mono.length - 1]
    mono.push({ au: l.au + 1, scene: l.scene + slope })
  }
  return {
    au: Float32Array.from(mono.map((m) => m.au)),
    scene: Float32Array.from(mono.map((m) => m.scene)),
  }
}

export function mapRadiusAuToScene(knots: RadialKnots, rAu: number): number {
  const { au, scene } = knots
  for (let k = 1; k < au.length; k++) {
    if (rAu <= au[k] || k === au.length - 1) {
      const t = (rAu - au[k - 1]) / Math.max(1e-9, au[k] - au[k - 1])
      return scene[k - 1] + (scene[k] - scene[k - 1]) * t
    }
  }
  return rAu
}

/** Chu kỳ quỹ đạo (năm) từ chuyển động trung bình n (rad/ngày). */
export function smallBodyPeriodYears(d: SmallBodyData, k: number): number {
  return (Math.PI * 2) / d.orbit[k * 4 + 3] / 365.25
}
