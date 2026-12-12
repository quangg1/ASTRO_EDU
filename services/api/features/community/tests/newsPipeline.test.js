const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  canonicalizeUrl,
  titleDedupeKey,
  cleanSourceTitle,
  cleanNewsText,
  isLikelyJunkNews,
  apodDisplayImageUrl,
  extractApodItem,
  extractVideoUrl,
  htmlToText,
  readingMinutesFromWords,
} = require('../lib/newsExtract');
const { guessTopicsFromText, normalizeTopicKeys } = require('../constants/newsTopics');
const {
  resolveFeedUrls,
  describeFeedSource,
  isApodLink,
  DEFAULT_FEEDS,
} = require('../constants/newsSources');
const { buildCandidate, candidateToPost } = require('../services/newsCrawlService');
const { normalizeTopic, buildForumPostFilter } = require('../lib/postListQuery');
const { extractFirstJsonObject } = require('../../../lib/ai/json');

const APOD_ITEM = {
  title: 'Phaethon&#039;s Brood',
  link: 'https://science.nasa.gov/image-article/apod-2026-december-12-phaethons-brood/',
  isoDate: '2026-12-12T05:05:00.000Z',
  apodHdurl:
    'https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2026/december/MSato_Phaethon-and-Geminids-v1.jpg',
  apodCredit:
    '<a href="mailto:mail [at] kaicho [dot] net">Mikiya Sato</a> ( <a href="http://www.nms.gr.jp/en/">Nippon Meteor Society</a> )',
  apodAlt: 'A field of stars with a short bright streak from an asteroid.',
  apodExplanation:
    '<strong>Explanation:</strong> Based on its well-measured orbit, <a href="#">3200 Phaethon</a> is recognized as the source of the meteoroid stream responsible for the annual <a href="#">Geminid Meteor Shower</a>. Even though most meteor shower parents are comets, 3200 Phaethon is a known near-Earth asteroid.<br><br><strong>Watch:</strong> <a href="#">Geminids</a><br><br><strong>Tomorrow\'s picture: </strong>meteor MAGIC',
};

describe('newsExtract', () => {
  it('canonicalizeUrl strips tracking, www, hash and trailing slash', () => {
    assert.equal(
      canonicalizeUrl('http://www.Space.com/foo/bar/?utm_source=rss&id=3#top'),
      'https://space.com/foo/bar?id=3',
    );
    assert.equal(canonicalizeUrl('ftp://x.org/a'), '');
    assert.equal(canonicalizeUrl('not a url'), '');
  });

  it('titleDedupeKey matches the same story across feeds', () => {
    assert.equal(
      titleDedupeKey('APOD: 2026 December 12 – Phaethon’s Brood Over Perseus'),
      titleDedupeKey("Phaethon's Brood over Perseus"),
    );
    assert.equal(
      titleDedupeKey('Science Release: Webb shows how supernova dust chronicles star evolution'),
      titleDedupeKey('Webb shows how supernova dust chronicles star evolution'),
    );
    assert.equal(titleDedupeKey('Short'), '');
  });

  it('cleanSourceTitle removes APOD date and release prefixes', () => {
    assert.equal(cleanSourceTitle('APOD: 2026 December 11 &#8211; Galaxies in the Furnace'), 'Galaxies in the Furnace');
    assert.equal(cleanSourceTitle('Photo Release: A cat nebula'), 'A cat nebula');
  });

  it('cleanNewsText keeps only the APOD explanation of a whole scraped page', () => {
    const page = "APOD Archive Index Search Explanation: Stars are far away. Tomorrow's picture: something";
    assert.equal(cleanNewsText(page), 'Stars are far away.');
    assert.equal(cleanNewsText('  plain   text '), 'plain text');
  });

  it('htmlToText does not leave spaces before punctuation after inline links', () => {
    assert.equal(htmlToText('the <a href="#">Geminid Meteor Shower</a>. Next'), 'the Geminid Meteor Shower. Next');
  });

  it('flags shopping / deal posts as junk', () => {
    assert.equal(isLikelyJunkNews({ title: 'Save $200 on this Celestron telescope deal alert' }), true);
    assert.equal(isLikelyJunkNews({ title: 'Best telescopes for beginners 2026' }), true);
    assert.equal(isLikelyJunkNews({ title: 'NASA and ESA sign a deal on Mars sample return' }), false);
    assert.equal(isLikelyJunkNews({ title: 'Webb sees a galaxy', link: 'https://space.com/deals/foo' }), true);
  });

  it('apodDisplayImageUrl resizes science.nasa.gov assets', () => {
    assert.equal(
      apodDisplayImageUrl('https://assets.science.nasa.gov/content/dam/science/cds/apod/x.jpg', 1200),
      'https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/x.jpg?w=1200&h=1200&fit=clip',
    );
    assert.equal(apodDisplayImageUrl('https://example.org/a.jpg'), 'https://example.org/a.jpg');
  });

  it('extractApodItem returns title, image, explanation, credit', () => {
    const a = extractApodItem(APOD_ITEM);
    assert.equal(a.title, "Phaethon's Brood");
    assert.match(a.imageUrl, /dynamicimage\/assets\/science\/cds\/apod/);
    assert.ok(a.explanation.startsWith('Based on its well-measured orbit, 3200 Phaethon'));
    assert.ok(!/Tomorrow|Watch:/.test(a.explanation));
    assert.equal(a.credit, 'Mikiya Sato (Nippon Meteor Society)');
    assert.equal(a.mediaType, 'image');
  });

  it('extractVideoUrl finds mp4 sources and YouTube iframes', () => {
    assert.equal(extractVideoUrl('<video><source src="https://a.org/v.mp4" type="video/mp4"></video>'), 'https://a.org/v.mp4');
    assert.equal(
      extractVideoUrl('<iframe src="//www.youtube.com/embed/abc?rel=0"></iframe>'),
      'https://www.youtube.com/embed/abc?rel=0',
    );
    assert.equal(extractVideoUrl('<p>none</p>'), null);
  });

  it('readingMinutesFromWords needs enough words', () => {
    assert.equal(readingMinutesFromWords(10), null);
    assert.equal(readingMinutesFromWords(100), 1);
    assert.equal(readingMinutesFromWords(1100), 5);
  });
});

describe('newsTopics', () => {
  it('guessTopicsFromText uses word boundaries', () => {
    assert.deepEqual(guessTopicsFromText('A routine mission briefing about emissions'), ['missions']);
    assert.ok(guessTopicsFromText('The Geminid meteor shower peaks tonight').includes('sky-events'));
    assert.ok(guessTopicsFromText('Webb images a distant galaxy cluster').includes('galaxies'));
    assert.deepEqual(guessTopicsFromText(''), []);
  });

  it('normalizeTopicKeys keeps only known keys', () => {
    assert.deepEqual(normalizeTopicKeys(['Planets', 'unknown', 'sky events', 'planets', 'stars', 'galaxies']), [
      'planets',
      'sky-events',
      'stars',
    ]);
    assert.deepEqual(normalizeTopicKeys(null), []);
  });
});

describe('newsSources', () => {
  it('resolveFeedUrls reads comma/newline env and falls back to defaults', () => {
    assert.deepEqual(resolveFeedUrls(''), DEFAULT_FEEDS);
    assert.deepEqual(resolveFeedUrls('https://a.org/rss, https://b.org/feed\nnot-a-url'), [
      'https://a.org/rss',
      'https://b.org/feed',
    ]);
    assert.ok(DEFAULT_FEEDS.includes('https://science.nasa.gov/feed/apod-basic/'));
  });

  it('describeFeedSource knows registry feeds and derives unknown ones', () => {
    assert.equal(describeFeedSource('https://www.eso.org/public/news/feed/').name, 'ESO');
    assert.equal(describeFeedSource('https://science.nasa.gov/feed/apod-basic/').kind, 'apod');
    const unknown = describeFeedSource('https://blog.example.org/rss.xml', 'Example Blog');
    assert.equal(unknown.name, 'Example Blog');
    assert.equal(unknown.logoUrl, 'https://blog.example.org/favicon.ico');
  });

  it('isApodLink detects APOD permalinks', () => {
    assert.equal(isApodLink(APOD_ITEM.link), true);
    assert.equal(isApodLink('https://apod.nasa.gov/apod/ap261212.html'), true);
    assert.equal(isApodLink('https://www.nasa.gov/news/foo'), false);
  });
});

describe('newsCrawlService.buildCandidate', () => {
  const rssSource = { id: 'eso', name: 'ESO', logoUrl: 'https://www.eso.org/favicon.ico', kind: 'rss' };

  it('builds an APOD candidate from the APOD feed', () => {
    const c = buildCandidate(APOD_ITEM, { id: 'apod', name: 'NASA APOD', logoUrl: null, kind: 'apod' });
    assert.equal(c.isApod, true);
    assert.equal(c.isExternalArticle, false);
    assert.match(c.contentHtml, /<p>Based on its well-measured orbit/);
    assert.match(c.contentHtml, /news-credit/);
    assert.equal(c.sourceId, 'apod');
  });

  it('routes APOD links found in other feeds through the APOD extractor', () => {
    const c = buildCandidate(APOD_ITEM, rssSource);
    assert.equal(c.sourceId, 'apod');
    assert.equal(c.sourceName, 'NASA APOD');
  });

  it('builds an RSS candidate with enclosure image and escaped excerpt', () => {
    const c = buildCandidate(
      {
        title: 'Gas found in youngest "dead" galaxy',
        link: 'https://www.eso.org/public/news/eso2615/?utm_source=rss',
        isoDate: '2026-12-10T08:00:00.000Z',
        description: 'Astronomers found <b>gas</b> in a dead galaxy & more <script>x</script>',
        enclosure: { url: 'https://cdn.eso.org/images/screen/eso2615a.jpg', type: 'image/jpeg' },
      },
      rssSource,
    );
    assert.equal(c.imageUrl, 'https://cdn.eso.org/images/screen/eso2615a.jpg');
    assert.equal(c.canonicalUrl, 'https://eso.org/public/news/eso2615');
    assert.equal(c.contentHtml, '<p>Astronomers found gas in a dead galaxy &amp; more</p>');
    assert.equal(c.needsPage, true);
    const post = candidateToPost({ ...c, topics: ['galaxies'] }, 'forum');
    assert.equal(post.isCrawled, true);
    assert.equal(post.viStatus, null);
    assert.equal(post.titleVi, null);
    assert.deepEqual(post.topics, ['galaxies']);
  });

  it('rejects junk and link-less items', () => {
    assert.equal(buildCandidate({ title: 'Telescope deals for Black Friday', link: 'https://space.com/x', description: 'x'.repeat(50) }, rssSource), null);
    assert.equal(buildCandidate({ title: 'No link', description: 'x'.repeat(50) }, rssSource), null);
  });
});

describe('postListQuery topic filter', () => {
  it('normalizeTopic accepts only slug-like keys', () => {
    assert.equal(normalizeTopic(' Sky-Events '), 'sky-events');
    assert.equal(normalizeTopic('$where'), '');
  });

  it('news forum filter adds topics and VI search fields', () => {
    const filter = buildForumPostFilter({ _id: 'f1', slug: 'tin-thien-van', isNews: true }, { topic: 'stars', q: 'sao' });
    assert.deepEqual(filter.$and[0], { topics: 'stars' });
    const fields = filter.$and[1].$or.map((cond) => Object.keys(cond)[0]);
    assert.deepEqual(fields, ['title', 'titleVi', 'summaryVi', 'content']);
  });
});

describe('ai json extraction', () => {
  it('keeps Vietnamese curly quotes inside valid JSON strings', () => {
    assert.deepEqual(extractFirstJsonObject('{"t":"thiên hà “chết”"}'), { t: 'thiên hà “chết”' });
    assert.deepEqual(extractFirstJsonObject('```json\n{“a”: “b”,}\n```'), { a: 'b' });
  });
});
