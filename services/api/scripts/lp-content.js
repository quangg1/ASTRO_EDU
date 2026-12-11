#!/usr/bin/env node
/**
 * Pipeline nội dung bài học Lộ trình học (181 bài).
 *
 * File nội dung: data/lp-content/<moduleId>/<lessonId>.json
 *   { id, sections: [...], sources: [{label,url}], reviewedAt: "YYYY-MM-DD", wordCount, images?: [...] }
 *
 *   node scripts/lp-content.js --check [moduleId|lessonId …] [--verify-urls]
 *       Kiểm tra id, section, dữ liệu chart/math/slider, ảnh, nguồn, số từ; in độ phủ từng module.
 *   node scripts/lp-content.js --stamp [moduleId|lessonId …]
 *       Ghi lại wordCount (và reviewedAt nếu thiếu) cho file nội dung.
 *   node scripts/lp-content.js --show <lessonId|nodeId prefix|moduleId> …
 *       In bối cảnh bài (khái niệm, sceneContext, bài anh em, khoảng số từ).
 *   node scripts/lp-content.js --find-image "<từ khoá tiếng Anh>" [--limit 6]
 *       Tìm ảnh NASA, kiểm tra URL ~medium/~small còn tải được, in JSON để chọn.
 *   node scripts/lp-content.js --apply-json [moduleId|lessonId …]
 *       Gộp sections + body (sinh lại) vào data/learningPathDefault.json.
 *   node scripts/lp-content.js --apply-db [--yes]
 *       (Cần MONGODB_URI) sao lưu doc learningpaths slug=main ra JSON, rồi chỉ cập nhật các bài
 *       mà body trong DB còn chứa câu giữ chỗ. Mặc định chạy thử (dry-run); --yes mới ghi.
 */
const fs = require('fs');
const path = require('path');

const CONTENT_DIR = path.join(__dirname, '../data/lp-content');
const SEED_FILE = path.join(__dirname, '../data/learningPathDefault.json');
const URL_CACHE_FILE = path.join(require('os').tmpdir(), 'lp-content-url-cache.json');
const PLACEHOLDER_MARKER = 'Hãy đọc chậm, ghi lại khái niệm mới';
const NASA_API = 'https://images-api.nasa.gov';

const DEPTHS = ['beginner', 'explorer', 'researcher'];
/** Khoảng số từ (đếm token tách bởi khoảng trắng — với tiếng Việt ≈ số âm tiết), không tính mục "Nguồn". */
const WORD_RANGE = {
  beginner: [700, 1100],
  explorer: [1100, 1700],
  researcher: [1400, 2300],
};
const MODULE_ORDER = [
  'solar-system',
  'intro-scale',
  'sky-motion',
  'light-observation',
  'stars-evolution',
  'universe-cosmology',
  'exoplanets-worlds',
  'space-exploration',
];

const SECTION_TYPES = ['richtext', 'image', 'chart', 'math', 'slider', 'callout', 'divider'];
const CALLOUT_VARIANTS = ['info', 'warning', 'tip', 'danger'];
const CHART_TYPES = ['line', 'bar', 'area', 'pie'];
const LEVELS = ['main', 'sub'];
const ALLOWED_HTML_TAGS = new Set([
  'p', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'a', 'sup', 'sub', 'br', 'blockquote', 'code',
]);
const NASA_IMAGE_RE = /^https:\/\/images-assets\.nasa\.gov\/image\/([^/]+)\/\1~(?:orig|large|medium|small)\.jpg$/;
/** Nguồn ảnh khác NASA phải khai báo trong `images[]` của file nội dung kèm giấy phép. */
const OTHER_IMAGE_HOSTS = new Set([
  'cdn.esahubble.org',
  'cdn.esawebb.org',
  'cdn.eso.org',
  'upload.wikimedia.org',
  'www.nasa.gov',
  'science.nasa.gov',
  'photojournal.jpl.nasa.gov',
  'apod.nasa.gov',
]);
const OPEN_LICENSES = new Set(['public-domain', 'CC0', 'CC-BY-4.0', 'CC-BY-3.0', 'CC-BY-SA-4.0', 'CC-BY-SA-3.0', 'CC-BY-2.0']);

// ---------------------------------------------------------------- helpers

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, data) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
const countWords = (text) => String(text || '').split(/\s+/).filter(Boolean).length;

/** Văn bản của một section (để đếm từ & dựng body). */
function sectionText(sec) {
  if (sec.type === 'richtext') {
    const parts = [];
    if (sec.title) parts.push(sec.title);
    if (sec.html) parts.push(stripHtml(sec.html));
    if (Array.isArray(sec.bullets)) parts.push(sec.bullets.join(' '));
    return parts.join(' ');
  }
  if (sec.type === 'callout') return [sec.title, sec.content].filter(Boolean).join(' ');
  return '';
}

const isSourcesSection = (sec) => sec.type === 'richtext' && /^nguồn/i.test(String(sec.title || '').trim());

/** Số từ phần nội dung (richtext + callout), không tính mục "Nguồn". */
function countLessonWords(sections) {
  let total = 0;
  for (const sec of sections) {
    if (isSourcesSection(sec)) continue;
    total += countWords(sectionText(sec));
  }
  return total;
}

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** `body` = HTML của các section richtext (+ callout dạng blockquote) để search/RAG tiếp tục hoạt động. */
function buildBody(sections) {
  const out = [];
  for (const sec of sections) {
    if (sec.type === 'richtext') {
      if (sec.title) out.push(`<h3>${escapeHtml(sec.title)}</h3>`);
      if (sec.html) out.push(sec.html.trim());
      else if (Array.isArray(sec.bullets) && sec.bullets.length) {
        out.push(`<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`);
      }
    } else if (sec.type === 'callout') {
      const head = sec.title ? `<strong>${escapeHtml(sec.title)}</strong> ` : '';
      out.push(`<blockquote>${head}${escapeHtml(sec.content || '')}</blockquote>`);
    }
  }
  return out.join('\n');
}

function loadSeed() {
  const seed = readJson(SEED_FILE);
  const lessons = new Map();
  for (const m of seed.modules) {
    for (const n of m.nodes) {
      for (const depth of DEPTHS) {
        for (const lesson of n.depths?.[depth] || []) {
          lessons.set(lesson.id, { moduleId: m.id, nodeId: n.id, depth, lesson });
        }
      }
    }
  }
  return { seed, lessons };
}

function listContentFiles() {
  const files = [];
  if (!fs.existsSync(CONTENT_DIR)) return files;
  for (const mod of fs.readdirSync(CONTENT_DIR)) {
    if (mod.startsWith('_')) continue; // _backups, … — không phải module nội dung
    const dir = path.join(CONTENT_DIR, mod);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.json') && !f.startsWith('_')) files.push({ moduleId: mod, file: path.join(dir, f), name: f });
    }
  }
  return files;
}

// ---------------------------------------------------------------- validation

const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const isHttpsUrl = (s) => {
  try {
    return new URL(s).protocol === 'https:';
  } catch {
    return false;
  }
};

function checkHtml(html, where, errors) {
  if (/<\s*(script|style|iframe|img|object|embed)\b/i.test(html)) errors.push(`${where}: html chứa thẻ không cho phép`);
  if (/\son\w+\s*=/i.test(html)) errors.push(`${where}: html chứa thuộc tính on*`);
  const re = /<\/?\s*([a-zA-Z0-9]+)/g;
  let m;
  const bad = new Set();
  while ((m = re.exec(html))) {
    if (!ALLOWED_HTML_TAGS.has(m[1].toLowerCase())) bad.add(m[1].toLowerCase());
  }
  if (bad.size) errors.push(`${where}: thẻ html ngoài danh sách cho phép: ${[...bad].join(', ')}`);
  // cân bằng thẻ đơn giản
  const stack = [];
  const tagRe = /<(\/?)([a-zA-Z0-9]+)([^>]*)>/g;
  while ((m = tagRe.exec(html))) {
    const name = m[2].toLowerCase();
    if (name === 'br' || m[3].trim().endsWith('/')) continue;
    if (m[1]) {
      if (stack.pop() !== name) {
        errors.push(`${where}: thẻ </${name}> không khớp`);
        return;
      }
    } else stack.push(name);
  }
  if (stack.length) errors.push(`${where}: thẻ <${stack.pop()}> chưa đóng`);
  for (const a of html.matchAll(/<a\s[^>]*href="([^"]*)"/gi)) {
    if (!isHttpsUrl(a[1])) errors.push(`${where}: liên kết không phải https: ${a[1]}`);
  }
}

let katexLib;
function getKatex() {
  if (katexLib !== undefined) return katexLib;
  katexLib = null;
  for (const p of ['katex', path.join(__dirname, '../../../client/node_modules/katex')]) {
    try {
      katexLib = require(p);
      break;
    } catch {
      /* thử đường dẫn tiếp theo */
    }
  }
  return katexLib;
}

function checkLatex(latex, where, errors) {
  if (!String(latex || '').trim()) return errors.push(`${where}: latex rỗng`);
  if (/[\r\n]/.test(String(latex).trim())) {
    errors.push(`${where}: latex phải nằm trên 1 dòng (client tự chèn \\\\ giữa các dòng, KaTeX ở display mode sẽ nối chúng lại) — nhiều dòng thì dùng \\begin{gathered} … \\\\ … \\end{gathered} trên cùng một dòng`);
  }
  const katex = getKatex();
  if (katex) {
    // Giống MathBlock phía client: tách dòng, dòng không có ký hiệu toán → \text{…}.
    const norm = String(latex).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => (/[=^_\\{}+\-*/()[\]<>]/.test(l) ? l : `\\text{${l}}`)).join(' \\\\ ');
    const warn = console.warn;
    console.warn = () => {}; // KaTeX cảnh báo thiếu số đo ký tự tiếng Việt — vô hại
    try {
      katex.renderToString(norm, { throwOnError: true, displayMode: true, strict: 'ignore' });
    } catch (e) {
      errors.push(`${where}: KaTeX không render được (${String(e.message).slice(0, 120)})`);
    } finally {
      console.warn = warn;
    }
  }
  if (/\$/.test(latex)) errors.push(`${where}: latex không dùng ký hiệu $`);
  let depth = 0;
  for (let i = 0; i < latex.length; i += 1) {
    const c = latex[i];
    if (c === '\\') {
      i += 1;
      continue;
    }
    if (c === '{') depth += 1;
    if (c === '}') depth -= 1;
    if (depth < 0) break;
  }
  if (depth !== 0) errors.push(`${where}: ngoặc nhọn latex không cân`);
}

/** Công thức slider: biểu thức JS theo `x`; client thay mọi chữ "x" trong chuỗi công thức → cấm tên hàm chứa "x". */
function checkSliderFormula(sec, where, errors) {
  const f = String(sec.sliderFormula || '').trim();
  if (!f) return errors.push(`${where}: thiếu sliderFormula`);
  const stripped = f.replace(/Math\.(?:PI|E|sqrt|log10|log2|log|sin|cos|tan|atan|asin|acos|abs|pow|min|round|floor|ceil)\b/g, '');
  const ids = stripped.match(/[A-Za-z_]\w*/g) || [];
  const badIds = ids.filter((id) => id !== 'x');
  if (badIds.length) errors.push(`${where}: công thức chứa định danh không hợp lệ (chỉ dùng x và Math.*, không dùng exp/max): ${[...new Set(badIds)].join(', ')}`);
  if (/Math\.(?:exp|max)\b/.test(f)) errors.push(`${where}: không dùng Math.exp/Math.max (chứa chữ x, client sẽ hiển thị sai) — dùng Math.pow(…)`);
  const { sliderMin: min, sliderMax: max, sliderStep: step } = sec;
  if (![min, max, step].every((v) => Number.isFinite(v))) return errors.push(`${where}: sliderMin/Max/Step phải là số`);
  if (!(min < max)) errors.push(`${where}: sliderMin phải < sliderMax`);
  if (!(step > 0)) errors.push(`${where}: sliderStep phải > 0`);
  if (!sec.sliderLabel) errors.push(`${where}: thiếu sliderLabel`);
  if (sec.sliderUnit === undefined) errors.push(`${where}: thiếu sliderUnit (có thể là chuỗi rỗng)`);
  try {
    const fn = new Function('x', `return (${f.replace(/\^/g, '**')})`); // eslint-disable-line no-new-func
    for (const x of [min, (min + max) / 2, max]) {
      const v = fn(x);
      if (typeof v !== 'number' || !Number.isFinite(v)) errors.push(`${where}: công thức không ra số hữu hạn tại x=${x}`);
    }
  } catch (e) {
    errors.push(`${where}: công thức lỗi cú pháp (${e.message})`);
  }
}

function checkChart(sec, where, errors) {
  if (!CHART_TYPES.includes(sec.chartType)) errors.push(`${where}: chartType phải là ${CHART_TYPES.join('|')}`);
  if (!sec.title) errors.push(`${where}: chart cần title (client không hiển thị caption của chart — ghi nguồn trong title hoặc đoạn văn liền kề)`);
  if (!sec.caption || !/nguồn/i.test(sec.caption)) errors.push(`${where}: chart caption phải ghi "Nguồn: …"`);
  const data = sec.chartData;
  if (!Array.isArray(data) || data.length < 2) return errors.push(`${where}: chartData cần ≥2 điểm`);
  const pie = sec.chartType === 'pie';
  data.forEach((d, i) => {
    if (!d || typeof d !== 'object') return errors.push(`${where}: chartData[${i}] không phải object`);
    if (pie) {
      if (typeof d.name !== 'string' || !d.name || !Number.isFinite(d.value)) errors.push(`${where}: pie chartData[${i}] cần {name:string, value:number}`);
    } else if (!('x' in d) || (typeof d.x !== 'number' && typeof d.x !== 'string') || !Number.isFinite(d.y)) {
      errors.push(`${where}: chartData[${i}] cần {x:number|string, y:number}`);
    }
  });
}

function checkImage(sec, where, errors, content) {
  const url = sec.imageUrl;
  if (!isHttpsUrl(url)) return errors.push(`${where}: imageUrl phải là https`);
  if (!sec.caption || sec.caption.length < 20) errors.push(`${where}: image cần caption đủ rõ (≥20 ký tự) kèm credit`);
  else if (!/(ảnh|nguồn|credit|©|NASA|ESA|ESO)/i.test(sec.caption)) errors.push(`${where}: caption ảnh cần ghi credit`);
  if (sec.imageWidthPct !== undefined && !(sec.imageWidthPct >= 20 && sec.imageWidthPct <= 100)) errors.push(`${where}: imageWidthPct 20–100`);
  if (NASA_IMAGE_RE.test(url)) return;
  const host = new URL(url).hostname;
  const rec = (content.images || []).find((i) => i.url === url);
  if (!OTHER_IMAGE_HOSTS.has(host)) errors.push(`${where}: host ảnh "${host}" không nằm trong danh sách cho phép (images-assets.nasa.gov, …)`);
  else if (!rec) errors.push(`${where}: ảnh ngoài NASA phải khai báo trong images[] (url, credit, license, sourceUrl)`);
  else {
    if (!OPEN_LICENSES.has(rec.license)) errors.push(`${where}: license "${rec.license}" không hợp lệ (${[...OPEN_LICENSES].join(', ')})`);
    if (!rec.credit || !isHttpsUrl(rec.sourceUrl)) errors.push(`${where}: images[] cần credit và sourceUrl https`);
  }
}

function checkSection(sec, i, errors, content) {
  const where = `sections[${i}]`;
  if (!sec || typeof sec !== 'object') return errors.push(`${where}: không phải object`);
  if (!SECTION_TYPES.includes(sec.type)) return errors.push(`${where}: type "${sec.type}" không hợp lệ (${SECTION_TYPES.join('|')})`);
  switch (sec.type) {
    case 'richtext': {
      if (sec.sectionLevel !== undefined && !LEVELS.includes(sec.sectionLevel)) errors.push(`${where}: sectionLevel main|sub`);
      const hasHtml = typeof sec.html === 'string' && sec.html.trim();
      const hasBullets = Array.isArray(sec.bullets) && sec.bullets.length > 0;
      if (!hasHtml && !hasBullets) errors.push(`${where}: richtext cần html hoặc bullets`);
      if (hasBullets && !sec.bullets.every((b) => typeof b === 'string' && b.trim())) errors.push(`${where}: bullets phải là chuỗi không rỗng`);
      if (hasHtml) checkHtml(sec.html, where, errors);
      break;
    }
    case 'callout':
      if (!CALLOUT_VARIANTS.includes(sec.calloutVariant)) errors.push(`${where}: calloutVariant ${CALLOUT_VARIANTS.join('|')}`);
      if (!sec.content || !String(sec.content).trim()) errors.push(`${where}: callout cần content`);
      if (/<[a-z][^>]*>/i.test(sec.content || '')) errors.push(`${where}: callout content là văn bản thuần, không dùng HTML`);
      break;
    case 'image':
      checkImage(sec, where, errors, content);
      break;
    case 'chart':
      checkChart(sec, where, errors);
      break;
    case 'math':
      checkLatex(sec.latex, where, errors);
      break;
    case 'slider':
      checkSliderFormula(sec, where, errors);
      break;
    default:
      break;
  }
}

/** Kiểm tra một file nội dung. Trả { errors, warnings, words }. */
function validateContent(content, ctx) {
  const errors = [];
  const warnings = [];
  const { seedEntry, moduleDir, fileName } = ctx;
  if (!content || typeof content !== 'object') return { errors: ['file không phải object JSON'], warnings, words: 0 };
  if (!seedEntry) errors.push(`id "${content.id}" không có trong learningPathDefault.json`);
  if (`${content.id}.json` !== fileName) errors.push(`tên file phải là <id>.json (id=${content.id})`);
  if (seedEntry && seedEntry.moduleId !== moduleDir) errors.push(`file nằm sai thư mục module (cần ${seedEntry.moduleId})`);
  if (!Array.isArray(content.sections) || !content.sections.length) return { errors: [...errors, 'thiếu sections[]'], warnings, words: 0 };
  if (!validDate(content.reviewedAt)) errors.push('reviewedAt phải dạng YYYY-MM-DD');

  // nguồn
  const sources = content.sources;
  if (!Array.isArray(sources) || sources.length < 2 || sources.length > 5) errors.push('sources cần 2–5 mục');
  else {
    sources.forEach((s, i) => {
      if (!s || !s.label || !isHttpsUrl(s.url)) errors.push(`sources[${i}] cần label + url https`);
    });
    if (new Set(sources.map((s) => s.url)).size !== sources.length) errors.push('sources có URL trùng nhau');
  }

  content.sections.forEach((sec, i) => checkSection(sec, i, errors, content));

  const secs = content.sections;
  const depth = seedEntry?.depth;
  const words = countLessonWords(secs);

  // số từ
  if (depth && WORD_RANGE[depth]) {
    const [lo, hi] = WORD_RANGE[depth];
    if (words < lo || words > hi) errors.push(`số từ ${words} ngoài khoảng ${lo}–${hi} (${depth})`);
  }
  if (content.wordCount !== words) errors.push(`wordCount=${content.wordCount} lệch số đếm thực ${words} — chạy --stamp`);

  // cấu trúc
  if (secs[0]?.type !== 'richtext') errors.push('section đầu phải là richtext (đoạn mở đầu)');
  const learn = secs.find((s) => s.type === 'richtext' && /bạn sẽ học/i.test(s.title || ''));
  if (!learn) errors.push('thiếu mục "Bạn sẽ học được"');
  else {
    const n = learn.bullets?.length ?? (learn.html || '').split('<li').length - 1;
    if (n < 3 || n > 4) errors.push(`"Bạn sẽ học được" cần 3–4 gạch đầu dòng (có ${n})`);
  }
  const mains = secs.filter((s) => s.type === 'richtext' && (s.sectionLevel || 'main') === 'main' && !isSourcesSection(s) && !/bạn sẽ học|tóm tắt/i.test(s.title || ''));
  if (mains.length < 2) errors.push('cần ≥2 mục nội dung chính có tiêu đề');
  if (!secs.some((s) => s.type === 'callout' && s.calloutVariant === 'warning' && /hiểu nhầm/i.test(`${s.title || ''} ${s.content || ''}`))) {
    errors.push('thiếu callout warning "Hiểu nhầm thường gặp"');
  }
  if (!secs.some((s) => s.type === 'richtext' && /tóm tắt|ghi nhớ|tổng kết/i.test(s.title || ''))) errors.push('thiếu mục tóm tắt (title chứa "Tóm tắt"/"Ghi nhớ")');
  if (seedEntry?.lesson.sceneContext && !secs.some((s) => s.type === 'callout' && s.calloutVariant === 'tip' && /khám phá/i.test(s.content || ''))) {
    errors.push('bài có sceneContext cần callout tip trỏ tới "Khám phá" (Explore 3D)');
  }
  const last = secs[secs.length - 1];
  if (!isSourcesSection(last)) errors.push('section cuối phải là richtext "Nguồn"');
  else if (Array.isArray(sources)) {
    const txt = `${last.html || ''} ${(last.bullets || []).join(' ')}`;
    for (const s of sources) if (!txt.includes(s.url)) warnings.push(`mục "Nguồn" chưa chứa URL ${s.url}`);
  }

  const wiki = (Array.isArray(sources) ? sources : []).filter((x) => /wikipedia\.org/i.test(x.url || '')).length;
  // Cảnh báo (không chặn): đợt thay nguồn sơ cấp dừng giữa chừng — vài bài light-observation còn 2–4 nguồn Wikipedia.
  if (wiki > 1) warnings.push(`${wiki} nguồn là Wikipedia — nên thay bằng nguồn sơ cấp (NASA/ESA/ESO/NIST/OpenStax/bài báo/giáo trình)`);
  else if (wiki === 1) warnings.push('1 nguồn là Wikipedia — ưu tiên nguồn sơ cấp nếu có');

  // hình ảnh trực quan
  const visuals = secs.filter((s) => ['image', 'chart', 'slider'].includes(s.type)).length;
  if (visuals < 1) errors.push('cần ≥1 hình trực quan (image|chart|slider)');
  else if (visuals < 2 && depth !== 'beginner') warnings.push('explorer/researcher nên có ≥2 hình trực quan');
  if (depth === 'researcher' && !secs.some((s) => s.type === 'math')) errors.push('bài researcher cần ≥1 section math (LaTeX)');

  // lọc nội dung giữ chỗ
  if (secs.some((s) => String(s.html || "").includes(PLACEHOLDER_MARKER))) errors.push("còn câu giữ chỗ cũ");
  return { errors, warnings, words };
}

// ---------------------------------------------------------------- URL verification

async function checkUrl(url, cache) {
  if (cache[url]?.ok) return true;
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      if (res.ok) {
        cache[url] = { ok: true, at: new Date().toISOString().slice(0, 10) };
        if (method === 'GET') res.body?.cancel?.();
        return true;
      }
      if (method === 'GET') res.body?.cancel?.();
    } catch {
      /* thử phương thức tiếp theo */
    }
  }
  return false;
}

async function verifyUrls(entries) {
  const cache = fs.existsSync(URL_CACHE_FILE) ? readJson(URL_CACHE_FILE) : {};
  const bad = [];
  const queue = [];
  for (const e of entries) {
    for (const s of e.content.sections) if (s.type === 'image') queue.push({ e, url: s.imageUrl, kind: 'ảnh', hard: true });
    for (const s of e.content.sources || []) queue.push({ e, url: s.url, kind: 'nguồn', hard: false });
  }
  const seen = new Set();
  const uniq = queue.filter((q) => (seen.has(q.url) ? false : seen.add(q.url)));
  let idx = 0;
  const worker = async () => {
    while (idx < uniq.length) {
      const q = uniq[idx++];
      if (!(await checkUrl(q.url, cache))) bad.push(q);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  writeJson(URL_CACHE_FILE, cache);
  return bad;
}

// ---------------------------------------------------------------- commands

function selectFiles(filters) {
  const all = listContentFiles();
  if (!filters.length) return all;
  return all.filter((f) => filters.some((x) => f.moduleId === x || f.name === `${x}.json` || f.name.startsWith(`${x}__`)));
}

function loadEntries(files, lessons) {
  return files.map((f) => {
    let content = null;
    let parseError = null;
    try {
      content = readJson(f.file);
    } catch (e) {
      parseError = e.message;
    }
    return { ...f, content, parseError, seedEntry: content ? lessons.get(content.id) : null };
  });
}

function moduleCoverage(lessons, okIds) {
  const per = new Map(MODULE_ORDER.map((m) => [m, { total: 0, ok: 0 }]));
  for (const [id, info] of lessons) {
    const row = per.get(info.moduleId) || { total: 0, ok: 0 };
    row.total += 1;
    if (okIds.has(id)) row.ok += 1;
    per.set(info.moduleId, row);
  }
  return per;
}

async function runCheck(filters, { verify }) {
  const { lessons } = loadSeed();
  const entries = loadEntries(selectFiles(filters), lessons);
  const okIds = new Set();
  let failed = 0;
  const counters = { image: 0, chart: 0, slider: 0, math: 0 };
  for (const e of entries) {
    if (e.parseError) {
      console.log(`✗ ${e.name}: JSON lỗi — ${e.parseError}`);
      failed += 1;
      continue;
    }
    const r = validateContent(e.content, { seedEntry: e.seedEntry, moduleDir: e.moduleId, fileName: e.name });
    e.result = r;
    if (r.errors.length) {
      failed += 1;
      console.log(`✗ ${e.content.id} (${r.words} từ)`);
      r.errors.forEach((m) => console.log(`    - ${m}`));
    } else {
      okIds.add(e.content.id);
      for (const s of e.content.sections) if (counters[s.type] !== undefined) counters[s.type] += 1;
    }
    r.warnings.forEach((m) => console.log(`  ! ${e.content.id}: ${m}`));
  }
  if (verify) {
    const toVerify = entries.filter((e) => e.content);
    const bad = await verifyUrls(toVerify);
    for (const b of bad) {
      if (b.hard) {
        failed += 1;
        okIds.delete(b.e.content.id);
        console.log(`✗ ${b.e.content.id}: ${b.kind} không tải được: ${b.url}`);
      } else console.log(`  ! ${b.e.content.id}: ${b.kind} không tải được (cảnh báo): ${b.url}`);
    }
    console.log(`Đã kiểm tra URL: ${bad.filter((b) => b.hard).length} ảnh hỏng, ${bad.filter((b) => !b.hard).length} nguồn không mở được.`);
  }
  // trùng id giữa các file
  const idCount = new Map();
  entries.forEach((e) => e.content && idCount.set(e.content.id, (idCount.get(e.content.id) || 0) + 1));
  for (const [id, n] of idCount) if (n > 1) { failed += 1; console.log(`✗ id trùng ${n} file: ${id}`); }

  console.log('\nĐộ phủ (bài đạt kiểm tra / tổng):');
  let sum = 0;
  for (const [mod, row] of moduleCoverage(lessons, okIds)) {
    console.log(`  ${mod.padEnd(20)} ${String(row.ok).padStart(3)} / ${row.total}`);
    sum += row.ok;
  }
  console.log(`  ${'TỔNG'.padEnd(20)} ${String(sum).padStart(3)} / ${lessons.size}`);
  console.log(`Hình trực quan (bài đạt): ảnh ${counters.image}, chart ${counters.chart}, slider ${counters.slider}, math ${counters.math}`);
  console.log(failed ? `\n${failed} file lỗi.` : `\nTất cả ${entries.length} file hợp lệ.`);
  return failed ? 1 : 0;
}

function runStamp(filters) {
  const { lessons } = loadSeed();
  let n = 0;
  for (const e of loadEntries(selectFiles(filters), lessons)) {
    if (!e.content) continue;
    const words = countLessonWords(e.content.sections || []);
    if (e.content.wordCount !== words || !e.content.reviewedAt) {
      e.content.wordCount = words;
      e.content.reviewedAt = e.content.reviewedAt || new Date().toISOString().slice(0, 10);
      // giữ thứ tự khoá: id, sections, sources, reviewedAt, wordCount, images
      const { id, sections, sources, reviewedAt, wordCount, images, ...rest } = e.content;
      writeJson(e.file, { id, sections, sources, reviewedAt, wordCount, ...(images ? { images } : {}), ...rest });
      n += 1;
    }
    console.log(`${e.content.id}: ${words} từ`);
  }
  console.log(`Đã cập nhật ${n} file.`);
  return 0;
}

async function runFindImage(query, limit) {
  const res = await fetch(`${NASA_API}/search?media_type=image&q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(`NASA search HTTP ${res.status}`);
  const items = (await res.json()).collection?.items || [];
  const out = [];
  for (const it of items.slice(0, limit)) {
    const d = it.data?.[0] || {};
    if (!d.nasa_id) continue;
    const assetRes = await fetch(`${NASA_API}/asset/${encodeURIComponent(d.nasa_id)}`).catch(() => null);
    if (!assetRes?.ok) continue;
    const hrefs = ((await assetRes.json()).collection?.items || []).map((i) => String(i.href || '').replace(/^http:/, 'https:'));
    const pick = (...sizes) => sizes.map((s) => hrefs.find((h) => h.endsWith(`~${s}.jpg`))).find(Boolean) || null;
    const url = pick('medium', 'large', 'small', 'orig');
    if (!url) continue;
    let ok = false;
    try {
      ok = (await fetch(url, { method: 'HEAD' })).ok;
    } catch {
      ok = false;
    }
    if (!ok) continue;
    out.push({
      nasaId: d.nasa_id,
      title: d.title,
      center: d.center || null,
      date: (d.date_created || '').slice(0, 10),
      credit: d.secondary_creator || d.photographer || null,
      description: String(d.description || '').replace(/\s+/g, ' ').slice(0, 260),
      imageUrl: url,
      detailsUrl: `https://images.nasa.gov/details/${encodeURIComponent(d.nasa_id)}`,
      license: 'public-domain (NASA) — vẫn ghi credit; ảnh có bên thứ ba thì chọn ảnh khác',
    });
  }
  console.log(JSON.stringify(out, null, 2));
  return 0;
}


/** In thông tin bài (tiêu đề, node, khái niệm, sceneContext, bài anh em) để người viết nắm bối cảnh. */
function runShow(filters) {
  const { seed, lessons } = loadSeed();
  const concepts = new Map(readJson(path.join(__dirname, '../data/concepts.json')).map((c) => [c.id, c]));
  const nodeTitles = new Map();
  for (const m of seed.modules) for (const n of m.nodes) nodeTitles.set(n.id, { node: n.titleVi, module: m.titleVi, moduleId: m.id });
  const ids = [...lessons.keys()].filter((id) => filters.some((f) => id === f || id.startsWith(`${f}__`) || lessons.get(id).moduleId === f));
  for (const id of ids) {
    const info = lessons.get(id);
    const l = info.lesson;
    const t = nodeTitles.get(info.nodeId);
    console.log(`\n=== ${id}`);
    console.log(`Module: ${t.module} (${t.moduleId}) | Node: ${t.node} | Depth: ${info.depth}`);
    console.log(`Tiêu đề bài: ${l.titleVi}`);
    console.log('Khái niệm (id: tên Việt) — dùng đúng thuật ngữ này trong bài để app tô sáng liên kết:');
    for (const cid of l.conceptIds || []) {
      const c = concepts.get(cid);
      console.log(`  - ${cid}: ${c ? c.title : '(không có trong concepts.json)'}`);
    }
    console.log(`sceneContext: ${l.sceneContext ? JSON.stringify(l.sceneContext) : '(không có)'}`);
    const sibs = [];
    for (const [sid, si] of lessons) if (si.nodeId === info.nodeId && sid !== id) sibs.push(`${si.depth}: ${si.lesson.titleVi}`);
    console.log(`Các bài khác trong node (tránh lặp nội dung): ${sibs.join(' | ')}`);
    console.log(`Khoảng số từ: ${WORD_RANGE[info.depth].join('–')}`);
  }
  return 0;
}

function runApplyJson(filters = []) {
  const { seed, lessons } = loadSeed();
  const entries = loadEntries(selectFiles(filters), lessons);
  let applied = 0;
  const skipped = [];
  for (const e of entries) {
    if (!e.content || !e.seedEntry) {
      skipped.push(e.name);
      continue;
    }
    const r = validateContent(e.content, { seedEntry: e.seedEntry, moduleDir: e.moduleId, fileName: e.name });
    if (r.errors.length) {
      skipped.push(`${e.name} (không đạt --check)`);
      continue;
    }
    e.seedEntry.lesson.sections = e.content.sections;
    e.seedEntry.lesson.body = buildBody(e.content.sections);
    applied += 1;
  }
  writeJson(SEED_FILE, seed);
  console.log(`Đã áp dụng ${applied} bài vào learningPathDefault.json.`);
  if (skipped.length) console.log(`Bỏ qua ${skipped.length}: ${skipped.join(', ')}`);
  return 0;
}

async function runApplyDb({ yes }) {
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Thiếu MONGODB_URI — không kết nối DB.');
    return 1;
  }
  const mongoose = require('mongoose');
  const { lessons } = loadSeed();
  const entries = loadEntries(listContentFiles(), lessons).filter((e) => e.content && e.seedEntry);
  const valid = entries.filter((e) => !validateContent(e.content, { seedEntry: e.seedEntry, moduleDir: e.moduleId, fileName: e.name }).errors.length);
  const byId = new Map(valid.map((e) => [e.content.id, e]));

  await mongoose.connect(uri);
  try {
    const col = mongoose.connection.collection('learningpaths');
    const doc = await col.findOne({ slug: 'main' });
    if (!doc) throw new Error('Không tìm thấy learningpaths slug=main');

    const backupDir = path.join(__dirname, '../data/lp-content/_backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupDir, `learningpaths-main-${stamp}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(doc, null, 2));
    console.log(`Đã sao lưu → ${backupFile}`);

    const counts = { toUpdate: 0, alreadyReal: 0, notInDb: 0, noContent: 0 };
    const ops = [];
    const seenInDb = new Set();
    for (const m of doc.modules || []) {
      for (const n of m.nodes || []) {
        for (const depth of DEPTHS) {
          for (const l of n.depths?.[depth] || []) {
            seenInDb.add(l.id);
            const entry = byId.get(l.id);
            if (!entry) {
              counts.noContent += 1;
              continue;
            }
            if (!String(l.body || '').includes(PLACEHOLDER_MARKER)) {
              counts.alreadyReal += 1;
              continue;
            }
            counts.toUpdate += 1;
            ops.push({
              updateOne: {
                filter: { slug: 'main' },
                update: {
                  $set: {
                    [`modules.$[m].nodes.$[n].depths.${depth}.$[l].sections`]: entry.content.sections,
                    [`modules.$[m].nodes.$[n].depths.${depth}.$[l].body`]: buildBody(entry.content.sections),
                  },
                },
                arrayFilters: [{ 'm.id': m.id }, { 'n.id': n.id }, { 'l.id': l.id }],
              },
            });
          }
        }
      }
    }
    counts.notInDb = valid.filter((e) => !seenInDb.has(e.content.id)).length;
    console.log(`File nội dung hợp lệ: ${valid.length}. Cập nhật: ${counts.toUpdate}; đã có nội dung thật (giữ nguyên): ${counts.alreadyReal}; bài DB chưa có file: ${counts.noContent}; file không có trong DB: ${counts.notInDb}.`);
    if (!yes) {
      console.log('Chạy thử (dry-run) — thêm --yes để ghi.');
      return 0;
    }
    if (ops.length) {
      const res = await col.bulkWrite(ops, { ordered: true });
      console.log(`Đã ghi: ${res.modifiedCount} bài cập nhật.`);
    }
    return 0;
  } finally {
    await mongoose.disconnect();
  }
}

// ---------------------------------------------------------------- main

async function main() {
  const argv = process.argv.slice(2);
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const positional = argv.filter((a) => !a.startsWith('--'));
  if (flags.has('--check')) return runCheck(positional, { verify: flags.has('--verify-urls') });
  if (flags.has('--stamp')) return runStamp(positional);
  if (flags.has('--show')) return runShow(positional);
  if (flags.has('--find-image')) {
    const li = argv.indexOf('--limit');
    const limit = li >= 0 ? Number(argv[li + 1]) || 6 : 6;
    const q = argv.filter((a, i) => !a.startsWith("--") && !(li >= 0 && i === li + 1)).join(" ");
    if (!q) throw new Error('Dùng: --find-image "<từ khoá>"');
    return runFindImage(q, limit);
  }
  if (flags.has('--apply-json')) return runApplyJson(positional);
  if (flags.has('--apply-db')) return runApplyDb({ yes: flags.has('--yes') });
  console.log('Dùng: --check [--verify-urls] | --stamp | --find-image "<q>" | --apply-json | --apply-db [--yes]');
  return 0;
}

if (require.main === module) {
  main().then((code) => process.exit(code || 0)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  validateContent,
  countLessonWords,
  buildBody,
  loadSeed,
  listContentFiles,
  WORD_RANGE,
  MODULE_ORDER,
  PLACEHOLDER_MARKER,
};
