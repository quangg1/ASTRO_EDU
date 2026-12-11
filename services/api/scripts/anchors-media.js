#!/usr/bin/env node
/**
 * Ảnh cho điểm neo từ thư viện ảnh NASA (images-api.nasa.gov — ảnh NASA nói chung thuộc phạm vi công cộng,
 * vẫn phải ghi nguồn; ảnh có bên thứ ba thì tự kiểm tra lại).
 *
 *   node scripts/anchors-media.js --search            # tìm ứng viên → data/anchors/_media-candidates.json (để duyệt)
 *   node scripts/anchors-media.js --search 'moon-luna/shackleton=Shackleton crater'   # tìm lại vài điểm
 *   node scripts/anchors-media.js --apply <picks.json> # picks: { "<bodyId>/<anchorId>": ["<nasa_id>", …] }
 *
 * --apply kiểm tra từng ảnh còn tải được (HEAD) rồi ghi vào media[] trong file seed.
 */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '../data/anchors');
const API = 'https://images-api.nasa.gov';

/** Từ khoá tìm ảnh cho từng điểm neo (tiếng Anh, theo cách NASA đặt tiêu đề). */
const QUERIES = {
  'moon-luna/apollo-11': 'Apollo 11 Aldrin lunar surface Tranquility',
  'moon-luna/tycho': 'Tycho crater moon',
  'moon-luna/mare-imbrium': 'Mare Imbrium',
  'moon-luna/apollo-15': 'Apollo 15 Hadley Rille',
  'moon-luna/change-4': 'Chang\'e 4 far side moon Von Karman',
  'moon-luna/shackleton': 'Shackleton crater lunar south pole',
  'planet-mars/olympus-mons': 'Olympus Mons Mars',
  'planet-mars/valles-marineris': 'Valles Marineris',
  'planet-mars/jezero': 'Jezero crater delta Perseverance',
  'planet-mars/gale': 'Curiosity Mount Sharp Gale crater',
  'planet-mars/hellas': 'Hellas basin Mars',
  'planet-mars/north-polar-cap': 'Mars north polar cap',
  'planet-earth/chicxulub': 'Chicxulub crater Yucatan',
  'planet-earth/barringer': 'Meteor Crater Arizona Barringer',
  'planet-earth/mauna-kea': 'Mauna Kea observatories',
  'planet-earth/everest': 'Mount Everest from space',
  'planet-earth/mariana-trench': 'Mariana Trench',
  'moon-titan/huygens': 'Huygens Titan surface',
  'moon-titan/kraken-mare': 'Kraken Mare Titan',
  'moon-titan/ligeia-mare': 'Ligeia Mare Titan',
  'moon-titan/selk': 'Dragonfly Titan Selk',
  'moon-europa/conamara-chaos': 'Conamara Chaos Europa',
  'moon-europa/pwyll': 'Pwyll crater Europa',
  'moon-europa/thera-macula': 'Thera Macula Europa',
};

const readSet = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const seedFiles = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && !f.startsWith('_'));

/** `overrides`: { key: query } — tìm lại vài điểm với từ khoá khác, gộp vào file ứng viên sẵn có. */
async function search(overrides = null) {
  const file = path.join(DIR, '_media-candidates.json');
  const out = overrides && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const [key, q] of Object.entries(overrides || QUERIES)) {
    const res = await fetch(`${API}/search?media_type=image&q=${encodeURIComponent(q)}`);
    if (!res.ok) {
      out[key] = { query: q, error: res.status };
      continue;
    }
    const items = (await res.json()).collection?.items || [];
    out[key] = {
      query: q,
      candidates: items.slice(0, 6).map((it) => {
        const d = it.data?.[0] || {};
        return {
          nasaId: d.nasa_id,
          title: d.title,
          center: d.center,
          date: (d.date_created || '').slice(0, 10),
          credit: d.secondary_creator || d.photographer || null,
          description: String(d.description || '').replace(/\s+/g, ' ').slice(0, 220),
        };
      }),
    };
    console.log(`${key}: ${out[key].candidates.length} ứng viên`);
  }
  fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
}

async function assetFiles(nasaId) {
  try {
    const res = await fetch(`${API}/asset/${encodeURIComponent(nasaId)}`);
    if (!res.ok) return [];
    const items = (await res.json()).collection?.items || [];
    return items.map((i) => String(i.href || '').replace(/^http:/, 'https:'));
  } catch {
    return [];
  }
}

async function headOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

async function apply(picksFile) {
  const picks = JSON.parse(fs.readFileSync(path.resolve(picksFile), 'utf8'));
  const candidates = JSON.parse(fs.readFileSync(path.join(DIR, '_media-candidates.json'), 'utf8'));
  for (const file of seedFiles()) {
    const set = readSet(file);
    let changed = false;
    for (const a of set.anchors) {
      const key = `${a.bodyId}/${a.id}`;
      const ids = picks[key];
      if (!ids) continue;
      const media = [];
      for (const pick of ids) {
        const nasaId = typeof pick === 'string' ? pick : pick.nasaId;
        const meta = (candidates[key]?.candidates || []).find((c) => c.nasaId === nasaId) || {};
        // Mỗi ảnh có bộ cỡ khác nhau — đọc danh sách file thật rồi chọn cỡ vừa.
        const files = await assetFiles(nasaId);
        const pickSize = (...sizes) => sizes.map((s) => files.find((f) => f.endsWith(`~${s}.jpg`))).find(Boolean) || null;
        const candidate = pickSize('medium', 'large', 'small', 'orig');
        const thumbUrl = pickSize('thumb', 'small');
        const finalUrl = candidate && (await headOk(candidate)) ? candidate : null;
        const okThumb = Boolean(thumbUrl) && thumbUrl !== finalUrl;
        if (!finalUrl) {
          console.warn(`  ✗ ${key}: ${nasaId} không tải được, bỏ qua`);
          continue;
        }
        media.push({
          url: finalUrl,
          ...(okThumb ? { thumbUrl } : {}),
          captionVi: (typeof pick === 'object' && pick.captionVi) || meta.title || nasaId,
          credit: [meta.credit, meta.center ? `NASA ${meta.center}` : 'NASA'].filter(Boolean).join(' / '),
          license: 'public-domain',
          sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(nasaId)}`,
          nasaId,
        });
      }
      if (media.length) {
        a.media = media;
        changed = true;
        console.log(`  ✓ ${key}: ${media.length} ảnh`);
      }
    }
    if (changed) fs.writeFileSync(path.join(DIR, file), `${JSON.stringify(set, null, 2)}\n`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  // --search 'moon-luna/shackleton=Shackleton crater' … → chỉ tìm lại các điểm này
  if (args[0] === '--search') {
    const pairs = args.slice(1).map((a) => a.split('=')).filter(([k, q]) => k && q);
    return search(pairs.length ? Object.fromEntries(pairs) : null);
  }
  if (args[0] === '--apply' && args[1]) return apply(args[1]);
  console.log('Dùng: --search | --apply <picks.json>');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
