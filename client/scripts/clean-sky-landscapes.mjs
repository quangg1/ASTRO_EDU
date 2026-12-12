#!/usr/bin/env node
/**
 * Làm sạch phong cảnh bầu trời (equirect 2:1 có alpha): chỉ giữ vùng đục NỐI LIỀN với mặt đất.
 *
 * Bước tách trời (build-sky-landscapes.mjs) đôi khi để sót mảnh "lơ lửng" trên trời (vệt, khối mây
 * bị coi là vật thể). Renderer từng xén mọi thứ trên ~0,7° để giấu chúng — nhưng như vậy cắt phẳng
 * luôn ngọn cây, mái nhà. Script này loang (flood fill, 8 hướng, nối vòng 360°) từ mặt đất lên:
 * cây nối với đất qua thân nên được giữ; mảnh trôi nổi thì bị xóa (alpha = 0).
 *
 *   node scripts/clean-sky-landscapes.mjs [file.webp ...]   (mặc định: public/sky/landscapes/*.webp)
 *
 * Ghi đè tại chỗ. Sau đó đồng bộ `public/sky/` lên CDN (scripts/sync-media-to-s3.ps1).
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ALPHA_SOLID = 40
const DEFAULT_DIR = 'public/sky/landscapes'

export function keepGroundConnected(alpha, W, H) {
  const horizon = Math.round(H / 2)
  const seen = new Uint8Array(W * H)
  const stack = []
  // Hạt giống: mọi điểm đục ở hàng ngay dưới chân trời và bên dưới.
  for (let y = horizon; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x
      if (alpha[i] >= ALPHA_SOLID) {
        seen[i] = 1
        stack.push(i)
      }
    }
  }
  while (stack.length) {
    const i = stack.pop()
    const x = i % W
    const y = (i / W) | 0
    for (let dy = -1; dy <= 1; dy += 1) {
      const ny = y + dy
      if (ny < 0 || ny >= H) continue
      for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue
        const nx = (x + dx + W) % W // nối vòng 360°
        const j = ny * W + nx
        if (seen[j] || alpha[j] < ALPHA_SOLID) continue
        seen[j] = 1
        stack.push(j)
      }
    }
  }
  let removed = 0
  for (let y = 0; y < horizon; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x
      if (alpha[i] > 0 && !seen[i]) {
        // Giữ viền mềm sát vùng đã giữ (mép chống răng cưa), xóa phần còn lại.
        const nearKept =
          (x > 0 && seen[i - 1]) || (x < W - 1 && seen[i + 1]) || (y < H - 1 && seen[i + W]) || (y > 0 && seen[i - W])
        if (!nearKept) {
          alpha[i] = 0
          removed += 1
        }
      }
    }
  }
  return removed
}

/**
 * "Loang màu" chống viền: điểm ảnh trời (trong suốt / bán trong suốt ở mép) vẫn mang màu trời xanh,
 * nên khi GPU lọc song tuyến hoặc thu nhỏ (mipmap) ở xa, màu xanh hòa vào mép đất thành viền/vệt xanh
 * dọc chân trời. Mỗi cột: phủ màu của điểm đất đục cao nhất lên mọi điểm phía trên nó.
 */
export function bleedGroundColor(data, W, H) {
  const horizon = Math.round(H / 2)
  let changed = 0
  for (let x = 0; x < W; x += 1) {
    let top = -1
    for (let y = 0; y < H; y += 1) {
      if (data[(y * W + x) * 4 + 3] >= 200) {
        top = y
        break
      }
    }
    if (top < 0) top = horizon
    const t = (top * W + x) * 4
    const r = data[t], g = data[t + 1], b = data[t + 2]
    for (let y = 0; y < top; y += 1) {
      const i = (y * W + x) * 4
      if (data[i] !== r || data[i + 1] !== g || data[i + 2] !== b) {
        data[i] = r
        data[i + 1] = g
        data[i + 2] = b
        changed += 1
      }
    }
  }
  return changed
}

async function cleanFile(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width
  const H = info.height
  const alpha = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i += 1) alpha[i] = data[i * 4 + 3]
  const removed = keepGroundConnected(alpha, W, H)
  for (let i = 0; i < W * H; i += 1) data[i * 4 + 3] = alpha[i]
  const bled = bleedGroundColor(data, W, H)
  if (!removed && !bled) {
    console.log(`${path.basename(file)}: sạch, không đổi`)
    return
  }
  const tmp = `${file}.tmp.webp`
  await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 90, effort: 5 })
    .toFile(tmp)
  fs.renameSync(tmp, file)
  console.log(`${path.basename(file)}: xóa ${removed} điểm ảnh lơ lửng, loang màu ${bled} điểm`)
}

const files = process.argv.slice(2)
const targets = files.length
  ? files
  : fs.readdirSync(DEFAULT_DIR).filter((f) => f.endsWith('.webp')).map((f) => path.join(DEFAULT_DIR, f))
for (const f of targets) await cleanFile(f)
