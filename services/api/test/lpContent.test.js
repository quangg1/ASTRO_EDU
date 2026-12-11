const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const {
  validateContent,
  countLessonWords,
  buildBody,
  loadSeed,
  listContentFiles,
  PLACEHOLDER_MARKER,
} = require('../scripts/lp-content');

const { lessons } = loadSeed();

/** Một bài hợp lệ tối thiểu (beginner) để thử các trường hợp lỗi. */
function makeValid(overrides = {}) {
  const filler = Array.from({ length: 800 }, (_, i) => `từ${i % 50}`).join(' ');
  return {
    id: 'solar-system__the-sun__beginner__0',
    sections: [
      { type: 'richtext', sectionLevel: 'main', title: 'Mở đầu', html: '<p>Đoạn mở đầu.</p>' },
      { type: 'richtext', sectionLevel: 'sub', title: 'Bạn sẽ học được', bullets: ['a', 'b', 'c'] },
      { type: 'richtext', sectionLevel: 'main', title: 'Mục 1', html: `<p>${filler}</p>` },
      { type: 'richtext', sectionLevel: 'main', title: 'Mục 2', html: '<p>Nội dung hai.</p>' },
      {
        type: 'chart',
        chartType: 'bar',
        title: 'Biểu đồ',
        caption: 'Nguồn: NASA.',
        chartData: [{ x: 'A', y: 1 }, { x: 'B', y: 2 }],
      },
      { type: 'callout', calloutVariant: 'warning', title: 'Hiểu nhầm thường gặp', content: 'Nội dung.' },
      { type: 'callout', calloutVariant: 'tip', content: 'Mở Khám phá → Mặt Trời.' },
      { type: 'richtext', sectionLevel: 'sub', title: 'Tóm tắt', bullets: ['x'] },
      {
        type: 'richtext',
        sectionLevel: 'sub',
        title: 'Nguồn',
        html: '<ul><li><a href="https://a.example/1">https://a.example/1</a></li><li><a href="https://a.example/2">https://a.example/2</a></li></ul>',
      },
    ],
    sources: [
      { label: 'A', url: 'https://a.example/1' },
      { label: 'B', url: 'https://a.example/2' },
    ],
    reviewedAt: '2026-12-11',
    wordCount: 0,
    ...overrides,
  };
}

function run(content, extra = {}) {
  if (content.wordCount === 0) content.wordCount = countLessonWords(content.sections);
  return validateContent(content, {
    seedEntry: lessons.get(content.id),
    moduleDir: 'solar-system',
    fileName: `${content.id}.json`,
    ...extra,
  });
}

test('bài mẫu hợp lệ không có lỗi', () => {
  const r = run(makeValid());
  assert.deepEqual(r.errors, []);
});

test('từ chối type section lạ, thiếu nguồn và số từ ngoài khoảng', () => {
  const c = makeValid();
  c.sections.splice(2, 0, { type: 'video', videoUrl: 'https://x.example/v' });
  c.sources = [{ label: 'A', url: 'https://a.example/1' }];
  const errs = run(c).errors.join('\n');
  assert.match(errs, /type "video" không hợp lệ/);
  assert.match(errs, /sources cần 2–5 mục/);
  const short = makeValid();
  short.sections = short.sections.filter((s) => s.title !== 'Mục 1');
  assert.match(run(short).errors.join('\n'), /số từ \d+ ngoài khoảng 700–1100/);
});

test('chart: kiểm tra hình dạng dữ liệu và yêu cầu title/nguồn', () => {
  const c = makeValid();
  const chart = c.sections.find((s) => s.type === 'chart');
  chart.chartData = [{ x: 'A', y: 'nope' }, { name: 'B', value: 2 }];
  chart.caption = 'không có';
  delete chart.title;
  const errs = run(c).errors.join('\n');
  assert.match(errs, /chartData\[0\]/);
  assert.match(errs, /chartData\[1\]/);
  assert.match(errs, /Nguồn/);
  assert.match(errs, /chart cần title/);
  const pie = makeValid();
  Object.assign(pie.sections.find((s) => s.type === 'chart'), { chartType: 'pie', chartData: [{ name: 'A', value: 1 }, { name: 'B', value: 2 }] });
  assert.deepEqual(run(pie).errors, []);
});

test('slider: chỉ cho phép x và Math.*, cấm tên hàm chứa chữ x', () => {
  const ok = makeValid();
  ok.sections.splice(4, 0, { type: 'slider', sliderMin: 1, sliderMax: 10, sliderStep: 1, sliderFormula: 'Math.sqrt(x) * 2', sliderLabel: 'x', sliderUnit: 'AU' });
  assert.deepEqual(run(ok).errors, []);
  const bad = makeValid();
  bad.sections.splice(4, 0, { type: 'slider', sliderMin: 1, sliderMax: 10, sliderStep: 1, sliderFormula: 'Math.exp(x) + y', sliderLabel: 'x', sliderUnit: '' });
  const errs = run(bad).errors.join('\n');
  assert.match(errs, /Math\.exp/);
  assert.match(errs, /định danh không hợp lệ/);
});

test('ảnh: chỉ nhận URL NASA hợp lệ hoặc ảnh có giấy phép khai báo', () => {
  const good = makeValid();
  good.sections.splice(4, 0, {
    type: 'image',
    imageUrl: 'https://images-assets.nasa.gov/image/PIA26681/PIA26681~medium.jpg',
    caption: 'Mặt Trời. Ảnh: NASA/GSFC/SDO (ảnh NASA).',
  });
  assert.deepEqual(run(good).errors, []);
  const bad = makeValid();
  bad.sections.splice(4, 0, { type: 'image', imageUrl: 'https://example.com/a.jpg', caption: 'Một bức ảnh bất kỳ. Ảnh: ai đó.' });
  assert.match(run(bad).errors.join('\n'), /không nằm trong danh sách cho phép/);
  const wiki = makeValid({ images: [{ url: 'https://upload.wikimedia.org/x.jpg', credit: 'Ai đó', license: 'CC-BY-4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:x.jpg' }] });
  wiki.sections.splice(4, 0, { type: 'image', imageUrl: 'https://upload.wikimedia.org/x.jpg', caption: 'Chú thích đủ dài. Ảnh: Ai đó (CC BY 4.0).' });
  assert.deepEqual(run(wiki).errors, []);
});

test('math: latex phải 1 dòng và render được bằng KaTeX', () => {
  const ok = makeValid();
  ok.sections.splice(4, 0, { type: 'math', title: 'Công thức', latex: '\\begin{gathered} a=b \\\\ c=d \\end{gathered}' });
  assert.deepEqual(run(ok).errors, []);
  const multi = makeValid();
  multi.sections.splice(4, 0, { type: 'math', title: 'Công thức', latex: 'a=b\nc=d' });
  assert.match(run(multi).errors.join('\n'), /1 dòng/);
  const broken = makeValid();
  broken.sections.splice(4, 0, { type: 'math', title: 'Công thức', latex: '\\frac{a}{' });
  assert.match(run(broken).errors.join('\n'), /latex|KaTeX/);
});

test('html: chặn thẻ không cho phép và thẻ không cân', () => {
  const c = makeValid();
  c.sections[0].html = '<p>ok <script>alert(1)</script></p>';
  assert.match(run(c).errors.join('\n'), /html chứa thẻ không cho phép/);
  const d = makeValid();
  d.sections[0].html = '<p>chưa đóng <strong>thẻ</p>';
  assert.match(run(d).errors.join('\n'), /không khớp|chưa đóng/);
});

test('callout: content là văn bản thuần', () => {
  const c = makeValid();
  c.sections.find((s) => s.type === 'callout').content = '<b>html</b>';
  assert.match(run(c).errors.join('\n'), /văn bản thuần/);
});

test('bài researcher bắt buộc có math; bài có sceneContext cần tip Khám phá', () => {
  const id = 'solar-system__the-sun__researcher__0';
  const entry = lessons.get(id);
  assert.ok(entry?.lesson.sceneContext, 'seed phải có sceneContext cho bài này');
  const filler = Array.from({ length: 1500 }, (_, i) => `từ${i % 70}`).join(' ');
  const c = makeValid({ id });
  c.sections.find((s) => s.title === 'Mục 1').html = `<p>${filler}</p>`;
  c.sections = c.sections.filter((s) => !(s.type === 'callout' && s.calloutVariant === 'tip'));
  c.wordCount = 0;
  const errs = run(c).errors.join('\n');
  assert.match(errs, /researcher cần ≥1 section math/);
  assert.match(errs, /sceneContext/);
});

test('buildBody gom richtext và callout thành HTML', () => {
  const body = buildBody(makeValid().sections);
  assert.match(body, /<h3>Mở đầu<\/h3>/);
  assert.match(body, /<ul><li>a<\/li>/);
  assert.match(body, /<blockquote><strong>Hiểu nhầm thường gặp<\/strong>/);
  assert.ok(!body.includes(PLACEHOLDER_MARKER));
});

test('mọi file nội dung đã viết đều hợp lệ và có trong seed', () => {
  const files = listContentFiles();
  const seen = new Set();
  for (const f of files) {
    const content = JSON.parse(fs.readFileSync(f.file, 'utf8'));
    const r = validateContent(content, { seedEntry: lessons.get(content.id), moduleDir: f.moduleId, fileName: f.name });
    assert.deepEqual(r.errors, [], `${path.basename(f.file)}: ${r.errors.join(' | ')}`);
    assert.ok(!seen.has(content.id), `id trùng: ${content.id}`);
    seen.add(content.id);
  }
});
