import * as THREE from 'three'

/**
 * Thiên thể sinh bằng thuật toán cho các vật KHÔNG có ảnh chụp thật (đa số tiểu hành tinh,
 * sao chổi, vật ngoài Sao Hải Vương). Giống cách NASA Eyes xử lý: chỉ vài chục thiên thể có
 * bản đồ thật, phần còn lại dùng hình dạng + bề mặt chung nhưng mỗi vật một vẻ (theo seed).
 *
 * - Hình dạng: vật nhỏ (< ~250 km) là khối méo (icosphere dịch đỉnh theo nhiễu), vật lớn tròn.
 * - Bề mặt: nhiễu 3D nhiều tầng + hố va chạm (cellular) tính trong fragment shader theo toạ độ
 *   vật thể → không có đường nối UV, không tải ảnh, không tốn bộ nhớ texture.
 * - Màu theo loại phổ (C tối, S nâu đỏ, M xám kim loại, V bazan, băng, sao chổi).
 *
 * Nhiễu simplex GLSL: Ashima Arts / Stefan Gustavson (webgl-noise, MIT).
 */

export type SurfaceKind = 'c-type' | 's-type' | 'm-type' | 'v-type' | 'icy' | 'comet' | 'red-tno'

export type ProceduralBodySpec = {
  seed: number
  kind: SurfaceKind
  /** Khối méo (true) hay cầu (false). */
  irregular: boolean
  /** Màu gốc (ghi đè bảng màu theo loại nếu có). */
  baseColor?: string
}

const KIND_COLOR: Record<SurfaceKind, string> = {
  'c-type': '#4a4642', // carbon, albedo ~0.05
  's-type': '#8a7560', // silicate, hơi đỏ
  'm-type': '#8d8b88', // kim loại
  'v-type': '#7c7468', // bazan (Vesta)
  icy: '#d9dde2', // băng sáng (Eris, Haumea)
  comet: '#2f2c2a', // nhân sao chổi rất tối
  'red-tno': '#a0715a', // tholin đỏ (Makemake, Sedna)
}

/** Hash chuỗi → seed ổn định. */
export function seedFromId(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

/** Đoán loại bề mặt từ id/tên/nhóm (dữ liệu catalog chưa có loại phổ). */
export function guessSurfaceKind(id: string, name = '', hint?: { radiusKm?: number }): SurfaceKind {
  const s = `${id} ${name}`.toLowerCase()
  if (s.includes('comet') || /\b\d+p\//.test(s)) return 'comet'
  if (/eris|haumea|charon|triton|enceladus/.test(s)) return 'icy'
  if (/makemake|sedna|quaoar|orcus|gonggong|arrokoth|ixion|varuna/.test(s)) return 'red-tno'
  if (/vesta/.test(s)) return 'v-type'
  if (/psyche|kleopatra|lutetia/.test(s)) return 'm-type'
  if (/eros|itokawa|gaspra|ida|toutatis|apophis|didymos|dimorphos/.test(s)) return 's-type'
  if ((hint?.radiusKm ?? 0) > 400) return 'icy'
  // Mặc định: vành đai chính phần lớn là loại C.
  return seedFromId(id) < 0.35 ? 's-type' : 'c-type'
}

export function isIrregularBody(id: string, radiusKm?: number): boolean {
  if (Number.isFinite(radiusKm) && (radiusKm as number) > 0) return (radiusKm as number) < 250
  return /^(asteroid|comet)-/.test(id)
}

/* ------------------------------------------------------------------ hình dạng (CPU) */

function hash3(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647) ^ Math.imul((seed * 1e6) | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const xf = x - xi
  const yf = y - yi
  const zf = z - zi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const w = zf * zf * (3 - 2 * zf)
  let acc = 0
  for (let dz = 0; dz <= 1; dz++)
    for (let dy = 0; dy <= 1; dy++)
      for (let dx = 0; dx <= 1; dx++) {
        const wt = (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w)
        acc += wt * hash3(xi + dx, yi + dy, zi + dz, seed)
      }
  return acc * 2 - 1
}

const geometryCache = new Map<string, THREE.BufferGeometry>()

/**
 * Icosphere bán kính 1 dịch đỉnh theo nhiễu tần số thấp → khối méo. Dùng chung (cache) theo
 * seed + độ chi tiết; scale theo bán kính ở mesh. Normal tính lại sau khi dịch.
 */
export function getProceduralBodyGeometry(spec: ProceduralBodySpec, detail = 5): THREE.BufferGeometry {
  const key = `${spec.irregular ? 'irr' : 'sph'}:${spec.irregular ? spec.seed.toFixed(6) : ''}:${detail}`
  const hit = geometryCache.get(key)
  if (hit) return hit
  const g = new THREE.IcosahedronGeometry(1, detail)
  if (spec.irregular) {
    const pos = g.getAttribute('position') as THREE.BufferAttribute
    const v = new THREE.Vector3()
    // Kéo dài theo một trục (đa số tiểu hành tinh thuôn) + nhiễu 2 tầng.
    const elong = 1.15 + spec.seed * 0.6
    const s = spec.seed * 97.13
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize()
      const n =
        0.22 * valueNoise3(v.x * 1.6 + s, v.y * 1.6, v.z * 1.6, spec.seed) +
        0.08 * valueNoise3(v.x * 4.1, v.y * 4.1 + s, v.z * 4.1, spec.seed + 0.37)
      const r = 1 + n
      pos.setXYZ(i, v.x * r * elong, v.y * r * 0.85, v.z * r)
    }
    // Chuẩn hoá để bán kính lớn nhất = 1 (mesh scale theo bán kính hiển thị).
    g.computeBoundingSphere()
    const R = g.boundingSphere?.radius || 1
    g.scale(1 / R, 1 / R, 1 / R)
    g.computeVertexNormals()
  }
  g.computeBoundingSphere()
  geometryCache.set(key, g)
  return g
}

/* ------------------------------------------------------------------ bề mặt (GPU) */

const NOISE_GLSL = /* glsl */ `
vec3 pb_mod289(vec3 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 pb_mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 pb_permute(vec4 x){return pb_mod289(((x*34.0)+10.0)*x);}
vec4 pb_tis(vec4 r){return 1.79284291400159 - 0.85373472095314*r;}
float pb_snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = pb_mod289(i);
  vec4 p = pb_permute(pb_permute(pb_permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = pb_tis(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
vec3 pb_hash33(vec3 p){
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yxz + 19.19);
  return fract((p.xxy + p.yxx) * p.zyx);
}
// Hố va chạm: mỗi ô lưới 3D có một tâm hố ngẫu nhiên; lòng chảo trũng + viền nhô.
float pb_craters(vec3 p){
  vec3 c = floor(p);
  float h = 0.0;
  for (int z = -1; z <= 1; z++)
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec3 cell = c + vec3(float(x), float(y), float(z));
    vec3 rnd = pb_hash33(cell + uPbSeed * 17.0);
    vec3 center = cell + rnd;
    float r = 0.18 + 0.32 * rnd.x;
    float d = length(p - center) / r;
    if (d < 1.25 && rnd.y > 0.25) {
      float bowl = d < 1.0 ? (d * d - 1.0) : 0.0;
      float rim = exp(-pow((d - 1.0) * 5.0, 2.0)) * 0.35;
      h += (bowl + rim) * r;
    }
  }
  return h;
}
float pb_height(vec3 p){
  vec3 q = p * uPbFreq + uPbSeed * 31.7;
  float n = 0.0, a = 0.5, f = 1.0;
  for (int k = 0; k < 4; k++) { n += a * pb_snoise(q * f); f *= 2.03; a *= 0.5; }
  float cr = pb_craters(q * 1.3) + 0.5 * pb_craters(q * 3.1 + 7.0);
  return 0.6 * n + uPbCrater * cr;
}
vec3 pb_perturb(vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float faceDir){
  vec3 sx = dFdx(surfPos);
  vec3 sy = dFdy(surfPos);
  vec3 R1 = cross(sy, surfNorm);
  vec3 R2 = cross(surfNorm, sx);
  float det = dot(sx, R1) * faceDir;
  vec3 grad = sign(det) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(det) * surfNorm - grad);
}
`

const materialCache = new Map<string, THREE.MeshStandardMaterial>()

/**
 * Vật liệu tiêu chuẩn (có ánh sáng/bóng của cảnh) + bề mặt sinh trong shader.
 * Dùng chung theo (loại, seed làm tròn) — vài trăm vật chỉ tạo vài chục chương trình uniform.
 */
export function getProceduralBodyMaterial(spec: ProceduralBodySpec): THREE.MeshStandardMaterial {
  const color = spec.baseColor || KIND_COLOR[spec.kind]
  const key = `${spec.kind}:${color}:${spec.seed.toFixed(3)}`
  const hit = materialCache.get(key)
  if (hit) return hit
  const icy = spec.kind === 'icy'
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: icy ? 0.75 : 0.95,
    metalness: spec.kind === 'm-type' ? 0.35 : 0.02,
    // Ánh sáng nền nhẹ (như các thiên thể có ảnh thật, emissive 0.38): phía đêm không đen kịt —
    // trước đây vệ tinh như Ariel trông như bị "cắt" một nửa khi nằm trước hành tinh mẹ.
    emissive: new THREE.Color(color),
    emissiveIntensity: icy ? 0.2 : 0.16,
  })
  const uniforms = {
    uPbSeed: { value: spec.seed },
    uPbFreq: { value: spec.irregular ? 2.2 : 3.0 },
    uPbCrater: { value: spec.kind === 'comet' ? 0.35 : icy ? 0.45 : 1.0 },
    uPbBump: { value: spec.irregular ? 0.9 : 0.6 },
    uPbContrast: { value: icy ? 0.18 : spec.kind === 'comet' ? 0.45 : 0.32 },
  }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPbObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbObj = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vPbObj;
uniform float uPbSeed;
uniform float uPbFreq;
uniform float uPbCrater;
uniform float uPbBump;
uniform float uPbContrast;
float pbH;
${NOISE_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
pbH = pb_height(vPbObj);
// Vùng thấp (lòng hố) tối hơn, đỉnh sáng hơn; thêm biến thiên albedo tần số thấp.
float pbAlb = 1.0 + uPbContrast * (pbH + 0.5 * pb_snoise(vPbObj * 0.9 + uPbSeed * 5.0));
diffuseColor.rgb *= clamp(pbAlb, 0.35, 1.6);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
normal = pb_perturb(-vViewPosition, normal, vec2(dFdx(pbH), dFdy(pbH)) * uPbBump, faceDirection);`,
      )
  }
  m.customProgramCacheKey = () => 'procedural-body-v1'
  materialCache.set(key, m)
  return m
}
