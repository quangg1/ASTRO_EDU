const test = require('node:test');
const assert = require('node:assert/strict');
const {
  sanitizeDiscussionHtml,
  sanitizeLessonHtml,
  sanitizeLessonSection,
  safeMediaUrl,
} = require('../shared/sanitizeRichHtml');
const { sanitizeDiscussionHtml: communitySanitize } = require('../features/community/lib/sanitizeHtml');
const { normalizeLessons } = require('../features/courses/lib/courseContentNormalizer');
const { normalizeModules } = require('../features/learning-path/lib/learningPathNormalize');

const BOTH = [
  ['discussion', sanitizeDiscussionHtml],
  ['lesson', sanitizeLessonHtml],
];

function assertNoScriptVectors(html) {
  assert.doesNotMatch(html, /onerror/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /javascript:/i);
  assert.doesNotMatch(html, /srcdoc/i);
  assert.doesNotMatch(html, /<script/i);
}

for (const [name, sanitize] of BOTH) {
  test(`${name}: strips <img onerror>`, () => {
    const out = sanitize('<p>hi</p><img src="https://x.test/a.png" onerror="alert(1)">');
    assertNoScriptVectors(out);
    assert.match(out, /<img src="https:\/\/x\.test\/a\.png" \/>/);
  });

  test(`${name}: strips slash-separated <img/src=x/onerror=...>`, () => {
    const out = sanitize('<img/src=x/onerror=alert(1)><img src=x onerror=alert(1)//>');
    // Không còn thuộc tính onerror; chuỗi "x/onerror=..." nếu còn chỉ nằm trong giá trị src.
    assert.doesNotMatch(out, /<img[^>]*\sonerror\s*=/i);
    assert.doesNotMatch(out, /<script/i);
  });

  test(`${name}: removes javascript: hrefs, including entity-encoded`, () => {
    const inputs = [
      '<a href="javascript:alert(1)">x</a>',
      '<a href="java&#x73;cript:alert(1)">x</a>',
      '<a href="&#106;avascript:alert(1)">x</a>',
      '<a href=" java\tscript:alert(1)">x</a>',
      '<a href="JaVaScRiPt:alert(1)">x</a>',
    ];
    for (const input of inputs) {
      const out = sanitize(input);
      assert.doesNotMatch(out, /href=/i, `${input} -> ${out}`);
      assert.doesNotMatch(out, /script:/i, `${input} -> ${out}`);
    }
  });

  test(`${name}: drops iframe srcdoc`, () => {
    const out = sanitize('<iframe srcdoc="<script>alert(1)</script>"></iframe><p>ok</p>');
    assertNoScriptVectors(out);
    assert.match(out, /<p>ok<\/p>/);
  });

  test(`${name}: removes script/style and keeps safe links with rel`, () => {
    const out = sanitize(
      '<script>alert(1)</script><style>p{}</style><a href="https://nasa.gov" target="_blank">n</a>',
    );
    assert.equal(
      out,
      '<a href="https://nasa.gov" target="_blank" rel="noopener noreferrer">n</a>',
    );
  });

  test(`${name}: only allows raster data:image sources`, () => {
    const out = sanitize(
      '<img src="data:image/png;base64,iVBORw0KGgo=" alt="a"><img src="data:text/html;base64,PHNjcmlwdD4=">',
    );
    assert.match(out, /data:image\/png/);
    assert.doesNotMatch(out, /data:text/);
  });
}

test('discussion: disallows iframes even from YouTube', () => {
  const out = sanitizeDiscussionHtml('<iframe src="https://www.youtube.com/embed/abc"></iframe>');
  assert.doesNotMatch(out, /iframe/i);
});

test('lesson: keeps YouTube embed iframes, drops other hosts', () => {
  const ok = sanitizeLessonHtml('<iframe src="https://www.youtube-nocookie.com/embed/abc" srcdoc="x"></iframe>');
  assert.equal(ok, '<iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe>');
  assert.equal(sanitizeLessonHtml('<iframe src="https://evil.test/embed/abc"></iframe>'), '');
  assert.equal(sanitizeLessonHtml('<iframe src="https://www.youtube.com/watch?v=abc"></iframe>'), '');
});

test('lesson: keeps tables, sub/sup and class on span/div', () => {
  const out = sanitizeLessonHtml(
    '<table><tbody><tr><td>H<sub>2</sub>O</td></tr></tbody></table><div class="note" onclick="x()">n</div>',
  );
  assert.equal(
    out,
    '<table><tbody><tr><td>H<sub>2</sub>O</td></tr></tbody></table><div class="note">n</div>',
  );
});

test('discussion: plain markdown without tags is left untouched', () => {
  const md = '> trích dẫn\n\n**đậm** và a < b';
  assert.equal(sanitizeDiscussionHtml(md), md);
});

test('community lib re-exports the allowlist sanitizer', () => {
  assert.equal(communitySanitize('<img src=x onerror=alert(1)>'), '<img src="x" />');
});

test('safeMediaUrl blocks script schemes but keeps http(s) and relative assets', () => {
  assert.equal(safeMediaUrl('https://x.test/v.mp4'), 'https://x.test/v.mp4');
  assert.equal(safeMediaUrl('/files/a.png'), '/files/a.png');
  assert.equal(safeMediaUrl('models/earth.glb'), 'models/earth.glb');
  assert.equal(safeMediaUrl('javascript:alert(1)'), null);
  assert.equal(safeMediaUrl('java\tscript:alert(1)'), null);
  assert.equal(safeMediaUrl('data:text/html,<script>1</script>'), null);
});

test('lesson section: sanitizes html/richtext content and embed URLs, leaves plain text sections', () => {
  const rich = sanitizeLessonSection({
    type: 'richtext',
    html: '<p onclick="x">a</p>',
    content: '<img src=x onerror=alert(1)>',
  });
  assert.equal(rich.html, '<p>a</p>');
  assert.equal(rich.content, '<img src="x" />');

  const embed = sanitizeLessonSection({ type: 'embed', embedUrl: 'javascript:alert(1)' });
  assert.equal(embed.embedUrl, null);

  const text = sanitizeLessonSection({ type: 'text', content: 'a < b <b>' });
  assert.equal(text.content, 'a < b <b>');
});

test('course lesson save path sanitizes content and sections', () => {
  const [lesson] = normalizeLessons([
    {
      title: 'L1',
      content: '<p>ok</p><script>alert(1)</script>',
      sections: [{ type: 'richtext', html: '<a href="javascript:alert(1)">x</a>' }],
    },
  ]);
  assert.equal(lesson.content, '<p>ok</p>');
  assert.equal(lesson.sections[0].html, '<a rel="noopener noreferrer">x</a>');
});

test('learning-path save path sanitizes lesson body and sections', () => {
  const { modules } = normalizeModules([
    {
      id: 'm1',
      nodes: [
        {
          id: 'n1',
          depths: {
            beginner: [
              {
                id: 'l1',
                body: '<p>b</p><img src=x onerror=alert(1)>',
                sections: [{ type: 'richtext', html: '<iframe srcdoc="<script>1</script>"></iframe><p>s</p>' }],
              },
            ],
          },
        },
      ],
    },
  ]);
  const lesson = modules[0].nodes[0].depths.beginner[0];
  assert.equal(lesson.body, '<p>b</p><img src="x" />');
  assert.equal(lesson.sections[0].html, '<p>s</p>');
});
