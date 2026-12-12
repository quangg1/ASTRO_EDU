/**
 * Chủ đề tin thiên văn (khóa cố định, nhãn tiếng Việt) — dùng cho lọc trên client
 * và làm danh sách hợp lệ khi model gắn chủ đề. Client giữ bản sao nhãn trong
 * `client/src/features/community/lib/newsTopics.ts` — thêm khóa mới thì sửa cả hai.
 *
 * `keywords` là heuristic rẻ (không cần LLM) — luôn chạy lúc crawl để tin mới có
 * chủ đề ngay cả khi gateway AI lỗi.
 */
const NEWS_TOPICS = [
  {
    key: 'planets',
    label: 'Hành tinh & Hệ Mặt Trời',
    hint: 'planets, moons, asteroids, comets, the Sun, Solar System bodies',
    keywords: [
      'planet', 'mercury', 'venus', 'mars', 'martian', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
      'moon', 'lunar', 'asteroid', 'comet', 'meteorite', 'solar wind', 'the sun', 'solar flare', 'sunspot',
      'europa', 'titan', 'enceladus', 'ceres', 'kuiper', 'dwarf planet',
    ],
  },
  {
    key: 'stars',
    label: 'Sao & tinh vân',
    hint: 'stars, nebulae, star clusters, supernovae, stellar evolution',
    keywords: [
      'star', 'stellar', 'nebula', 'supernova', 'cluster', 'white dwarf', 'neutron star', 'pulsar',
      'red giant', 'protostar', 'star-forming', 'star formation', 'magnetar', 'binary star', 'variable star',
    ],
  },
  {
    key: 'galaxies',
    label: 'Thiên hà & vũ trụ học',
    hint: 'galaxies, Milky Way, cosmology, dark matter, dark energy, early universe',
    keywords: [
      'galaxy', 'galaxies', 'milky way', 'andromeda', 'cosmolog*', 'dark matter', 'dark energy', 'big bang',
      'early universe', 'cosmic microwave', 'quasar', 'redshift', 'galactic',
    ],
  },
  {
    key: 'black-holes',
    label: 'Hố đen & vũ trụ cực hạn',
    hint: 'black holes, gravitational waves, gamma-ray bursts, high-energy astrophysics',
    keywords: ['black hole', 'gravitational wave', 'event horizon', 'gamma-ray', 'x-ray', 'accretion', 'ligo'],
  },
  {
    key: 'exoplanets',
    label: 'Ngoại hành tinh & sự sống',
    hint: 'exoplanets, habitability, astrobiology, search for life',
    keywords: ['exoplanet', 'habitable', 'astrobiolog*', 'biosignature', 'alien life', 'transit', 'super-earth', 'hot jupiter'],
  },
  {
    key: 'missions',
    label: 'Sứ mệnh & kính thiên văn',
    hint: 'space missions, spacecraft, launches, astronauts, telescopes, space stations',
    keywords: [
      'mission', 'spacecraft', 'probe', 'rover', 'launch', 'rocket', 'astronaut', 'iss', 'space station',
      'artemis', 'webb', 'hubble', 'telescope', 'orbiter', 'lander', 'satellite', 'clipper', 'juno',
      'bepicolombo', 'roman space', 'euclid', 'gaia', 'spacex', 'starship',
    ],
  },
  {
    key: 'earth',
    label: 'Trái Đất từ không gian',
    hint: 'Earth observation, climate, aurora, space weather effects on Earth',
    keywords: ['earth', 'climate', 'aurora', 'ocean', 'atmosphere', 'hurricane', 'wildfire', 'space weather', 'geomagnetic'],
  },
  {
    key: 'sky-events',
    label: 'Hiện tượng bầu trời',
    hint: 'night sky events to observe: eclipses, meteor showers, conjunctions, comets visible, skywatching',
    keywords: [
      'eclipse', 'meteor shower', 'meteors', 'geminid', 'perseid', 'leonid', 'conjunction', 'supermoon',
      'full moon', 'skywatch', 'night sky', 'visible tonight', 'occultation', 'equinox', 'solstice', 'astrophotograph*',
    ],
  },
];

const NEWS_TOPIC_KEYS = NEWS_TOPICS.map((t) => t.key);
const NEWS_TOPIC_KEY_SET = new Set(NEWS_TOPIC_KEYS);

/** Lọc + khử trùng lặp khóa chủ đề, tối đa `max`. */
function normalizeTopicKeys(raw, max = 3) {
  const list = Array.isArray(raw) ? raw : [];
  const out = [];
  for (const item of list) {
    const key = String(item || '').trim().toLowerCase().replace(/[\s_]+/g, '-');
    if (NEWS_TOPIC_KEY_SET.has(key) && !out.includes(key)) out.push(key);
    if (out.length >= max) break;
  }
  return out;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Từ khóa khớp theo ranh giới từ (để "iss" không khớp "mission"); hậu tố `*` = khớp
 * tiền tố (cosmolog* → cosmology, cosmological); còn lại cho phép số nhiều -s/-es.
 */
const KEYWORD_RES = new Map(
  NEWS_TOPICS.map((topic) => [
    topic.key,
    topic.keywords.map((kw) =>
      kw.endsWith('*')
        ? new RegExp(`\\b${escapeRe(kw.slice(0, -1))}`, 'i')
        : new RegExp(`\\b${escapeRe(kw)}(?:s|es)?\\b`, 'i'),
    ),
  ]),
);

/** Gắn chủ đề theo từ khóa (tiếng Anh) — xếp theo số từ khóa khớp, tối đa `max`. */
function guessTopicsFromText(text, max = 3) {
  const hay = String(text || '');
  if (hay.trim().length < 3) return [];
  const scored = [];
  for (const topic of NEWS_TOPICS) {
    let score = 0;
    for (const re of KEYWORD_RES.get(topic.key)) {
      if (re.test(hay)) score += 1;
    }
    if (score > 0) scored.push({ key: topic.key, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, max).map((s) => s.key);
}

function topicLabel(key) {
  return NEWS_TOPICS.find((t) => t.key === key)?.label || key;
}

module.exports = {
  NEWS_TOPICS,
  NEWS_TOPIC_KEYS,
  normalizeTopicKeys,
  guessTopicsFromText,
  topicLabel,
};
