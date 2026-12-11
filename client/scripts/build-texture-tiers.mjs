#!/usr/bin/env node
/**
 * Chuẩn hoá bản đồ bề mặt (equirectangular 2:1) thành các bậc kích thước cho việc tải theo nhu cầu.
 *
 *   node scripts/build-texture-tiers.mjs --in <thư mục ảnh gốc> --out <thư mục xuất>
 *
 * Với mỗi mục trong JOBS:
 *   - cắt khung/trục nếu ảnh gốc là bản đồ có chú thích (crop), ép về đúng tỉ lệ 2:1;
 *   - xuất  textures/nasa/<name>_{256,1024,2048,4096,8192}.jpg  (không phóng to quá ảnh gốc);
 *   - xuất  textures/nasa/<name>_nasa.jpg  = bậc 2048 (thay thế trực tiếp key đang dùng);
 *   - bản đồ phụ cho Trái Đất: specular (mặt nước) từ GEBCO độ sâu, normal từ GEBCO địa hình.
 * Ghi manifest.json (nguồn, giấy phép, credit, kích thước, byte) để upload + ghi công.
 *
 * Ảnh gốc là public domain (NASA/USGS/JPL) — xem trường `license`/`credit` trong JOBS.
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const sharp = require('sharp')
sharp.cache(false)

const arg = (k, d) => {
  const i = process.argv.indexOf(k)
  return i > 0 ? process.argv[i + 1] : d
}
const inDir = path.resolve(arg('--in', '.'))
const outDir = path.resolve(arg('--out', './out'))
const texDir = path.join(outDir, 'textures', 'nasa')
mkdirSync(texDir, { recursive: true })

const TIERS = [256, 1024, 2048, 4096, 8192]
const PJ = 'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia'
const EO = 'https://assets.science.nasa.gov/content/dam/science/esd/eo'

const JOBS = [
  {
    name: 'titan',
    file: 'titan_PIA22770.jpg',
    source: `${PJ}/pia22/pia22770/PIA22770.jpg`,
    license: 'Public domain',
    credit: 'NASA/JPL-Caltech/University of Arizona (Cassini ISS, PIA22770)',
    maxTier: 4096,
  },
  {
    name: 'umbriel',
    file: 'umbriel_voyager.jpg',
    source: 'https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/image/uranus---umbriel/Uranus%20-%20Umbriel.jpg',
    license: 'Public domain',
    credit: 'NASA/JPL-Caltech, USGS (Voyager 2; partial coverage)',
  },
  {
    name: 'phoebe',
    file: 'phoebe_PIA07775.jpg',
    source: `${PJ}/pia07/pia07775/PIA07775.jpg`,
    license: 'Public domain',
    credit: 'NASA/JPL/Space Science Institute (Cassini, PIA07775)',
    // Bên trong khung toạ độ (dò bằng màu đường khung): bỏ tiêu đề, trục, thước tỉ lệ.
    crop: { left: 169, top: 164, width: 2920, height: 1480 },
  },
  {
    name: 'jupiter',
    file: 'jupiter_PIA07782.jpg',
    source: `${PJ}/pia07/pia07782/PIA07782.jpg`,
    license: 'Public domain',
    credit: 'NASA/JPL/Space Science Institute (Cassini, PIA07782)',
  },
  {
    name: 'moon',
    file: 'moon_lroc_color_poles_8k.tif',
    source: 'https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_8k.tif',
    license: 'Public domain',
    credit: "NASA's Scientific Visualization Studio (CGI Moon Kit, LRO LROC)",
    maxTier: 8192,
  },
  {
    name: 'earth_night',
    file: 'earth_night_blackmarble2016_3km.jpg',
    source: `${EO}/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg`,
    license: 'Public domain',
    credit: 'NASA Earth Observatory (Black Marble 2016, Suomi NPP VIIRS)',
    maxTier: 8192,
  },
  {
    name: 'earth_clouds',
    file: 'earth_clouds_bluemarble_2048.jpg',
    source: `${EO}/content-feature/bluemarble/images/cloud_combined_2048.jpg`,
    license: 'Public domain',
    credit: 'NASA Earth Observatory (Blue Marble, R. Stöckli)',
  },
]

async function writeTiers(job, pipelineFactory, srcWidth) {
  const outputs = []
  const max = Math.floor(Math.min(job.maxTier ?? 4096, srcWidth) / 2) * 2
  // Các bậc chuẩn ≤ max; nếu ảnh gốc lớn hơn bậc chuẩn cuối nhưng chưa tới bậc kế (vd. 3601 px)
  // thì thêm một bậc "full" bằng đúng kích thước gốc — không bao giờ phóng to.
  const plan = TIERS.filter((t) => t <= max).map((t) => ({ width: t, label: String(t) }))
  const top = plan[plan.length - 1]?.width ?? 0
  if (max > top * 1.25 || plan.length === 0) plan.push({ width: max, label: 'full' })
  for (const { width, label } of plan) {
    const file = path.join(texDir, `${job.name}_${label}.jpg`)
    await pipelineFactory()
      .resize(width, width / 2, { fit: 'fill', kernel: 'lanczos3' })
      .jpeg({ quality: width >= 4096 ? 82 : 86, mozjpeg: true, chromaSubsampling: '4:2:0' })
      .toFile(file)
    outputs.push({ width, height: width / 2, key: `textures/nasa/${path.basename(file)}`, bytes: statSync(file).size })
  }
  // Key thay thế trực tiếp cho code hiện tại: bậc 2048 (hoặc lớn nhất nếu nhỏ hơn).
  const best = outputs.find((o) => o.width === 2048) ?? outputs[outputs.length - 1]
  const dropIn = path.join(texDir, `${job.name}_nasa.jpg`)
  writeFileSync(dropIn, readFileSync(path.join(outDir, best.key)))
  outputs.push({ width: best.width, height: best.height, key: `textures/nasa/${job.name}_nasa.jpg`, bytes: best.bytes, dropIn: true })
  return outputs
}

async function processJob(job) {
  const src = path.join(inDir, job.file)
  const meta = await sharp(src, { limitInputPixels: false }).metadata()
  const factory = () => {
    let p = sharp(src, { limitInputPixels: false })
    if (job.crop) p = p.extract(job.crop)
    return p.toColourspace('srgb')
  }
  const srcWidth = job.crop ? job.crop.width : meta.width
  const outputs = await writeTiers(job, factory, srcWidth)
  return { name: job.name, source: job.source, license: job.license, credit: job.credit, sourcePx: `${meta.width}x${meta.height}`, outputs }
}

/** Specular Trái Đất: nước = trắng, đất = đen (GEBCO độ sâu: đất liền trắng, biển xám). */
async function earthSpecular() {
  const file = 'earth_bath_gebco_5400.jpg'
  const outputs = []
  for (const w of [1024, 2048]) {
    const out = path.join(texDir, `earth_specular_${w}.jpg`)
    await sharp(path.join(inDir, file))
      .greyscale()
      .resize(w, w / 2, { kernel: 'lanczos3' })
      .threshold(246) // > 246 = đất (trắng) → sau negate thành đen
      .negate({ alpha: false })
      .blur(0.6)
      .jpeg({ quality: 88 })
      .toFile(out)
    outputs.push({ width: w, height: w / 2, key: `textures/nasa/earth_specular_${w}.jpg`, bytes: statSync(out).size })
  }
  return {
    name: 'earth_specular',
    source: `${EO}/images/bmng/bathymetry/gebco_08_rev_bath_5400x2700.jpg`,
    license: 'Public domain (NASA Earth Observatory; GEBCO data, attribution)',
    credit: 'NASA Earth Observatory / GEBCO (water mask derived)',
    sourcePx: '5400x2700',
    outputs,
  }
}

/** Normal map Trái Đất (tangent space, xanh lam = phẳng) từ GEBCO địa hình bằng Sobel. */
async function earthNormal() {
  const file = 'earth_topo_gebco_5400.jpg'
  const outputs = []
  for (const w of [1024, 2048]) {
    const h = w / 2
    const { data } = await sharp(path.join(inDir, file))
      .greyscale()
      .resize(w, h, { kernel: 'lanczos3' })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const out = Buffer.alloc(w * h * 3)
    const strength = w / 1024 * 2.0
    const at = (x, y) => data[((y + h) % h) * w + ((x + w) % w)] / 255 // kinh độ quấn vòng
    for (let y = 0; y < h; y++) {
      const yc = Math.min(h - 1, Math.max(0, y))
      for (let x = 0; x < w; x++) {
        const dx =
          at(x + 1, yc - 1) + 2 * at(x + 1, yc) + at(x + 1, Math.min(h - 1, yc + 1)) -
          (at(x - 1, yc - 1) + 2 * at(x - 1, yc) + at(x - 1, Math.min(h - 1, yc + 1)))
        const dy =
          at(x - 1, Math.min(h - 1, yc + 1)) + 2 * at(x, Math.min(h - 1, yc + 1)) + at(x + 1, Math.min(h - 1, yc + 1)) -
          (at(x - 1, Math.max(0, yc - 1)) + 2 * at(x, Math.max(0, yc - 1)) + at(x + 1, Math.max(0, yc - 1)))
        let nx = -dx * strength
        let ny = dy * strength
        let nz = 1
        const l = Math.hypot(nx, ny, nz)
        nx /= l
        ny /= l
        nz /= l
        const i = (y * w + x) * 3
        out[i] = Math.round((nx * 0.5 + 0.5) * 255)
        out[i + 1] = Math.round((ny * 0.5 + 0.5) * 255)
        out[i + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      }
    }
    const file2 = path.join(texDir, `earth_normal_${w}.png`)
    await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 9 }).toFile(file2)
    outputs.push({ width: w, height: h, key: `textures/nasa/earth_normal_${w}.png`, bytes: statSync(file2).size })
  }
  return {
    name: 'earth_normal',
    source: `${EO}/images/bmng/topography/gebco_08_rev_elev_5400x2700.jpg`,
    license: 'Public domain (NASA Earth Observatory; GEBCO data, attribution)',
    credit: 'NASA Earth Observatory / GEBCO (normal map derived)',
    sourcePx: '5400x2700',
    outputs,
  }
}

const results = []
for (const job of JOBS) {
  process.stdout.write(`• ${job.name}… `)
  const r = await processJob(job)
  results.push(r)
  console.log(r.outputs.filter((o) => !o.dropIn).map((o) => `${o.width}px ${(o.bytes / 1024).toFixed(0)}K`).join(', '))
}
for (const fn of [earthSpecular, earthNormal]) {
  const r = await fn()
  results.push(r)
  console.log(`• ${r.name}… ${r.outputs.map((o) => `${o.width}px ${(o.bytes / 1024).toFixed(0)}K`).join(', ')}`)
}
writeFileSync(
  path.join(outDir, 'texture-manifest.json'),
  JSON.stringify({ version: 1, builtAt: new Date().toISOString(), tiers: TIERS, items: results }, null, 2),
)
console.log(`✓ ${results.length} bản đồ → ${texDir}`)
