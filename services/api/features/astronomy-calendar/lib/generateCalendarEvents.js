/**
 * Sinh sự kiện lịch thiên văn — computed (astronomy-engine) + catalog (IMO meteors).
 *
 * Nguồn đối chiếu (kiểm tra 12/2026, xem scripts/print-astronomy-calendar.js):
 *  - Pha trăng: khớp timeanddate.com (Hà Nội) ±1 phút.
 *  - Nguyệt thực / nhật thực: khớp NASA GSFC Five Millennium Canon (giờ cực đại ±1 phút,
 *    độ lớn bóng tối ±0.005).
 *  - Mưa sao băng: λ☉ (J2000), radiant, V∞, ZHR theo IMO Working List of Visual Meteor Showers;
 *    giờ cực đại tính lại mỗi năm từ λ☉ (Quadrantids 2027 → 03:34 UT 4/1, IMO: "near 3:30 UT").
 */

const path = require('path');
const {
  Body,
  Observer,
  SearchMoonQuarter,
  NextMoonQuarter,
  SearchLunarEclipse,
  NextLunarEclipse,
  SearchGlobalSolarEclipse,
  NextGlobalSolarEclipse,
  SearchRelativeLongitude,
  SearchMaxElongation,
  GeoVector,
  AngleBetween,
  AngleFromSun,
  MakeTime,
} = require('astronomy-engine');

const meteorCatalog = require('../data/meteorShowers.json');
const {
  bodyHorizon,
  fmtTime,
  fmtDate,
  localDayStartUtc,
  localTimeOn,
  searchSunLongitudeJ2000,
} = require('./astroObserving');

const VN_TZ = 420;

const MOON_PHASE_VI = ['Trăng non', 'Trăng thượng huyền', 'Trăng tròn', 'Trăng hạ huyền'];

/** "Bán nguyệt" nghĩa là nửa vầng trăng — nguyệt thực penumbral là nguyệt thực NỬA TỐI. */
const LUNAR_ECLIPSE_VI = {
  penumbral: 'Nguyệt thực nửa tối',
  partial: 'Nguyệt thực một phần',
  total: 'Nguyệt thực toàn phần',
};

const SOLAR_ECLIPSE_VI = {
  partial: 'Nhật thực một phần',
  annular: 'Nhật thực hình khuyên',
  total: 'Nhật thực toàn phần',
  hybrid: 'Nhật thực lai',
};

const PLANETS = {
  mercury: { body: Body.Mercury, nameVi: 'Sao Thủy', target: 'planet-mercury' },
  venus: { body: Body.Venus, nameVi: 'Sao Kim', target: 'planet-venus' },
  mars: { body: Body.Mars, nameVi: 'Sao Hỏa', target: 'planet-mars' },
  jupiter: { body: Body.Jupiter, nameVi: 'Sao Mộc', target: 'planet-jupiter' },
  saturn: { body: Body.Saturn, nameVi: 'Sao Thổ', target: 'planet-saturn' },
};

const EVENING_PLANETS = ['venus', 'mars', 'jupiter', 'saturn', 'mercury'].map((key) => ({
  key,
  body: PLANETS[key].body,
  exploreTarget: PLANETS[key].target,
  nameVi: PLANETS[key].nameVi,
}));

/** Mã mục tiêu bầu trời (Explore Sky) cho chòm sao phương Tây — khớp westernExploreTargetId(). */
function constellationSkyTarget(nativeName) {
  const slug = String(nativeName || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `constellation-western-${slug}` : null;
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

function addHours(date, hours) {
  return new Date(date.getTime() + hours * 3600000);
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

const isoDay = (d) => d.toISOString().slice(0, 10);
const vnWhen = (d) => `${fmtTime(d, VN_TZ)} ngày ${fmtDate(d, VN_TZ)}`;

function generateMoonPhaseEvents(start, end) {
  const events = [];
  let mq = SearchMoonQuarter(start);
  const guard = 200;
  let n = 0;
  while (mq.time.date <= end && n < guard) {
    const peak = mq.time.date;
    if (peak >= start) {
      const titleVi = MOON_PHASE_VI[mq.quarter] || 'Pha trăng';
      const isNewMoon = mq.quarter === 0;
      const summaries = [
        `Mặt Trăng nằm cùng phía Mặt Trời nên không nhìn thấy — đêm tối nhất tháng, hợp để ngắm sao và Ngân Hà.`,
        `Nửa đĩa trăng được chiếu sáng; thấy từ chiều tối, lặn khoảng nửa đêm.`,
        `Mặt Trăng tròn mọc lúc hoàng hôn và ở trên trời suốt đêm.`,
        `Nửa đĩa trăng được chiếu sáng; mọc khoảng nửa đêm, thấy rõ trước bình minh.`,
      ];
      events.push({
        id: `moon-q${mq.quarter}-${isoDay(peak)}`,
        type: 'moon_phase',
        source: 'computed:astronomy-engine',
        titleVi,
        summaryVi: `${titleVi} lúc ${vnWhen(peak)} (giờ VN). ${summaries[mq.quarter]}`,
        startAt: peak,
        endAt: peak,
        peakAt: peak,
        exploreView: isNewMoon ? null : 'sky',
        exploreTarget: isNewMoon ? null : 'planet-moon',
        lessonHref: isNewMoon
          ? '/tutorial/sky-motion/moon-phases/sky-motion__moon-phases__beginner__0'
          : null,
        priority: mq.quarter === 2 ? 8 : isNewMoon ? 4 : 5,
      });
    }
    mq = NextMoonQuarter(mq);
    n += 1;
  }
  return events;
}

function generateLunarEclipseEvents(start, end) {
  const events = [];
  let le = SearchLunarEclipse(start);
  const guard = 40;
  let n = 0;
  while (n < guard) {
    const peak = le?.peak?.date;
    if (!peak || peak > end) break;
    if (peak >= start) {
      const kindKey = String(le.kind || '').toLowerCase();
      const titleVi = LUNAR_ECLIPSE_VI[kindKey] || 'Nguyệt thực';
      const halfMinutes = Math.max(le.sd_penum || 0, 60);
      events.push({
        id: `lunar-eclipse-${isoDay(peak)}`,
        type: 'lunar_eclipse',
        source: 'computed:astronomy-engine',
        titleVi,
        summaryVi: `${titleVi} — cực đại lúc ${vnWhen(peak)} (giờ VN). Khả năng quan sát phụ thuộc Mặt Trăng có ở trên chân trời Việt Nam lúc đó hay không.`,
        startAt: addMinutes(peak, -halfMinutes),
        endAt: addMinutes(peak, halfMinutes),
        peakAt: peak,
        exploreView: 'sky',
        exploreTarget: 'planet-moon',
        priority: kindKey === 'total' ? 10 : kindKey === 'partial' ? 8 : 6,
      });
    }
    le = NextLunarEclipse(le.peak);
    n += 1;
  }
  return events;
}

/**
 * Nhật thực toàn cầu (kể cả khi Việt Nam không thấy — thẻ sẽ ghi rõ "không quan sát được").
 * Chi tiết địa phương (giờ tiếp xúc, độ che) tính khi hiển thị theo vị trí người xem.
 */
function generateSolarEclipseEvents(start, end) {
  const events = [];
  let ge = SearchGlobalSolarEclipse(start);
  const guard = 40;
  let n = 0;
  while (n < guard) {
    const peak = ge?.peak?.date;
    if (!peak || peak > end) break;
    if (peak >= start) {
      const kindKey = String(ge.kind || '').toLowerCase();
      const titleVi = SOLAR_ECLIPSE_VI[kindKey] || 'Nhật thực';
      events.push({
        id: `solar-eclipse-${isoDay(peak)}`,
        type: 'solar_eclipse',
        source: 'computed:astronomy-engine',
        titleVi,
        summaryVi: `${titleVi} — cực đại toàn cầu lúc ${vnWhen(peak)} (giờ VN). Không bao giờ nhìn trực tiếp Mặt Trời khi không có kính lọc chuyên dụng.`,
        startAt: addHours(peak, -3),
        endAt: addHours(peak, 3),
        peakAt: peak,
        exploreView: 'sky',
        exploreTarget: 'planet-sun',
        priority: kindKey === 'total' ? 9 : 7,
      });
    }
    ge = NextGlobalSolarEclipse(ge.peak);
    n += 1;
  }
  return events;
}

/** Giờ cực đại mưa sao băng năm `year` từ λ☉ (J2000) của IMO. */
function meteorPeakForYear(row, year) {
  const approx = Date.UTC(year, (row.approxPeakMonth || 1) - 1, row.approxPeakDay || 1);
  if (Number.isFinite(row.lambdaSunJ2000)) {
    const hit = searchSunLongitudeJ2000(row.lambdaSunJ2000, new Date(approx - 6 * 86400000), 12);
    if (hit) return hit;
  }
  return new Date(approx + 12 * 3600000);
}

function findMeteorShower(eventId) {
  const id = String(eventId || '');
  const m = id.match(/^(.+)-(\d{4})$/);
  if (!m) return null;
  const row = meteorCatalog.find((r) => r.slug === m[1]);
  return row ? { row, year: Number(m[2]) } : null;
}

function generateMeteorShowerEvents(start, end) {
  const events = [];
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();

  for (let year = startYear; year <= endYear; year += 1) {
    for (const row of meteorCatalog) {
      const peak = meteorPeakForYear(row, year);
      const halfWindow = Math.max(1, Number(row.windowDays) || 2);
      const windowStart = addDays(peak, -halfWindow);
      const windowEnd = addDays(peak, halfWindow);
      if (windowEnd < start || windowStart > end) continue;

      events.push({
        id: `${row.slug}-${year}`,
        type: 'meteor_shower',
        source: 'catalog:imo-working-list',
        titleVi: row.titleVi,
        summaryVi: row.summaryVi || '',
        startAt: windowStart,
        endAt: windowEnd,
        peakAt: peak,
        exploreView: 'sky',
        exploreTarget: constellationSkyTarget(row.constellationNative),
        priority: row.priority ?? 6,
      });
    }
  }
  return events;
}

/* ───────────── Sự kiện hành tinh ───────────── */

function generateOppositionEvents(start, end) {
  const events = [];
  for (const key of ['mars', 'jupiter', 'saturn']) {
    const p = PLANETS[key];
    let t = MakeTime(start);
    for (let guard = 0; guard < 4; guard += 1) {
      const hit = SearchRelativeLongitude(p.body, 0, t);
      if (!hit || hit.date > end) break;
      if (hit.date >= start) {
        const peak = hit.date;
        events.push({
          id: `planet-opposition-${key}-${isoDay(peak)}`,
          type: 'planet_highlight',
          source: 'computed:astronomy-engine',
          titleVi: `${p.nameVi} xung đối`,
          summaryVi: `${p.nameVi} nằm đối diện Mặt Trời (${vnWhen(peak)} giờ VN): mọc lúc hoàng hôn, thấy suốt đêm và sáng nhất trong năm.`,
          startAt: addDays(peak, -7),
          endAt: addDays(peak, 7),
          peakAt: peak,
          exploreView: 'sky',
          exploreTarget: p.target,
          priority: key === 'mars' ? 9 : 8,
        });
      }
      t = hit.AddDays(30);
    }
  }
  return events;
}

function generateElongationEvents(start, end) {
  const events = [];
  for (const key of ['mercury', 'venus']) {
    const p = PLANETS[key];
    let t = MakeTime(addDays(start, -1));
    for (let guard = 0; guard < 12; guard += 1) {
      const ev = SearchMaxElongation(p.body, t);
      if (!ev || ev.time.date > end) break;
      if (ev.time.date >= start) {
        const peak = ev.time.date;
        const evening = ev.visibility === 'evening';
        const elong = Math.round(ev.elongation * 10) / 10;
        events.push({
          id: `planet-elongation-${key}-${isoDay(peak)}`,
          type: 'planet_highlight',
          source: 'computed:astronomy-engine',
          titleVi: `${p.nameVi} xa Mặt Trời nhất (${evening ? 'buổi tối' : 'buổi sáng'})`,
          summaryVi: `${p.nameVi} cách Mặt Trời ${elong}° — ${evening ? 'tìm ở chân trời phía Tây ngay sau hoàng hôn' : 'tìm ở chân trời phía Đông trước bình minh'}.`,
          startAt: addDays(peak, key === 'mercury' ? -4 : -10),
          endAt: addDays(peak, key === 'mercury' ? 4 : 10),
          peakAt: peak,
          exploreView: 'sky',
          exploreTarget: p.target,
          priority: key === 'venus' ? 7 : 5,
        });
      }
      t = ev.time.AddDays(10);
    }
  }
  return events;
}

function separationDeg(a, b, date) {
  const t = MakeTime(date);
  return AngleBetween(GeoVector(a, t, true), GeoVector(b, t, true));
}

/** Giao hội hành tinh–hành tinh gần (< 2°), cả hai cách Mặt Trời > 15° để còn nhìn thấy. */
function generateConjunctionEvents(start, end, maxSepDeg = 2) {
  const keys = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const events = [];
  const stepMs = 12 * 3600000;
  for (let i = 0; i < keys.length; i += 1) {
    for (let j = i + 1; j < keys.length; j += 1) {
      const a = PLANETS[keys[i]];
      const b = PLANETS[keys[j]];
      let prev2 = null;
      let prev1 = null;
      for (let ms = start.getTime() - stepMs; ms <= end.getTime() + stepMs; ms += stepMs) {
        const cur = { ms, sep: separationDeg(a.body, b.body, new Date(ms)) };
        if (prev2 && prev1 && prev1.sep < prev2.sep && prev1.sep <= cur.sep && prev1.sep < maxSepDeg) {
          // tinh chỉnh quanh cực tiểu (bước 20 phút)
          let best = prev1;
          for (let m2 = prev2.ms; m2 <= cur.ms; m2 += 20 * 60000) {
            const s = separationDeg(a.body, b.body, new Date(m2));
            if (s < best.sep) best = { ms: m2, sep: s };
          }
          const peak = new Date(best.ms);
          const t = MakeTime(peak);
          const elongA = AngleFromSun(a.body, t);
          const elongB = AngleFromSun(b.body, t);
          if (peak >= start && peak <= end && Math.min(elongA, elongB) > 15) {
            const sep = Math.round(best.sep * 10) / 10;
            events.push({
              id: `planet-conjunction-${keys[i]}-${keys[j]}-${isoDay(peak)}`,
              type: 'planet_highlight',
              source: 'computed:astronomy-engine',
              titleVi: `${a.nameVi} gặp ${b.nameVi}`,
              summaryVi: `${a.nameVi} và ${b.nameVi} chỉ cách nhau ${sep}° trên bầu trời (gần nhất lúc ${vnWhen(peak)} giờ VN) — vừa trong một khung ống nhòm.`,
              startAt: addDays(peak, -2),
              endAt: addDays(peak, 2),
              peakAt: peak,
              exploreView: 'sky',
              exploreTarget: keys[i] === 'mercury' ? b.target : a.target,
              priority: sep < 1 ? 8 : 6,
            });
          }
        }
        prev2 = prev1;
        prev1 = cur;
      }
    }
  }
  return events;
}

function planetVisibleEvening(observer, at) {
  const o = new Observer(observer.lat, observer.lon, 0);
  if (bodyHorizon(Body.Sun, at, o).altDeg > -6) return null;

  const results = [];
  for (const p of EVENING_PLANETS) {
    const hor = bodyHorizon(p.body, at, o);
    if (hor.altDeg >= 12) {
      results.push({
        ...p,
        altDeg: Math.round(hor.altDeg * 10) / 10,
        azDeg: Math.round(hor.azDeg),
      });
    }
  }
  return results;
}

function generateTonightPlanetHighlights(now, observer) {
  const dayStart = localDayStartUtc(now, observer.tzOffsetMinutes);
  const sampleTimes = [
    localTimeOn(dayStart, 19, 0),
    localTimeOn(dayStart, 20, 30),
    localTimeOn(dayStart, 21, 30),
  ];

  const seen = new Set();
  const events = [];

  for (const at of sampleTimes) {
    const visible = planetVisibleEvening(observer, at);
    if (!visible) continue;
    for (const p of visible) {
      if (seen.has(p.exploreTarget)) continue;
      seen.add(p.exploreTarget);
      const endOfNight = localTimeOn(dayStart, 23, 59);
      events.push({
        id: `tonight-${p.exploreTarget}-${isoDay(dayStart)}`,
        type: 'planet_highlight',
        source: 'computed:astronomy-engine',
        titleVi: `${p.nameVi} tối nay`,
        summaryVi: `${p.nameVi} cao khoảng ${p.altDeg}° (phương vị ${p.azDeg}°) lúc ${fmtTime(at, observer.tzOffsetMinutes)}.`,
        startAt: at,
        endAt: endOfNight,
        peakAt: at,
        exploreView: 'sky',
        exploreTarget: p.exploreTarget,
        priority: 9,
      });
    }
  }
  return events;
}

/**
 * @param {{ start: Date, end: Date, observer: { lat: number, lon: number, tzOffsetMinutes: number }, includeTonightPlanets?: boolean, includePlanetEvents?: boolean, now?: Date }} opts
 */
function generateCalendarEvents(opts) {
  const { start, end, observer } = opts;
  const now = opts.now instanceof Date ? opts.now : new Date();

  const segments = [
    ...generateMoonPhaseEvents(start, end),
    ...generateLunarEclipseEvents(start, end),
    ...generateSolarEclipseEvents(start, end),
    ...generateMeteorShowerEvents(start, end),
  ];

  if (opts.includePlanetEvents !== false) {
    segments.push(
      ...generateOppositionEvents(start, end),
      ...generateElongationEvents(start, end),
      ...generateConjunctionEvents(start, end),
    );
  }

  if (opts.includeTonightPlanets !== false) {
    segments.push(...generateTonightPlanetHighlights(now, observer));
  }

  return segments.sort((a, b) => {
    const pa = a.peakAt || a.startAt;
    const pb = b.peakAt || b.startAt;
    return pa - pb || (b.priority ?? 0) - (a.priority ?? 0);
  });
}

module.exports = {
  generateCalendarEvents,
  generateTonightPlanetHighlights,
  planetVisibleEvening,
  meteorPeakForYear,
  findMeteorShower,
  constellationSkyTarget,
  meteorCatalog,
  PLANETS,
  LUNAR_ECLIPSE_VI,
  SOLAR_ECLIPSE_VI,
  meteorCatalogPath: path.join(__dirname, '../data/meteorShowers.json'),
};
