#!/usr/bin/env node
/**
 * NASA SVS "Deep Star Maps 2020" — milkyway_2020_4k.exr (phạm vi công cộng, NASA/Goddard SVS)
 * → client/public/sky/milkyway.webp cho chế độ Bầu trời.
 *
 *   node scripts/build-sky-milkyway.mjs <file.exr> <out.webp> [--shift-ra=<độ>]
 *
 * Ảnh gốc: toạ độ xích đạo, tâm ảnh là RA 0h, RA tăng sang trái, cực Bắc ở trên.
 * Ảnh ra khớp MilkyWayPlane (u = RA/360° + 0,5; v = 0,5 − Dec/180°; TextureLoader flipY):
 * RA tăng sang PHẢI (lật ngang) và cực Bắc ở ĐÁY ảnh (không lật dọc dữ liệu EXR vốn từ đáy lên). Đọc EXR bằng EXRLoader của three.js
 * (không thêm thư viện), tone map: điểm đen p40 / điểm trắng p99,7, gamma 1/2.2, xuất WebP.
 */
import fs from 'node:fs'
import sharp from 'sharp'
import * as THREE from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'

const [input, output, ...flags] = process.argv.slice(2)
if (!input || !output) {
  console.error('Dùng: node scripts/build-sky-milkyway.mjs <file.exr> <out.webp> [--flip-x] [--shift-ra=<độ>]')
  process.exit(1)
}
// Mặc định lật ngang (RA tăng sang phải); --no-flip-x để giữ như ảnh gốc.
const flipX = !flags.includes('--no-flip-x')
const shiftRaDeg = Number((flags.find((f) => f.startsWith('--shift-ra=')) || '--shift-ra=0').split('=')[1]) || 0

const buf = fs.readFileSync(input)
const loader = new EXRLoader()
loader.setDataType(THREE.FloatType)
const exr = loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const { width: W, height: H, data } = exr
const ch = data.length / (W * H)
console.log(`EXR ${W}×${H}, ${ch} kênh`)

// Mức sáng phân vị để làm điểm trắng.
const lums = new Float32Array(W * H)
for (let p = 0; p < W * H; p++) {
  const i = p * ch
  lums[p] = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
}
const sorted = Float32Array.from(lums).sort()
const white = sorted[Math.floor(sorted.length * 0.997)] || 1
// Điểm đen: nền trời giữa các sao vốn đã tối — trừ mức phân vị 40% để chỉ còn dải Ngân Hà (không làm sáng cả bầu trời).
const black = sorted[Math.floor(sorted.length * 0.4)] || 0
console.log(`điểm trắng (p99.7) = ${white.toExponential(3)}, điểm đen (p40) = ${black.toExponential(3)}`)

const shiftPx = Math.round((shiftRaDeg / 360) * W)
const out = Buffer.alloc(W * H * 3)
for (let y = 0; y < H; y++) {
  // EXRLoader trả hàng 0 = đáy ảnh gốc (cực Nam) → giữ nguyên: ảnh ra có cực Nam ở trên, cực Bắc ở đáy,
  // đúng với shader (v = 0,5 − Dec/π, texture flipY). Xuất cực Bắc ở trên thì bầu trời bị lật ngược.
  const sy = y
  for (let x = 0; x < W; x++) {
    let sx = flipX ? W - 1 - x : x
    sx = (((sx + shiftPx) % W) + W) % W
    const i = (sy * W + sx) * ch
    const o = (y * W + x) * 3
    for (let c = 0; c < 3; c++) {
      const v = Math.max(0, (data[i + c] - black) / (white - black))
      out[o + c] = Math.round(255 * Math.min(1, Math.pow(v, 1 / 2.2)))
    }
  }
}

await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 84, effort: 5 }).toFile(output)
console.log(`→ ${output}  ${(fs.statSync(output).size / 1e6).toFixed(2)} MB`)
