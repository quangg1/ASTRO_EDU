import * as THREE from 'three'
import { getStaticAssetUrl } from '@/lib/apiConfig'

/**
 * Hình dạng THẬT của ~12.000 tiểu hành tinh (DAMIT, suy từ đường cong ánh sáng), tải theo nhu cầu.
 * Dữ liệu do `scripts/build-damit-models.mjs` sinh ra, đặt trên CDN tại `models/damit/v1/`.
 *
 * Giấy phép CC BY 4.0 — BẮT BUỘC hiển thị: bài báo gốc của mô hình (hoặc link trang mô hình),
 * Ďurech, Sidorin & Kaasalainen (2010) A&A 513, A46, và link DAMIT. Xem `damitCredit()`.
 *
 * Quy ước hướng (Kaasalainen): r_hoàng_đạo = Rz(λ) · Ry(90° − β) · Rz(φ(t)) · r_vật,
 *   φ(t) = φ0 + 360° · 24 · (JD − JD0) / P[giờ]. Trục z của vật = trục quay.
 * Sau đó đổi sang hệ cảnh như planetEphemeris: scene = (X_ecl, Z_ecl, −Y_ecl).
 */

export const DAMIT_BASE = '/models/damit/v1'
export const DAMIT_URL = 'https://damit.cuni.cz/projects/damit/'
export const DAMIT_CITATION = 'Ďurech, Sidorin & Kaasalainen (2010), A&A 513, A46'

export type DamitEntry = {
  number: string
  modelId: number
  nv: number
  nf: number
  poleLambdaDeg: number
  poleBetaDeg: number
  periodHours: number
  epochJd: number
  phi0Deg: number
  refs: Array<{ label: string; year: number; bibcode: string; url: string }>
}

type DamitIndexRaw = {
  refs: Array<[string, number, string, string]>
  bodies: Record<string, [number, number, number, number, number, number, number, number, number[]]>
}

let indexPromise: Promise<DamitIndexRaw | null> | null = null

/** Thử CDN trước; nếu chưa upload (404) thì thử đường dẫn tĩnh của chính app (dev). */
async function fetchWithLocalFallback(pathname: string): Promise<Response | null> {
  const cdn = getStaticAssetUrl(pathname)
  const candidates = cdn !== pathname ? [cdn, pathname] : [pathname]
  for (const url of candidates) {
    try {
      const r = await fetch(url)
      if (r.ok) return r
    } catch {
      /* thử nguồn kế */
    }
  }
  return null
}

function loadIndex(): Promise<DamitIndexRaw | null> {
  if (!indexPromise) {
    indexPromise = fetchWithLocalFallback(`${DAMIT_BASE}/index.json`)
      .then((r) => (r ? (r.json() as Promise<DamitIndexRaw>) : null))
      .catch(() => null)
  }
  return indexPromise
}

/** Số hiệu tiểu hành tinh từ tên SBDB, vd. "  4179 Toutatis (1989 AC)" → "4179". */
export function asteroidNumberFromName(name: string | null | undefined): string | null {
  const m = String(name || '').trim().match(/^(\d+)\s/)
  return m ? m[1] : null
}

export async function getDamitEntry(number: string | null | undefined): Promise<DamitEntry | null> {
  if (!number) return null
  const idx = await loadIndex()
  const b = idx?.bodies[number]
  if (!idx || !b) return null
  return {
    number,
    modelId: b[0],
    nv: b[1],
    nf: b[2],
    poleLambdaDeg: b[3],
    poleBetaDeg: b[4],
    periodHours: b[5],
    epochJd: b[6],
    phi0Deg: b[7],
    refs: (b[8] || []).map((k) => {
      const r = idx.refs[k]
      return { label: r?.[0] ?? '', year: r?.[1] ?? 0, bibcode: r?.[2] ?? '', url: r?.[3] ?? '' }
    }),
  }
}

/** Giải mã file nhị phân: Uint16 [nv, nf] · Int16 [3nv] · Uint16 [3nf]. Xuất ra để test. */
export function decodeDamitShape(buf: ArrayBuffer): THREE.BufferGeometry {
  const head = new Uint16Array(buf, 0, 2)
  const nv = head[0]
  const nf = head[1]
  const vi = new Int16Array(buf, 4, nv * 3)
  const fi = new Uint16Array(buf, 4 + nv * 6, nf * 3)
  const pos = new Float32Array(nv * 3)
  for (let i = 0; i < nv * 3; i++) pos[i] = vi[i] / 32767
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(fi), 1))
  // Mô hình lồi nhiều mặt phẳng lớn: tách đỉnh để có pháp tuyến phẳng từng mặt (giống ảnh DAMIT).
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  flat.computeBoundingSphere()
  g.dispose()
  return flat
}

const geometryCache = new Map<string, Promise<THREE.BufferGeometry | null>>()
const GEOMETRY_CACHE_MAX = 48

export function loadDamitGeometry(number: string): Promise<THREE.BufferGeometry | null> {
  const hit = geometryCache.get(number)
  if (hit) {
    // LRU: đưa lên cuối.
    geometryCache.delete(number)
    geometryCache.set(number, hit)
    return hit
  }
  const p = fetchWithLocalFallback(`${DAMIT_BASE}/${number}.bin`)
    .then(async (r) => (r ? decodeDamitShape(await r.arrayBuffer()) : null))
    .catch(() => null)
  geometryCache.set(number, p)
  while (geometryCache.size > GEOMETRY_CACHE_MAX) {
    const oldest = geometryCache.keys().next().value as string
    const old = geometryCache.get(oldest)
    geometryCache.delete(oldest)
    void old?.then((g) => g?.dispose())
  }
  return p
}

const DEG = Math.PI / 180
const ECL_TO_SCENE = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1)
const mA = new THREE.Matrix4()
const mB = new THREE.Matrix4()
const mC = new THREE.Matrix4()

/** Góc tự quay φ (rad) tại ngày Julian `jd`. */
export function damitRotationPhase(e: Pick<DamitEntry, 'phi0Deg' | 'periodHours' | 'epochJd'>, jd: number): number {
  const turns = ((jd - e.epochJd) * 24) / e.periodHours
  return (e.phi0Deg * DEG + (turns - Math.floor(turns)) * Math.PI * 2) % (Math.PI * 2)
}

/** Ma trận vật → cảnh tại ngày Julian `jd` (định hướng trục quay + pha quay thật). */
export function damitBodyToSceneMatrix(
  e: Pick<DamitEntry, 'poleLambdaDeg' | 'poleBetaDeg' | 'phi0Deg' | 'periodHours' | 'epochJd'>,
  jd: number,
  out = new THREE.Matrix4(),
): THREE.Matrix4 {
  mA.makeRotationZ(e.poleLambdaDeg * DEG)
  mB.makeRotationY((90 - e.poleBetaDeg) * DEG)
  mC.makeRotationZ(damitRotationPhase(e, jd))
  return out.copy(ECL_TO_SCENE).multiply(mA).multiply(mB).multiply(mC)
}

/** Hướng trục quay (vector đơn vị, hệ cảnh). */
export function damitPoleScene(e: Pick<DamitEntry, 'poleLambdaDeg' | 'poleBetaDeg'>, out = new THREE.Vector3()): THREE.Vector3 {
  const l = e.poleLambdaDeg * DEG
  const b = e.poleBetaDeg * DEG
  // Hoàng đạo (cosβcosλ, cosβsinλ, sinβ) → cảnh (x, z, −y).
  return out.set(Math.cos(b) * Math.cos(l), Math.sin(b), -Math.cos(b) * Math.sin(l))
}

/** Dòng ghi công bắt buộc (CC BY 4.0). */
export function damitCredit(e: DamitEntry): { text: string; modelUrl: string } {
  const paper = e.refs.length ? e.refs.map((r) => `${r.label}`).join('; ') : null
  return {
    text: `Hình dạng: DAMIT (CC BY 4.0)${paper ? ` · ${paper}` : ''} · ${DAMIT_CITATION}`,
    modelUrl: `${DAMIT_URL}asteroid_models/view/${e.modelId}`,
  }
}
