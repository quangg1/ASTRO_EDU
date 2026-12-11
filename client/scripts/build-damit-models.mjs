#!/usr/bin/env node
/**
 * Chuyển mô hình hình dạng tiểu hành tinh của DAMIT thành file nhị phân nhỏ, tải theo nhu cầu.
 *
 * Nguồn: DAMIT — Database of Asteroid Models from Inversion Techniques (damit.cuni.cz), CC BY 4.0.
 * Bắt buộc ghi nguồn: trích bài báo gốc của từng mô hình + Ďurech, Sidorin & Kaasalainen (2010),
 * A&A 513, A46, và dẫn link tới DAMIT — cả khi dùng ngoài mục đích khoa học.
 *
 *   node scripts/build-damit-models.mjs --damit <thư mục giải nén …/files> --tables <thư mục csv> \
 *        --names <public/data/small-bodies/v1/names.json> --out <thư mục xuất>
 *
 * Đầu vào: files/asteroid_<id>/model_<mid>/{shape.txt, spin.txt}; bảng asteroids.csv,
 * references.csv, asteroid_models_references.csv (exports/table/* của DAMIT).
 * Đầu ra (models/damit/v1/):
 *   <số hiệu>.bin  Uint16 [nv, nf] · Int16 [3·nv] đỉnh (chuẩn hoá bán kính lớn nhất = 32767) · Uint16 [3·nf] mặt
 *   index.json     số hiệu → [modelId, nv, nf, λ, β, P(giờ), JD0, φ0, [chỉ số tài liệu]] + bảng tài liệu
 * Mỗi tiểu hành tinh lấy MỘT mô hình (id lớn nhất = mới nhất). Chỉ xuất các vật có trong tập
 * vật thể nhỏ đang hiển thị (names.json) để không tải thừa.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const arg = (k) => {
  const i = process.argv.indexOf(k)
  if (i < 0) throw new Error(`thiếu ${k}`)
  return path.resolve(process.argv[i + 1])
}
const damitDir = arg('--damit')
const tablesDir = arg('--tables')
const namesFile = arg('--names')
const outDir = path.join(arg('--out'), 'models', 'damit', 'v1')
mkdirSync(outDir, { recursive: true })

/** CSV có ngoặc kép + xuống dòng trong ô. */
function parseCsv(text) {
  text = text.replace(/^﻿/, '')
  const rows = []
  let row = []
  let cell = ''
  let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  const [head, ...body] = rows.filter((r) => r.length > 1)
  return body.map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ''])))
}

const table = (n) => parseCsv(readFileSync(path.join(tablesDir, `${n}.csv`), 'utf8'))
const asteroids = new Map(table('asteroids').map((a) => [a.id, a]))
const references = new Map(table('references').map((r) => [r.id, r]))
const modelRefs = new Map()
for (const l of table('asteroid_models_references')) {
  if (!modelRefs.has(l.asteroid_model_id)) modelRefs.set(l.asteroid_model_id, [])
  modelRefs.get(l.asteroid_model_id).push(l.reference_id)
}

const shown = new Set(
  JSON.parse(readFileSync(namesFile, 'utf8'))
    .map((n) => (String(n).trim().match(/^(\d+)\s/) || [])[1])
    .filter(Boolean),
)

function parseShape(file) {
  const nums = readFileSync(file, 'utf8').trim().split(/\s+/).map(Number)
  const nv = nums[0]
  const nf = nums[1]
  if (!(nv > 3 && nf > 3 && nv < 65535) || nums.length < 2 + nv * 3 + nf * 3) return null
  const v = nums.slice(2, 2 + nv * 3)
  const f = nums.slice(2 + nv * 3, 2 + nv * 3 + nf * 3).map((x) => x - 1) // 1-based → 0-based
  if (f.some((x) => !(x >= 0 && x < nv))) return null
  return { nv, nf, v, f }
}

function parseSpin(file) {
  const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/)
  const [lam, beta, period] = lines[0].trim().split(/\s+/).map(Number)
  const [jd0, phi0] = (lines[1] || '').trim().split(/\s+/).map(Number)
  // Vật "lộn nhào" (tumbler) có định dạng khác → bỏ.
  if (![lam, beta, period, jd0].every(Number.isFinite) || !(period > 0)) return null
  return { lam, beta, period, jd0, phi0: Number.isFinite(phi0) ? phi0 : 0 }
}

const refIndex = new Map()
const refList = []
const refIdx = (id) => {
  if (!refIndex.has(id)) {
    const r = references.get(id)
    if (!r) return -1
    refIndex.set(id, refList.length)
    refList.push([r.author_short || r.author, Number(r.year) || 0, r.bibcode || '', r.url || ''])
  }
  return refIndex.get(id)
}

const bodies = {}
let written = 0
let bytes = 0
let skipped = 0
for (const dir of readdirSync(damitDir)) {
  const astId = dir.replace('asteroid_', '')
  const a = asteroids.get(astId)
  const num = a?.number
  if (!num || !shown.has(num)) continue
  const models = readdirSync(path.join(damitDir, dir))
    .filter((d) => d.startsWith('model_'))
    .map((d) => Number(d.slice(6)))
    .sort((x, y) => y - x)
  let done = false
  for (const mid of models) {
    const mdir = path.join(damitDir, dir, `model_${mid}`)
    if (!existsSync(path.join(mdir, 'shape.txt')) || !existsSync(path.join(mdir, 'spin.txt'))) continue
    const shape = parseShape(path.join(mdir, 'shape.txt'))
    const spin = parseSpin(path.join(mdir, 'spin.txt'))
    if (!shape || !spin) continue
    let maxR = 0
    for (let i = 0; i < shape.nv; i++) {
      maxR = Math.max(maxR, Math.hypot(shape.v[i * 3], shape.v[i * 3 + 1], shape.v[i * 3 + 2]))
    }
    if (!(maxR > 0)) continue
    const buf = Buffer.alloc(4 + shape.nv * 6 + shape.nf * 6)
    buf.writeUInt16LE(shape.nv, 0)
    buf.writeUInt16LE(shape.nf, 2)
    let o = 4
    for (let i = 0; i < shape.nv * 3; i++, o += 2) {
      buf.writeInt16LE(Math.round((shape.v[i] / maxR) * 32767), o)
    }
    for (let i = 0; i < shape.nf * 3; i++, o += 2) buf.writeUInt16LE(shape.f[i], o)
    writeFileSync(path.join(outDir, `${num}.bin`), buf)
    bytes += buf.length
    written++
    const refs = (modelRefs.get(String(mid)) || []).map(refIdx).filter((x) => x >= 0)
    bodies[num] = [
      mid,
      shape.nv,
      shape.nf,
      +spin.lam.toFixed(2),
      +spin.beta.toFixed(2),
      +spin.period.toFixed(6),
      +spin.jd0.toFixed(5),
      +spin.phi0.toFixed(3),
      refs,
    ]
    done = true
    break
  }
  if (!done) skipped++
}

const index = {
  version: 1,
  source: 'DAMIT — Database of Asteroid Models from Inversion Techniques',
  url: 'https://damit.cuni.cz/projects/damit/',
  license: 'CC BY 4.0',
  citation: 'Ďurech, J., Sidorin, V., Kaasalainen, M. (2010), A&A 513, A46',
  fields: ['modelId', 'nv', 'nf', 'poleLambdaDeg', 'poleBetaDeg', 'periodHours', 'epochJd', 'phi0Deg', 'refs'],
  refs: refList,
  bodies,
  builtAt: new Date().toISOString(),
}
writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index))
console.log(
  `✓ ${written} mô hình (${(bytes / 1048576).toFixed(1)} MB, TB ${(bytes / Math.max(1, written) / 1024).toFixed(1)} KB/vật), ` +
    `bỏ qua ${skipped}, ${refList.length} tài liệu; index ${(statSync(path.join(outDir, 'index.json')).size / 1024).toFixed(0)} KB`,
)
