#!/usr/bin/env node
/**
 * Ảnh toàn cảnh 360° (equirectangular, ví dụ Poly Haven CC0 "Tonemapped JPG")
 * → phong cảnh cho chế độ Bầu trời: bầu trời trong suốt, mặt đất giữ nguyên, 4096×2048 WebP có alpha.
 *
 *   node scripts/build-sky-landscapes.mjs <thư-mục-jpg-vào> <thư-mục-ra> [id ...]
 *
 * Cách tách trời: dò từng cột từ thiên đỉnh xuống; điểm ảnh liền mạch về màu với trời phía trên
 * (sáng, xanh hoặc trắng mây) là trời; gặp vật thể (núi, cây, nhà) thì dừng. Đường chân trời
 * (giữa ảnh) trở xuống luôn là đất. Sau đó lọc trung vị đường viền + làm mềm mép 2 px.
 * Chạy tiếp `node scripts/clean-sky-landscapes.mjs` để xóa mảnh trời bị sót lơ lửng (renderer không còn xén theo độ cao).
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const OUT_W = 4096
const OUT_H = 2048

const [inDir, outDir, ...only] = process.argv.slice(2)
if (!inDir || !outDir) {
  console.error('Dùng: node scripts/build-sky-landscapes.mjs <in-dir> <out-dir> [id ...]')
  process.exit(1)
}
fs.mkdirSync(outDir, { recursive: true })

function lum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b)
  return s[s.length >> 1]
}

async function processOne(file) {
  const id = path.basename(file, path.extname(file))
  const { data } = await sharp(file)
    .resize(OUT_W, OUT_H, { fit: 'fill', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const W = OUT_W
  const H = OUT_H
  // Đường chân trời ở giữa ảnh; cho trời "ăn" xuống thêm ~0,3° để không còn viền trời sát mặt đất.
  const horizonY = Math.round(H / 2 + (H / 180) * 0.3)
  const px = (x, y) => (y * W + x) * 3

  // Màu thiên đỉnh tham chiếu (2% hàng trên cùng).
  let zr = 0, zg = 0, zb = 0, zn = 0
  for (let y = 0; y < Math.round(H * 0.02); y++) {
    for (let x = 0; x < W; x += 4) {
      const i = px(x, y)
      zr += data[i]; zg += data[i + 1]; zb += data[i + 2]; zn++
    }
  }
  zr /= zn; zg /= zn; zb /= zn
  const zenithLum = lum(zr, zg, zb)
  const minSkyLum = Math.max(35, zenithLum * 0.35)

  // Mây: rất sáng, gần như không màu, và cao hơn 6° (để không xoá đồi tuyết sát chân trời).
  const cloudMaxY = horizonY - Math.round((H / 180) * 6)
  const cloudLike = (r, g, b, y) =>
    y < cloudMaxY && lum(r, g, b) > 165 && Math.max(r, g, b) - Math.min(r, g, b) < 45 && b >= r * 0.9

  // skyline[x] = hàng đầu tiên là đất (trên đó là trời).
  const skyline = new Int32Array(W)
  for (let x = 0; x < W; x++) {
    let pr = zr, pg = zg, pb = zb
    let ground = horizonY
    let miss = 0
    for (let y = 0; y < horizonY; y++) {
      const i = px(x, y)
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const L = lum(r, g, b)
      const dPrev = Math.hypot(r - pr, g - pg, b - pb)
      const bluish = b >= r * 0.88 - 6 // trời xanh / mây trắng — đất, đá, lá cây thường ngả đỏ-vàng-lục
      const skyLike = (dPrev < 30 && L > minSkyLum && bluish) || cloudLike(r, g, b, y)
      if (skyLike) {
        miss = 0
        pr += (r - pr) * 0.35; pg += (g - pg) * 0.35; pb += (b - pb) * 0.35
      } else if (++miss >= 3) {
        // Vật mảnh nằm ngang (dây điện, xà ngang ≤ 8 px): nếu ngay dưới trời tiếp tục thì nhảy qua.
        let resume = -1
        for (let k = 1; k <= 8 && y + k < horizonY; k++) {
          const j = px(x, y + k)
          const rr = data[j], gg = data[j + 1], bb = data[j + 2]
          if (Math.hypot(rr - pr, gg - pg, bb - pb) < 24 && lum(rr, gg, bb) > minSkyLum && bb >= rr * 0.88 - 6) {
            resume = y + k
            break
          }
        }
        if (resume > 0) {
          y = resume - 1
          miss = 0
          continue
        }
        ground = y - 2
        break
      }
    }
    skyline[x] = Math.max(0, ground)
  }

  // Lọc trung vị 5 cột: bỏ gai nhiễu, giữ cột điện / thân cây (rộng hơn vài px).
  const smooth = new Int32Array(W)
  for (let x = 0; x < W; x++) {
    const win = []
    for (let k = -2; k <= 2; k++) win.push(skyline[(x + k + W) % W])
    smooth[x] = median(win)
  }

  // Mặt nạ trời ban đầu từ đường viền.
  const sky = new Uint8Array(W * H)
  for (let x = 0; x < W; x++) for (let y = 0; y < smooth[x]; y++) sky[y * W + x] = 1

  // Loang 2 chiều: trời bị kẹt dưới vật mảnh (cột đèn, tháp, cành cây) nhưng thông ngang với trời
  // thì lấp vào — điểm kề có màu gần giống và vẫn "giống trời".
  const queue = new Int32Array(W * horizonY)
  let qh = 0, qt = 0
  for (let y = 0; y < horizonY; y++) for (let x = 0; x < W; x++) if (sky[y * W + x]) queue[qt++] = y * W + x
  // Màu trời trung bình theo từng hàng (độ cao) — chỉ lấp điểm gần màu trời ở đúng độ cao đó,
  // để không "ăn" vào tuyết, tường xám nhạt sát chân trời.
  const rowSky = new Float32Array(horizonY * 3)
  let last = [zr, zg, zb]
  for (let y = 0; y < horizonY; y++) {
    let r = 0, g = 0, b = 0, n = 0
    for (let x = 0; x < W; x += 2) {
      const p = y * W + x
      if (!sky[p]) continue
      const i = p * 3
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++
    }
    if (n > 20) last = [r / n, g / n, b / n]
    rowSky[y * 3] = last[0]; rowSky[y * 3 + 1] = last[1]; rowSky[y * 3 + 2] = last[2]
  }
  const isSkyColor = (i, y) => {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    if (cloudLike(r, g, b, y)) return true
    if (!(lum(r, g, b) > minSkyLum && b >= r * 0.88 - 6)) return false
    return Math.hypot(r - rowSky[y * 3], g - rowSky[y * 3 + 1], b - rowSky[y * 3 + 2]) < 30
  }
  while (qh < qt) {
    const p = queue[qh++]
    const y = (p / W) | 0
    const x = p - y * W
    const ip = p * 3
    const nbs = [y > 0 ? p - W : -1, y + 1 < horizonY ? p + W : -1, x > 0 ? p - 1 : p + W - 1, x + 1 < W ? p + 1 : p - W + 1]
    for (const n of nbs) {
      if (n < 0 || sky[n]) continue
      const ni = n * 3
      if (!isSkyColor(ni, (n / W) | 0)) continue
      if (Math.hypot(data[ni] - data[ip], data[ni + 1] - data[ip + 1], data[ni + 2] - data[ip + 2]) > 16) continue
      sky[n] = 1
      queue[qt++] = n
    }
  }

  // Ghép RGBA; mép làm mềm bằng blur nhẹ trên kênh alpha.
  const alpha = Buffer.alloc(W * H)
  let skyPx = 0
  for (let p = 0; p < W * H; p++) {
    alpha[p] = sky[p] ? 0 : 255
    if (sky[p]) skyPx++
  }
  // Làm mềm mép: box blur 3×3 tách hai chiều (tự viết — tránh sharp đổi số kênh khi blur ảnh 1 kênh).
  const tmp = new Float32Array(W * H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x
      tmp[p] = (alpha[y * W + ((x - 1 + W) % W)] + alpha[p] + alpha[y * W + ((x + 1) % W)]) / 3
    }
  }
  const alphaSoft = Buffer.alloc(W * H)
  for (let y = 0; y < H; y++) {
    const yu = Math.max(0, y - 1)
    const yd = Math.min(H - 1, y + 1)
    for (let x = 0; x < W; x++) {
      alphaSoft[y * W + x] = Math.round((tmp[yu * W + x] + tmp[y * W + x] + tmp[yd * W + x]) / 3)
    }
  }
  const out = Buffer.alloc(W * H * 4)
  for (let p = 0; p < W * H; p++) {
    const i = p * 3
    const o = p * 4
    out[o] = data[i]; out[o + 1] = data[i + 1]; out[o + 2] = data[i + 2]
    out[o + 3] = alphaSoft[p]
  }

  const dest = path.join(outDir, `${id}.webp`)
  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 90, effort: 5 })
    .toFile(dest)
  const st = fs.statSync(dest)
  const meanSkyline = smooth.reduce((s, v) => s + v, 0) / W
  console.log(
    `${id.padEnd(24)} → ${path.basename(dest)}  ${(st.size / 1e6).toFixed(2)} MB  ` +
      `trời ${((skyPx / (W * H)) * 100).toFixed(1)}%  đường viền TB ${(90 - (meanSkyline / H) * 180).toFixed(1)}° trên chân trời`,
  )
}

const files = fs
  .readdirSync(inDir)
  .filter((f) => /\.(jpe?g|png)$/i.test(f))
  .filter((f) => !only.length || only.includes(path.basename(f, path.extname(f))))
for (const f of files) await processOne(path.join(inDir, f))
