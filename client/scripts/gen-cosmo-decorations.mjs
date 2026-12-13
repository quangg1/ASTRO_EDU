#!/usr/bin/env node
/**
 * Sinh bộ khung trang trí ảnh đại diện chủ đề thiên văn (tác phẩm gốc của Cosmo Learn).
 * Mỗi khung là một SVG động 200×200: ảnh đại diện nằm giữa (bán kính 72), khung vẽ ở vành ngoài.
 * Hiệu ứng dùng SMIL / CSS keyframes nên chạy được khi nhúng bằng <img>.
 *
 *   node scripts/gen-cosmo-decorations.mjs [thư-mục-đích]
 * Mặc định ghi vào public/decorations/categories/<danh-mục>/overlays/ (đồng bộ lên S3 cùng đường dẫn).
 */
import fs from 'node:fs'
import path from 'node:path'

const OUT = process.argv[2] || 'public/decorations/categories'

/** Số giả ngẫu nhiên có hạt giống — file sinh ra luôn giống nhau. */
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
const f = (n) => Number(n.toFixed(2))
const polar = (r, deg) => [f(100 + r * Math.cos((deg * Math.PI) / 180)), f(100 + r * Math.sin((deg * Math.PI) / 180))]

/** Sao lấp lánh rải ở vành ngoài (r 76–98). */
function stars(seed, n, { rMin = 76, rMax = 98, color = '#fff', from = 0, to = 360 } = {}) {
  const r = rng(seed)
  let out = ''
  for (let i = 0; i < n; i++) {
    const [x, y] = polar(rMin + r() * (rMax - rMin), from + r() * (to - from))
    const size = f(0.5 + r() * 1.3)
    const dur = f(1.6 + r() * 2.6)
    const begin = f(r() * 3)
    out += `<circle cx="${x}" cy="${y}" r="${size}" fill="${color}"><animate attributeName="opacity" values="0.15;1;0.15" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`
  }
  return out
}

/** Ngôi sao 4 cánh (lóe sáng). */
function sparkle(x, y, s, color, dur, begin = 0) {
  return `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" fill="${color}"><animate attributeName="opacity" values="0;1;0" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};45 ${x} ${y}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></path>`
}

const svg = (defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="512" height="512">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>\n`

const spin = (dur, dir = 1) =>
  `<animateTransform attributeName="transform" type="rotate" from="0 100 100" to="${360 * dir} 100 100" dur="${dur}s" repeatCount="indefinite"/>`

const DECORATIONS = {
  'he-mat-troi': {
    // Vành đai Sao Thổ: nửa trước của vành vắt ngang phía dưới ảnh, một vệ tinh chạy quanh.
    vanh_dai_sao_tho: () =>
      svg(
        `<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#fde68a" stop-opacity="0.1"/><stop offset="0.25" stop-color="#fcd34d"/><stop offset="0.5" stop-color="#fff7d6"/><stop offset="0.75" stop-color="#f59e0b"/><stop offset="1" stop-color="#fde68a" stop-opacity="0.1"/></linearGradient>
         <filter id="b"><feGaussianBlur stdDeviation="2.2"/></filter>`,
        `<g transform="rotate(-12 100 100)">
          <path d="M8 122 A92 30 0 0 0 192 122" fill="none" stroke="#f59e0b" stroke-width="12" opacity="0.35" filter="url(#b)"/>
          <path d="M8 122 A92 30 0 0 0 192 122" fill="none" stroke="url(#g)" stroke-width="9" stroke-linecap="round"/>
          <path d="M16 122 A84 24 0 0 0 184 122" fill="none" stroke="#7c5a14" stroke-width="1.2" opacity="0.7"/>
          <path d="M8 122 A92 30 0 0 0 192 122" fill="none" stroke="#fffbeb" stroke-width="1.4" stroke-dasharray="3 14" opacity="0.9"><animate attributeName="stroke-dashoffset" from="0" to="-170" dur="6s" repeatCount="indefinite"/></path>
          <circle r="4.2" fill="#e2e8f0"><animateMotion dur="7s" repeatCount="indefinite" path="M8 122 A92 30 0 0 0 192 122 A92 30 0 0 0 8 122"/><animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.48;0.52;0.96;1" dur="7s" repeatCount="indefinite"/></circle>
        </g>${stars(11, 14, { from: 180, to: 360 })}${sparkle(168, 44, 6, '#fef3c7', 2.4)}${sparkle(30, 62, 4, '#fff', 3.1, 1)}`,
      ),
    // Ba quỹ đạo tròn, mỗi quỹ đạo một hành tinh chạy với tốc độ riêng.
    quy_dao_hanh_tinh: () =>
      svg(
        `<radialGradient id="p1"><stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#0284c7"/></radialGradient><radialGradient id="p2"><stop offset="0" stop-color="#fed7aa"/><stop offset="1" stop-color="#c2410c"/></radialGradient><radialGradient id="p3"><stop offset="0" stop-color="#fef08a"/><stop offset="1" stop-color="#ca8a04"/></radialGradient>`,
        `<circle cx="100" cy="100" r="79" fill="none" stroke="#7dd3fc" stroke-width="0.8" opacity="0.55"/>
         <circle cx="100" cy="100" r="87" fill="none" stroke="#fdba74" stroke-width="0.8" opacity="0.45" stroke-dasharray="2 4"/>
         <circle cx="100" cy="100" r="95" fill="none" stroke="#fde047" stroke-width="0.8" opacity="0.4"/>
         <g>${spin(9)}<circle cx="179" cy="100" r="5" fill="url(#p1)"/><circle cx="179" cy="100" r="8" fill="#38bdf8" opacity="0.25"/></g>
         <g>${spin(15, -1)}<circle cx="100" cy="13" r="4" fill="url(#p2)"/></g>
         <g>${spin(24)}<circle cx="32.8" cy="167.2" r="6" fill="url(#p3)"/><ellipse cx="32.8" cy="167.2" rx="10" ry="2.6" fill="none" stroke="#fef9c3" stroke-width="1" transform="rotate(-25 32.8 167.2)"/></g>
         ${stars(23, 10)}`,
      ),
    // Vầng nhật hoa: tia lửa xoay chậm, quầng sáng thở.
    nhat_hoa: () => {
      let rays = ''
      for (let i = 0; i < 24; i++) {
        const a = i * 15
        const len = i % 2 ? 13 : 22
        const [x1, y1] = polar(75, a)
        const [x2, y2] = polar(75 + len, a + 4)
        const [x3, y3] = polar(75, a + 8)
        rays += `<path d="M${x1} ${y1} Q${x2} ${y2} ${x3} ${y3}Z" fill="url(#f)"/>`
      }
      return svg(
        `<radialGradient id="f" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="100"><stop offset="0.72" stop-color="#fff7ed"/><stop offset="0.82" stop-color="#fb923c"/><stop offset="1" stop-color="#dc2626" stop-opacity="0"/></radialGradient>
         <filter id="b"><feGaussianBlur stdDeviation="3"/></filter>`,
        `<circle cx="100" cy="100" r="78" fill="none" stroke="#f97316" stroke-width="10" filter="url(#b)"><animate attributeName="opacity" values="0.35;0.8;0.35" dur="3s" repeatCount="indefinite"/></circle>
         <g>${spin(40)}${rays}</g>
         <g opacity="0.6">${spin(26, -1)}${rays.replace(/url\(#f\)/g, '#fdba74')}</g>
         <circle cx="100" cy="100" r="74.5" fill="none" stroke="#fff7ed" stroke-width="2"/>`,
      )
    },
    // Sao chổi chạy quanh ảnh, đuôi luôn kéo phía sau.
    sao_choi: () =>
      svg(
        `<linearGradient id="t" gradientUnits="userSpaceOnUse" x1="100" y1="14" x2="25" y2="57"><stop offset="0" stop-color="#f0f9ff"/><stop offset="0.35" stop-color="#38bdf8" stop-opacity="0.75"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="1.8"/></filter>`,
        `<circle cx="100" cy="100" r="86" fill="none" stroke="#bae6fd" stroke-width="0.6" opacity="0.3" stroke-dasharray="1 5"/>
         <g>${spin(6)}
           <path d="M100 14 A86 86 0 0 0 25.5 57" fill="none" stroke="url(#t)" stroke-width="9" stroke-linecap="round" filter="url(#b)"/>
           <path d="M100 14 A86 86 0 0 0 25.5 57" fill="none" stroke="url(#t)" stroke-width="3" stroke-linecap="round"/>
           <circle cx="100" cy="14" r="5" fill="#f0f9ff"/><circle cx="100" cy="14" r="9" fill="#7dd3fc" opacity="0.35"/>
         </g>${stars(37, 16)}`,
      ),
    // Lỗ đen: đĩa bồi tụ nghiêng xoáy quanh ảnh, vòng photon sáng.
    lo_den: () =>
      svg(
        `<linearGradient id="d" x1="0" x2="1"><stop offset="0" stop-color="#7c2d12" stop-opacity="0"/><stop offset="0.3" stop-color="#f97316"/><stop offset="0.5" stop-color="#fff7ed"/><stop offset="0.7" stop-color="#f59e0b"/><stop offset="1" stop-color="#7c2d12" stop-opacity="0"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="2.5"/></filter>`,
        `<circle cx="100" cy="100" r="76" fill="none" stroke="#fdba74" stroke-width="2.2"><animate attributeName="opacity" values="0.5;1;0.5" dur="2.4s" repeatCount="indefinite"/></circle>
         <circle cx="100" cy="100" r="79" fill="none" stroke="#f97316" stroke-width="6" opacity="0.4" filter="url(#b)"/>
         <g transform="rotate(8 100 100)">
           <path d="M6 122 A94 28 0 0 0 194 122" fill="none" stroke="#ea580c" stroke-width="14" opacity="0.4" filter="url(#b)"/>
           <path d="M6 122 A94 28 0 0 0 194 122" fill="none" stroke="url(#d)" stroke-width="8" stroke-linecap="round"/>
           <path d="M6 122 A94 28 0 0 0 194 122" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="10 22" opacity="0.85"><animate attributeName="stroke-dashoffset" from="0" to="-320" dur="3.2s" repeatCount="indefinite"/></path>
           <path d="M6 122 A94 28 0 0 0 194 122" fill="none" stroke="#fed7aa" stroke-width="3" stroke-dasharray="4 30" opacity="0.7"><animate attributeName="stroke-dashoffset" from="0" to="-340" dur="5s" repeatCount="indefinite"/></path>
         </g>${stars(41, 8, { from: 190, to: 350, color: '#fed7aa' })}`,
      ),
  },
  'bau-troi-dem': {
    // Vòng chòm sao: các sao nối nhau thành vòng, lấp lánh, xoay rất chậm.
    vong_chom_sao: () => {
      const r = rng(7)
      const pts = []
      for (let i = 0; i < 14; i++) pts.push(polar(80 + r() * 15, i * (360 / 14) + r() * 12))
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ') + 'Z'
      const dots = pts
        .map(
          ([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 2.6 : 1.7}" fill="#e0f2fe"><animate attributeName="opacity" values="0.4;1;0.4" dur="${f(1.8 + r() * 2)}s" begin="${f(r() * 2)}s" repeatCount="indefinite"/></circle>${i % 3 === 0 ? `<circle cx="${x}" cy="${y}" r="5" fill="#38bdf8" opacity="0.25"/>` : ''}`,
        )
        .join('')
      return svg(
        '',
        `<g>${spin(90)}<path d="${line}" fill="none" stroke="#7dd3fc" stroke-width="0.9" opacity="0.75" stroke-linejoin="round"/>${dots}</g>${stars(53, 18, { color: '#bae6fd' })}`,
      )
    },
    // Mưa sao băng: các vệt sáng lao chéo qua vành khung.
    mua_sao_bang: () => {
      const r = rng(19)
      let m = ''
      for (let i = 0; i < 7; i++) {
        const [x, y] = polar(82 + r() * 12, 200 + r() * 130)
        const dur = f(1.4 + r() * 1.6)
        const begin = f(r() * 4)
        m += `<g opacity="0"><line x1="${x}" y1="${y}" x2="${f(x + 20)}" y2="${f(y - 14)}" stroke="url(#m)" stroke-width="2" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>
          <animateTransform attributeName="transform" type="translate" values="24 -17;-24 17" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.7;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></g>`
      }
      return svg(
        `<linearGradient id="m" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#93c5fd" stop-opacity="0"/></linearGradient>`,
        `<circle cx="100" cy="100" r="75" fill="none" stroke="#93c5fd" stroke-width="1.2" opacity="0.5"/>${stars(61, 22, { color: '#dbeafe' })}${m}`,
      )
    },
    // Cực quang: các dải sáng xanh lục – tím uốn lượn phía trên.
    cuc_quang: () =>
      svg(
        `<linearGradient id="a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399" stop-opacity="0"/><stop offset="0.5" stop-color="#34d399"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient>
         <linearGradient id="a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa" stop-opacity="0"/><stop offset="0.5" stop-color="#c084fc"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></linearGradient>
         <filter id="b"><feGaussianBlur stdDeviation="2.4"/></filter>`,
        `<g filter="url(#b)">
          <path fill="none" stroke="url(#a1)" stroke-width="16" stroke-linecap="round" d="M10 70 Q50 20 100 22 T190 70"><animate attributeName="d" dur="6s" repeatCount="indefinite" values="M10 70 Q50 20 100 22 T190 70;M10 62 Q55 8 100 16 T190 78;M10 70 Q50 20 100 22 T190 70"/><animate attributeName="opacity" values="0.55;0.95;0.55" dur="4s" repeatCount="indefinite"/></path>
          <path fill="none" stroke="url(#a2)" stroke-width="11" stroke-linecap="round" d="M4 110 Q14 40 70 14 T196 108"><animate attributeName="d" dur="8s" repeatCount="indefinite" values="M4 110 Q14 40 70 14 T196 108;M4 100 Q24 30 76 8 T196 118;M4 110 Q14 40 70 14 T196 108"/><animate attributeName="opacity" values="0.4;0.8;0.4" dur="5s" begin="1s" repeatCount="indefinite"/></path>
         </g>
         <path d="M14 150 A92 92 0 0 0 186 150" fill="none" stroke="#6ee7b7" stroke-width="1.4" opacity="0.6"/>
         ${stars(71, 16, { from: 20, to: 160 })}${stars(72, 8, { from: 200, to: 340, color: '#d1fae5' })}`,
      ),
    // Các pha Mặt Trăng xếp quanh khung, xoay chậm.
    pha_mat_trang: () => {
      let moons = ''
      for (let i = 0; i < 8; i++) {
        const [x, y] = polar(87, i * 45 - 90)
        const k = i / 8 // 0 trăng non … 0.5 trăng tròn
        const lit = (1 - Math.cos(k * 2 * Math.PI)) / 2
        const rx = f(Math.abs(Math.cos(k * 2 * Math.PI)) * 8)
        const waxing = k < 0.5
        const half = `M${x} ${y - 8} A8 8 0 0 ${waxing ? 1 : 0} ${x} ${y + 8}`
        const term = `A${rx} 8 0 0 ${(lit > 0.5) === waxing ? 1 : 0} ${x} ${y - 8}Z`
        moons += `<circle cx="${x}" cy="${y}" r="8" fill="#1e293b" stroke="#475569" stroke-width="0.6"/>${lit > 0.02 ? `<path d="${half} ${term}" fill="#f1f5f9"/>` : ''}`
      }
      return svg(
        `<filter id="b"><feGaussianBlur stdDeviation="2"/></filter>`,
        `<circle cx="100" cy="100" r="87" fill="none" stroke="#cbd5e1" stroke-width="5" opacity="0.18" filter="url(#b)"/>
         <circle cx="100" cy="100" r="87" fill="none" stroke="#94a3b8" stroke-width="0.6" opacity="0.5" stroke-dasharray="1 4"/>
         <g>${spin(60)}${moons}</g>${stars(83, 10, { rMin: 94, rMax: 99 })}`,
      )
    },
    // Tinh vân: mây màu thở nhẹ, sao lóe.
    tinh_van: () =>
      svg(
        `<radialGradient id="n1"><stop offset="0" stop-color="#f472b6" stop-opacity="0.9"/><stop offset="1" stop-color="#f472b6" stop-opacity="0"/></radialGradient><radialGradient id="n2"><stop offset="0" stop-color="#818cf8" stop-opacity="0.9"/><stop offset="1" stop-color="#818cf8" stop-opacity="0"/></radialGradient><radialGradient id="n3"><stop offset="0" stop-color="#22d3ee" stop-opacity="0.85"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
         <mask id="ring"><rect width="200" height="200" fill="#fff"/><circle cx="100" cy="100" r="70" fill="#000"/></mask>`,
        `<g mask="url(#ring)"><g>${spin(50)}
           <circle cx="38" cy="60" r="44" fill="url(#n1)"><animate attributeName="r" values="40;48;40" dur="5s" repeatCount="indefinite"/></circle>
           <circle cx="168" cy="88" r="46" fill="url(#n2)"><animate attributeName="r" values="46;38;46" dur="6s" repeatCount="indefinite"/></circle>
           <circle cx="84" cy="172" r="42" fill="url(#n3)"><animate attributeName="r" values="38;46;38" dur="7s" repeatCount="indefinite"/></circle>
           <circle cx="150" cy="30" r="30" fill="url(#n1)" opacity="0.7"/>
         </g></g>
         <circle cx="100" cy="100" r="74" fill="none" stroke="#f5d0fe" stroke-width="1" opacity="0.7"/>
         ${stars(97, 20)}${sparkle(160, 150, 7, '#fff', 2.6)}${sparkle(34, 120, 5, '#fbcfe8', 3.2, 0.8)}${sparkle(120, 16, 5, '#e0e7ff', 2.9, 1.6)}`,
      ),
  },
}

export const DECORATION_META = {
  'he-mat-troi': {
    nameVi: 'Hệ Mặt Trời',
    subtitleVi: 'Vành đai, quỹ đạo và những vị khách của Mặt Trời',
    items: {
      vanh_dai_sao_tho: ['Vành đai Sao Thổ', 0],
      quy_dao_hanh_tinh: ['Quỹ đạo hành tinh', 0],
      sao_choi: ['Sao chổi', 30],
      nhat_hoa: ['Vầng nhật hoa', 50],
      lo_den: ['Đĩa bồi tụ lỗ đen', 80],
    },
  },
  'bau-troi-dem': {
    nameVi: 'Bầu trời đêm',
    subtitleVi: 'Chòm sao, sao băng và cực quang',
    items: {
      vong_chom_sao: ['Vòng chòm sao', 0],
      pha_mat_trang: ['Các pha Mặt Trăng', 0],
      mua_sao_bang: ['Mưa sao băng', 30],
      cuc_quang: ['Cực quang', 50],
      tinh_van: ['Tinh vân', 80],
    },
  },
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
if (isMain) {
  let n = 0
  for (const [cat, items] of Object.entries(DECORATIONS)) {
    const dir = path.join(OUT, cat, 'overlays')
    fs.mkdirSync(dir, { recursive: true })
    for (const [name, make] of Object.entries(items)) {
      fs.writeFileSync(path.join(dir, `${name}.svg`), make().replace(/\n\s+/g, ''))
      n++
    }
  }
  console.log(`Đã sinh ${n} khung vào ${OUT}`)
}
