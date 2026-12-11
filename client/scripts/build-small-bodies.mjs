#!/usr/bin/env node
/**
 * Dựng dữ liệu vật thể nhỏ (tiểu hành tinh + sao chổi) cho lớp điểm GPU của Explore.
 *
 * Nguồn: NASA/JPL Small-Body Database Query API (công khai)
 *   https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html
 *
 * Kết quả (client/public/data/small-bodies/v1/):
 *   elements.bin  Float32 × 8 mỗi vật: a(AU), e, i, Ω, ω (rad), M0 (rad tại epoch chung), n (rad/ngày), classCode
 *   names.json    tên hiển thị theo cùng thứ tự (nạp lười khi người dùng click)
 *   meta.json     số lượng, epoch chung (JD TDB), bảng mã lớp, nhóm hiển thị, nguồn + ngày tải
 *
 * Chạy:  node scripts/build-small-bodies.mjs [--cache <thư mục tạm>]
 * Dữ liệu tải về chỉ được JSON.parse, không thực thi.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(here, '../public/data/small-bodies/v1')
const cacheArg = process.argv.indexOf('--cache')
const cacheDir = path.resolve(cacheArg > 0 ? process.argv[cacheArg + 1] : path.resolve(here, '../.tmp/sbdb'))

const API = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api'
const GAUSS_K = 0.01720209895 // rad/ngày, hằng số hấp dẫn Gauss
const DEG = Math.PI / 180
const TWO_PI = Math.PI * 2

/** Các tập cần lấy — mỗi tập một truy vấn. */
const QUERIES = [
  { key: 'bright', label: 'Tiểu hành tinh sáng (H < 15.2)', kind: 'a', cdata: { AND: ['H|LT|15.2'] } },
  { key: 'neo', label: 'Gần Trái Đất (H < 20)', kind: 'a', group: 'neo', cdata: { AND: ['H|LT|20'] } },
  { key: 'tjn', label: 'Trojan Sao Mộc', kind: 'a', klass: 'TJN' },
  { key: 'outer', label: 'Centaur + ngoài Sao Hải Vương', kind: 'a', klass: 'CEN,TNO' },
  { key: 'comets', label: 'Sao chổi tuần hoàn', kind: 'c', cdata: { AND: ['e|LT|1'] } },
]
const ASTEROID_FIELDS = ['full_name', 'a', 'e', 'i', 'om', 'w', 'ma', 'epoch', 'H', 'class']
const COMET_FIELDS = ['full_name', 'q', 'e', 'i', 'om', 'w', 'tp', 'epoch', 'class']

/** Mã lớp SBDB → số (thứ tự cố định, ghi trong meta.json). */
const CLASSES = [
  'MBA', 'IMB', 'OMB', 'MCA', 'APO', 'ATE', 'AMO', 'IEO', 'TJN', 'CEN', 'TNO', 'PAA', 'HYA', 'AST',
  'JFc', 'JFC', 'HTC', 'ETc', 'CTc', 'COM', 'PAR', 'HYP',
]
/** Nhóm hiển thị (màu + bật/tắt trên UI). */
const GROUPS = [
  { id: 'main-belt', labelVi: 'Vành đai chính', classes: ['MBA', 'IMB', 'OMB', 'MCA'], color: '#9aa4b2' },
  { id: 'neo', labelVi: 'Gần Trái Đất', classes: ['APO', 'ATE', 'AMO', 'IEO'], color: '#f59e0b' },
  { id: 'trojan', labelVi: 'Trojan Sao Mộc', classes: ['TJN'], color: '#34d399' },
  { id: 'outer', labelVi: 'Centaur & ngoài Sao Hải Vương', classes: ['CEN', 'TNO', 'PAA', 'HYA'], color: '#60a5fa' },
  { id: 'comet', labelVi: 'Sao chổi', classes: ['JFc', 'JFC', 'HTC', 'ETc', 'CTc', 'COM', 'PAR', 'HYP'], color: '#e879f9' },
  { id: 'other', labelVi: 'Khác', classes: ['AST'], color: '#a3a3a3' },
]

function queryUrl(q) {
  const p = new URLSearchParams()
  p.set('fields', (q.kind === 'c' ? COMET_FIELDS : ASTEROID_FIELDS).join(','))
  p.set('sb-kind', q.kind)
  if (q.group) p.set('sb-group', q.group)
  if (q.klass) p.set('sb-class', q.klass)
  if (q.cdata) p.set('sb-cdata', JSON.stringify(q.cdata))
  p.set('full-prec', 'true')
  return `${API}?${p}`
}

async function fetchSet(q) {
  const file = path.join(cacheDir, `${q.key}.json`)
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  const url = queryUrl(q)
  process.stdout.write(`↓ ${q.label}… `)
  const res = await fetch(url, { headers: { 'User-Agent': 'astro-edu-build/1.0' } })
  if (!res.ok) throw new Error(`${q.key}: HTTP ${res.status}`)
  const text = await res.text()
  writeFileSync(file, text)
  const json = JSON.parse(text)
  console.log(`${json.count} vật`)
  return json
}

function num(v) {
  const x = Number(v)
  return Number.isFinite(x) ? x : NaN
}

function normAngle(r) {
  const m = r % TWO_PI
  return m < 0 ? m + TWO_PI : m
}

async function main() {
  mkdirSync(cacheDir, { recursive: true })
  mkdirSync(outDir, { recursive: true })

  const rows = [] // { name, a, e, i, om, w, ma, epoch, cls }
  const seen = new Set()
  for (const q of QUERIES) {
    const json = await fetchSet(q)
    const idx = Object.fromEntries(json.fields.map((f, k) => [f, k]))
    for (const r of json.data) {
      const name = String(r[idx.full_name] || '').trim()
      if (!name || seen.has(name)) continue
      const e = num(r[idx.e])
      if (!(e >= 0 && e < 1)) continue
      let a, ma
      if (q.kind === 'c') {
        const qPer = num(r[idx.q])
        a = qPer / (1 - e)
        const n = GAUSS_K / Math.pow(a, 1.5)
        ma = (n * (num(r[idx.epoch]) - num(r[idx.tp]))) / DEG // độ
      } else {
        a = num(r[idx.a])
        ma = num(r[idx.ma])
      }
      const row = {
        name,
        a,
        e,
        i: num(r[idx.i]),
        om: num(r[idx.om]),
        w: num(r[idx.w]),
        ma,
        epoch: num(r[idx.epoch]),
        cls: String(r[idx.class] || 'AST'),
      }
      if (![row.a, row.i, row.om, row.w, row.ma, row.epoch].every(Number.isFinite)) continue
      if (!(row.a > 0.05 && row.a < 2000)) continue
      seen.add(name)
      rows.push(row)
    }
  }

  // Epoch chung = trung vị epoch (phần lớn vật có cùng epoch osculating của JPL).
  const epochs = rows.map((r) => r.epoch).sort((x, y) => x - y)
  const epochJd = epochs[Math.floor(epochs.length / 2)]

  const STRIDE = 8
  const buf = new Float32Array(rows.length * STRIDE)
  const names = new Array(rows.length)
  const groupCounts = Object.fromEntries(GROUPS.map((g) => [g.id, 0]))
  rows.forEach((r, k) => {
    const n = GAUSS_K / Math.pow(r.a, 1.5)
    // Lan truyền mean anomaly về epoch chung để GPU chỉ cần M = M0 + n·(t − epoch).
    const m0 = normAngle(r.ma * DEG + n * (epochJd - r.epoch))
    let code = CLASSES.indexOf(r.cls)
    if (code < 0) code = CLASSES.indexOf('AST')
    const o = k * STRIDE
    buf[o] = r.a
    buf[o + 1] = r.e
    buf[o + 2] = r.i * DEG
    buf[o + 3] = r.om * DEG
    buf[o + 4] = r.w * DEG
    buf[o + 5] = m0
    buf[o + 6] = n
    buf[o + 7] = code
    names[k] = r.name
    const g = GROUPS.find((gg) => gg.classes.includes(CLASSES[code]))
    if (g) groupCounts[g.id]++
  })

  writeFileSync(path.join(outDir, 'elements.bin'), Buffer.from(buf.buffer))
  writeFileSync(path.join(outDir, 'names.json'), JSON.stringify(names))
  const meta = {
    version: 1,
    count: rows.length,
    stride: STRIDE,
    fields: ['aAu', 'e', 'iRad', 'nodeRad', 'periRad', 'm0Rad', 'nRadPerDay', 'classCode'],
    epochJd,
    classes: CLASSES,
    groups: GROUPS,
    groupCounts,
    source: 'NASA/JPL Small-Body Database Query API (ssd-api.jpl.nasa.gov/sbdb_query.api)',
    queries: QUERIES.map((q) => q.label),
    builtAt: new Date().toISOString(),
  }
  writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify(meta, null, 2))
  console.log(`✓ ${rows.length} vật thể, epoch JD ${epochJd}`)
  console.log('  ' + Object.entries(groupCounts).map(([k, v]) => `${k}: ${v}`).join(', '))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
