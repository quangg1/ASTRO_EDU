/**
 * Thông tin quan sát theo vị trí người xem (Hà Nội / TP.HCM / Đà Nẵng / toạ độ tuỳ chọn):
 * giờ đỉnh (giờ địa phương), có thấy từ Việt Nam không, giờ xem tốt nhất, hướng & độ cao,
 * độ sáng Mặt Trăng, cách xem — và dữ liệu hình học để client vẽ minh hoạ SVG.
 *
 * Tính lúc phục vụ (không lưu DB) nên sự kiện đã nhập từ trước cũng có số liệu đúng.
 */

const {
  Body,
  MakeTime,
  SearchLunarEclipse,
  SearchGlobalSolarEclipse,
  SearchLocalSolarEclipse,
  Illumination,
} = require('astronomy-engine');
const {
  round,
  makeObserver,
  compassVi,
  fmtTime,
  fmtDate,
  fmtDateYear,
  localParts,
  nightAround,
  bodyHorizon,
  starHorizon,
  sunAltitude,
  moonIllumination,
  moonSnapshot,
  moonPhaseNameVi,
  moonPhaseAngle,
  searchRiseSetSafe,
  sampleTimes,
  planetMagnitude,
  earthShadowAtMoon,
  solarDiscView,
  solarObscurationAt,
  addMinutes,
  localDayStartUtc,
  localTimeOn,
  MOON_RADIUS_KM,
} = require('./astroObserving');
const {
  findMeteorShower,
  meteorPeakForYear,
  constellationSkyTarget,
  PLANETS,
  LUNAR_ECLIPSE_VI,
  SOLAR_ECLIPSE_VI,
} = require('./generateCalendarEvents');

const CACHE_MAX = 1500;
const cache = new Map();

function iso(d) {
  return d instanceof Date && !Number.isNaN(d.getTime()) ? d.toISOString() : null;
}

function placeLabel(observer) {
  return observer.labelVi || `${observer.lat.toFixed(2)}°, ${observer.lon.toFixed(2)}°`;
}

/** "02:10 rạng sáng 14/12" / "20:30 tối 13/12" — giờ địa phương kèm buổi. */
function whenVi(date, tz) {
  const p = localParts(date, tz);
  const part =
    p.hour < 4 ? 'rạng sáng' : p.hour < 11 ? 'sáng' : p.hour < 13 ? 'trưa' : p.hour < 18 ? 'chiều' : 'tối';
  return `${fmtTime(date, tz)} ${part} ${fmtDate(date, tz)}`;
}

function rangeVi(start, end, tz) {
  const sameDay = fmtDate(start, tz) === fmtDate(end, tz);
  return sameDay
    ? `${fmtTime(start, tz)}–${fmtTime(end, tz)} ngày ${fmtDate(end, tz)}`
    : `${fmtTime(start, tz)} ${fmtDate(start, tz)} → ${fmtTime(end, tz)} ${fmtDate(end, tz)}`;
}

function directionInfo(altDeg, azDeg) {
  const compass = compassVi(azDeg);
  if (altDeg >= 75) {
    return {
      altDeg: round(altDeg),
      azDeg: Math.round(azDeg),
      compassVi: compass,
      labelVi: `Gần thiên đỉnh — gần như ngay trên đầu (cao ~${Math.round(altDeg)}°)`,
    };
  }
  return {
    altDeg: round(altDeg),
    azDeg: Math.round(azDeg),
    compassVi: compass,
    labelVi: `Hướng ${compass}, cao ~${Math.max(0, Math.round(altDeg))}° so với chân trời`,
  };
}

/** "ở hướng Đông Bắc, cao ~45°" hoặc "gần thiên đỉnh" khi rất cao. */
function whereVi(altDeg, azDeg) {
  if (altDeg >= 75) return `gần thiên đỉnh (ngay trên đầu, cao ~${Math.round(altDeg)}°)`;
  return `ở hướng ${compassVi(azDeg)}, cao ~${Math.max(0, Math.round(altDeg))}°`;
}

function visibility(status, labelVi, detailVi = '') {
  return { status, labelVi, detailVi };
}

function moonInterference(illumPct, moonUpFraction, riseAt, setAt, tz) {
  if (illumPct <= 25) return `Trăng mờ (${illumPct}%) — gần như không ảnh hưởng`;
  if (moonUpFraction <= 0.1) return `Trăng ${illumPct}% nhưng ở dưới chân trời trong giờ xem tốt nhất`;
  if (moonUpFraction < 0.9) {
    if (setAt) return `Trăng ${illumPct}% — lặn lúc ${fmtTime(setAt, tz)}, trời tối hơn sau giờ đó`;
    if (riseAt) return `Trăng ${illumPct}% — mọc lúc ${fmtTime(riseAt, tz)}, nên xem trước giờ đó`;
    return `Trăng ${illumPct}% ở trên trời một phần thời gian xem`;
  }
  return `Trăng sáng ${illumPct}% ở trên trời suốt giờ xem — chỉ thấy được các sao băng sáng`;
}

/** Mọc/lặn của thiên thể gần khung đêm. */
function riseSetNear(body, obs, night) {
  const from = new Date(night.start.getTime() - 6 * 3600000);
  const rise = searchRiseSetSafe(body, obs, +1, from, 1.25);
  const riseAt = rise && rise <= night.end ? rise : null;
  const set = searchRiseSetSafe(body, obs, -1, riseAt || from, 1.25);
  const setAt = set && set <= new Date(night.end.getTime() + 8 * 3600000) ? set : null;
  return { riseAt, setAt };
}

function skyLink(target, at) {
  return { view: 'sky', target: target || null, time: iso(at) };
}

/* ───────────── Pha trăng ───────────── */

function moonPhaseDetails(raw, observer, obs) {
  const tz = observer.tzOffsetMinutes;
  const peak = new Date(raw.peakAt || raw.startAt);
  const phaseAtPeak = moonPhaseAngle(peak);
  const quarter = Math.round(phaseAtPeak / 90) % 4;
  const illumPct = Math.round(moonIllumination(peak) * 100);

  if (quarter === 0) {
    // Trăng non: gợi ý tìm trăng lưỡi liềm mảnh ~2 ngày sau, sau hoàng hôn.
    const dayStart = localDayStartUtc(new Date(peak.getTime() + 2 * 86400000), tz);
    const sunset = searchRiseSetSafe(Body.Sun, obs, -1, localTimeOn(dayStart, 12), 1);
    const crescentAt = sunset ? addMinutes(sunset, 30) : localTimeOn(dayStart, 18, 30);
    const snap = moonSnapshot(crescentAt, obs);
    return {
      peakAt: iso(peak),
      peakLocalVi: whenVi(peak, tz),
      visibility: visibility(
        'educational',
        'Không nhìn thấy Mặt Trăng',
        'Mặt Trăng ở cùng phía với Mặt Trời và bị chìm trong ánh sáng ban ngày.',
      ),
      best: null,
      direction: null,
      moon: { illuminationPct: illumPct, phaseNameVi: 'Trăng non', altDeg: null, interferenceVi: 'Không có ánh trăng — đêm tối nhất tháng' },
      howToWatchVi:
        `Đây là đêm tối nhất của tháng — thời điểm tốt nhất để ngắm sao, Ngân Hà và các thiên hà mờ ở nơi xa đèn. ` +
        `Khoảng tối ${fmtDate(crescentAt, tz)}, tìm vầng trăng lưỡi liềm rất mảnh (${snap.illuminationPct}% sáng) ở chân trời phía ${compassVi(snap.azDeg)}, cao ~${Math.max(0, Math.round(snap.altDeg))}° lúc ${fmtTime(crescentAt, tz)}.`,
      facts: [
        { labelVi: 'Thời điểm trăng non', valueVi: whenVi(peak, tz) },
        { labelVi: 'Trăng lưỡi liềm đầu tiên', valueVi: `~${fmtTime(crescentAt, tz)} tối ${fmtDate(crescentAt, tz)}, hướng ${compassVi(snap.azDeg)}` },
      ],
      sky: skyLink('planet-moon', crescentAt),
      visual: {
        kind: 'moon',
        phaseDeg: round(phaseAtPeak, 1),
        illuminationPct: illumPct,
        brightLimbAngleDeg: null,
        at: iso(peak),
      },
    };
  }

  // Các pha còn lại: tìm giờ Mặt Trăng cao nhất trong lúc trời tối (Mặt Trời < −6°) ±14h quanh đỉnh.
  const samples = sampleTimes(new Date(peak.getTime() - 14 * 3600000), new Date(peak.getTime() + 14 * 3600000), 15)
    .map((at) => ({ at, sun: sunAltitude(at, obs), moon: bodyHorizon(Body.Moon, at, obs) }));
  const dark = samples.filter((s) => s.sun < -6 && s.moon.altDeg > 0);
  const pool = dark.length ? dark : samples.filter((s) => s.moon.altDeg > 0);
  const best = (pool.length ? pool : samples).reduce((a, b) => (b.moon.altDeg > a.moon.altDeg ? b : a));
  const snap = moonSnapshot(best.at, obs);
  const night = nightAround(best.at, tz);
  const { riseAt, setAt } = riseSetNear(Body.Moon, obs, night);

  const name = ['Trăng non', 'Trăng thượng huyền', 'Trăng tròn', 'Trăng hạ huyền'][quarter];
  const parts = [];
  if (riseAt) parts.push(`mọc lúc ${fmtTime(riseAt, tz)} (${fmtDate(riseAt, tz)}) ở hướng ${compassVi(bodyHorizon(Body.Moon, riseAt, obs).azDeg)}`);
  if (setAt) parts.push(`lặn lúc ${fmtTime(setAt, tz)} (${fmtDate(setAt, tz)})`);
  const riseSetVi = parts.length ? `Mặt Trăng ${parts.join(', ')}. ` : '';

  const tips = {
    1: 'Thời điểm đẹp nhất để xem miệng hố và núi dọc đường ranh sáng–tối bằng ống nhòm hoặc kính thiên văn nhỏ.',
    2: 'Trăng tròn rất sáng — nhìn bằng mắt thường hoặc ống nhòm; ánh trăng làm mờ các sao yếu nên không hợp để ngắm sao, Ngân Hà.',
    3: 'Thấy rõ lúc rạng sáng ở bầu trời phía Nam–Tây Nam; ống nhòm cho thấy rõ miệng hố dọc đường ranh sáng–tối.',
  };

  return {
    peakAt: iso(peak),
    peakLocalVi: whenVi(peak, tz),
    visibility: visibility(
      best.sun < -6 && best.moon.altDeg > 10 ? 'visible' : best.moon.altDeg > 0 ? 'partly' : 'not_visible',
      best.moon.altDeg > 10 ? `Thấy rõ từ ${placeLabel(observer)}` : 'Mặt Trăng thấp',
    ),
    best: { at: iso(best.at), startAt: null, endAt: null, labelVi: `Cao nhất lúc ${whenVi(best.at, tz)}` },
    direction: directionInfo(best.moon.altDeg, best.moon.azDeg),
    moon: { illuminationPct: snap.illuminationPct, phaseNameVi: name, altDeg: snap.altDeg, interferenceVi: null },
    howToWatchVi: `${riseSetVi}Lúc ${fmtTime(best.at, tz)} Mặt Trăng ${whereVi(best.moon.altDeg, best.moon.azDeg)}. ${tips[quarter]}`,
    facts: [
      { labelVi: 'Thời điểm đúng pha', valueVi: whenVi(peak, tz) },
      { labelVi: 'Phần đĩa được chiếu sáng', valueVi: `${illumPct}%` },
      ...(riseAt ? [{ labelVi: 'Trăng mọc', valueVi: whenVi(riseAt, tz) }] : []),
      ...(setAt ? [{ labelVi: 'Trăng lặn', valueVi: whenVi(setAt, tz) }] : []),
    ],
    sky: skyLink('planet-moon', best.at),
    visual: {
      kind: 'moon',
      phaseDeg: snap.phaseDeg,
      illuminationPct: snap.illuminationPct,
      brightLimbAngleDeg: snap.brightLimbAngleDeg,
      at: iso(best.at),
    },
  };
}

/* ───────────── Nguyệt thực ───────────── */

function lunarEclipseDetails(raw, observer, obs) {
  const tz = observer.tzOffsetMinutes;
  const approx = new Date(raw.peakAt || raw.startAt);
  const le = SearchLunarEclipse(new Date(approx.getTime() - 2 * 86400000));
  if (!le || Math.abs(le.peak.date - approx) > 2 * 86400000) return null;
  const peak = le.peak.date;
  const kind = String(le.kind || '').toLowerCase();
  const titleVi = LUNAR_ECLIPSE_VI[kind] || 'Nguyệt thực';
  const shadow = earthShadowAtMoon(peak);

  const contactDefs = [
    ['P1', 'Bắt đầu nửa tối', -le.sd_penum],
    ['U1', 'Bắt đầu một phần', -le.sd_partial],
    ['U2', 'Bắt đầu toàn phần', -le.sd_total],
    ['MAX', 'Cực đại', 0],
    ['U3', 'Kết thúc toàn phần', le.sd_total],
    ['U4', 'Kết thúc một phần', le.sd_partial],
    ['P4', 'Kết thúc nửa tối', le.sd_penum],
  ];
  const contacts = contactDefs
    .filter(([key, , m]) => key === 'MAX' || m !== 0)
    .map(([key, labelVi, m]) => {
      const at = addMinutes(peak, m);
      const moon = bodyHorizon(Body.Moon, at, obs);
      return { key, labelVi, at: iso(at), timeVi: whenVi(at, tz), moonAltDeg: round(moon.altDeg) };
    });

  const path = sampleTimes(addMinutes(peak, -le.sd_penum - 30), addMinutes(peak, le.sd_penum + 30), 10).map((at) => {
    const s = earthShadowAtMoon(at);
    return { at: iso(at), x: Math.round(s.eastKm), y: Math.round(s.northKm) };
  });

  const peakMoon = bodyHorizon(Body.Moon, peak, obs);
  const upCount = contacts.filter((c) => c.moonAltDeg > 0).length;
  let vis;
  if (peakMoon.altDeg > 0 && upCount === contacts.length) {
    vis = visibility('visible', `Thấy trọn vẹn từ ${placeLabel(observer)}`);
  } else if (peakMoon.altDeg > 0) {
    vis = visibility('partly', `Thấy một phần từ ${placeLabel(observer)}`, 'Mặt Trăng mọc hoặc lặn trong lúc diễn ra nguyệt thực.');
  } else if (upCount > 0) {
    vis = visibility('partly', 'Chỉ thấy giai đoạn đầu/cuối', 'Lúc cực đại Mặt Trăng ở dưới chân trời.');
  } else {
    vis = visibility('not_visible', 'Không quan sát được từ Việt Nam', 'Mặt Trăng ở dưới chân trời trong suốt thời gian nguyệt thực.');
  }

  if (kind === 'penumbral' && shadow.penumbralMagnitude < 0.3 && vis.status !== 'not_visible') {
    vis = visibility(
      'partly',
      'Trăng ở trên trời nhưng gần như không thấy thay đổi',
      'Mặt Trăng chỉ lướt qua rìa vùng nửa tối của Trái Đất.',
    );
  }

  const visibleContacts = contacts.filter((c) => c.moonAltDeg > 0);
  const bestAt = peakMoon.altDeg > 0 ? peak : visibleContacts.length ? new Date(visibleContacts[0].at) : peak;
  const bestHor = bodyHorizon(Body.Moon, bestAt, obs);

  const penumbralNote =
    kind === 'penumbral' && shadow.penumbralMagnitude < 0.3
      ? `Lần này Mặt Trăng chỉ chạm rìa vùng nửa tối (độ lớn ${shadow.penumbralMagnitude.toFixed(3)}) nên mắt thường và cả ảnh chụp gần như không thể nhận ra sự thay đổi. `
      : kind === 'penumbral'
      ? 'Nguyệt thực nửa tối rất khó nhận ra bằng mắt thường: Mặt Trăng chỉ hơi xỉn đi ở phía gần vùng tối, rõ nhất khi chụp ảnh so sánh trước–trong–sau. '
      : kind === 'partial'
        ? 'Một phần Mặt Trăng chìm vào bóng tối của Trái Đất, phần bị che trông sẫm màu. '
        : 'Lúc toàn phần, Mặt Trăng chuyển màu đỏ đồng do ánh sáng Mặt Trời khúc xạ qua khí quyển Trái Đất. ';
  const howTo =
    vis.status === 'not_visible'
      ? `${penumbralNote}Lần này Mặt Trăng ở dưới chân trời Việt Nam nên không xem trực tiếp được — có thể theo dõi qua livestream của các đài quan sát.`
      : `${penumbralNote}Không cần kính lọc, an toàn khi nhìn bằng mắt thường; ống nhòm giúp thấy rõ sắc độ. Lúc ${fmtTime(bestAt, tz)} Mặt Trăng ${whereVi(bestHor.altDeg, bestHor.azDeg)}${bestHor.altDeg < 10 ? ' — rất thấp, cần nơi có chân trời thoáng' : ''}.`;

  return {
    peakAt: iso(peak),
    peakLocalVi: whenVi(peak, tz),
    visibility: vis,
    best: vis.status === 'not_visible'
      ? null
      : {
          at: iso(bestAt),
          startAt: visibleContacts[0]?.at || null,
          endAt: visibleContacts[visibleContacts.length - 1]?.at || null,
          labelVi: visibleContacts.length > 1
            ? rangeVi(new Date(visibleContacts[0].at), new Date(visibleContacts[visibleContacts.length - 1].at), tz)
            : `Lúc ${whenVi(bestAt, tz)}`,
        },
    direction: vis.status === 'not_visible' ? null : directionInfo(bestHor.altDeg, bestHor.azDeg),
    moon: { illuminationPct: 100, phaseNameVi: 'Trăng tròn', altDeg: round(peakMoon.altDeg), interferenceVi: null },
    howToWatchVi: howTo,
    facts: [
      { labelVi: 'Loại', valueVi: titleVi },
      { labelVi: 'Cực đại', valueVi: whenVi(peak, tz) },
      { labelVi: 'Độ lớn bóng tối (umbral)', valueVi: shadow.umbralMagnitude.toFixed(3) },
      { labelVi: 'Độ lớn nửa tối (penumbral)', valueVi: shadow.penumbralMagnitude.toFixed(3) },
      { labelVi: 'Độ cao Mặt Trăng lúc cực đại', valueVi: `${round(peakMoon.altDeg)}°` },
    ],
    sky: skyLink('planet-moon', bestAt),
    visual: {
      kind: 'lunar_eclipse',
      eclipseKind: kind,
      umbralMagnitude: round(shadow.umbralMagnitude, 3),
      penumbralMagnitude: round(shadow.penumbralMagnitude, 3),
      umbraRadiusKm: Math.round(shadow.umbraKm),
      penumbraRadiusKm: Math.round(shadow.penumbraKm),
      moonRadiusKm: MOON_RADIUS_KM,
      peak: { x: Math.round(shadow.eastKm), y: Math.round(shadow.northKm) },
      path,
      contacts,
    },
  };
}

/* ───────────── Nhật thực ───────────── */

function solarEclipseDetails(raw, observer, obs) {
  const tz = observer.tzOffsetMinutes;
  const approx = new Date(raw.peakAt || raw.startAt);
  const ge = SearchGlobalSolarEclipse(new Date(approx.getTime() - 3 * 86400000));
  if (!ge || Math.abs(ge.peak.date - approx) > 3 * 86400000) return null;
  const peak = ge.peak.date;
  const kind = String(ge.kind || '').toLowerCase();
  const titleVi = SOLAR_ECLIPSE_VI[kind] || 'Nhật thực';

  let local = null;
  try {
    const le = SearchLocalSolarEclipse(new Date(peak.getTime() - 86400000), obs);
    if (le && Math.abs(le.peak.time.date - peak) < 86400000) local = le;
  } catch {
    local = null;
  }

  const safety =
    'An toàn: KHÔNG nhìn trực tiếp Mặt Trời, kể cả bằng kính râm, phim X-quang hay ống nhòm thường. Chỉ dùng kính lọc đạt chuẩn ISO 12312-2 hoặc phương pháp chiếu (lỗ kim, chiếu qua ống nhòm lên giấy).';

  if (local) {
    const geoPeakAt = local.peak.time.date;
    const contacts = [
      ['C1', 'Bắt đầu', local.partial_begin],
      ['C2', 'Bắt đầu toàn phần/hình khuyên', local.total_begin],
      ['MAX', 'Cực đại', local.peak],
      ['C3', 'Kết thúc toàn phần/hình khuyên', local.total_end],
      ['C4', 'Kết thúc', local.partial_end],
    ]
      .filter(([, , ev]) => ev && ev.time)
      .map(([key, labelVi, ev]) => ({
        key,
        labelVi,
        at: iso(ev.time.date),
        timeVi: whenVi(ev.time.date, tz),
        sunAltDeg: round(ev.altitude),
      }));
    const localKind = String(local.kind || '').toLowerCase();
    const beginAt = local.partial_begin.time.date;
    const endAt = local.partial_end.time.date;

    // Mặt Trời có thể mọc/lặn giữa chừng: chỉ phần trên chân trời mới xem được.
    let visStart = beginAt;
    let visEnd = endAt;
    let horizonNoteVi = '';
    if (local.partial_begin.altitude <= 0) {
      const rise = searchRiseSetSafe(Body.Sun, obs, +1, beginAt, 1);
      if (rise && rise < endAt) {
        visStart = rise;
        horizonNoteVi = `Mặt Trời mọc lúc ${fmtTime(rise, tz)} khi nhật thực đang diễn ra. `;
      }
    }
    if (local.partial_end.altitude <= 0) {
      const set = searchRiseSetSafe(Body.Sun, obs, -1, beginAt, 1);
      if (set && set > visStart) {
        visEnd = set;
        horizonNoteVi = `Mặt Trời lặn lúc ${fmtTime(set, tz)} khi nhật thực còn đang diễn ra — cần chân trời phía Tây thật thoáng. `;
      }
    }
    const peakVisible = local.peak.altitude > 0;
    const bestAt = peakVisible
      ? geoPeakAt
      : Math.abs(visEnd - geoPeakAt) < Math.abs(visStart - geoPeakAt)
        ? visEnd
        : visStart;
    const obscPct = peakVisible
      ? Math.round((local.obscuration || 0) * 1000) / 10
      : Math.round(solarObscurationAt(bestAt, observer.lat, observer.lon) * 1000) / 10;
    const disc = solarDiscView(bestAt, observer.lat, observer.lon);
    const sunHor = bodyHorizon(Body.Sun, bestAt, obs);
    const lowSun = sunHor.altDeg < 10;

    return {
      peakAt: iso(peak),
      peakLocalVi: whenVi(peak, tz),
      visibility: visibility(
        peakVisible && !lowSun ? 'visible' : 'partly',
        localKind === 'partial'
          ? `Nhật thực một phần tại ${placeLabel(observer)} (che tối đa ~${obscPct}% khi còn thấy)`
          : `Nằm trong vùng ${SOLAR_ECLIPSE_VI[localKind] || 'nhật thực'} tại ${placeLabel(observer)}`,
        peakVisible ? '' : 'Lúc cực đại hình học Mặt Trời đã ở dưới chân trời.',
      ),
      best: {
        at: iso(bestAt),
        startAt: iso(visStart),
        endAt: iso(visEnd),
        labelVi: rangeVi(visStart, visEnd, tz),
      },
      direction: directionInfo(sunHor.altDeg, sunHor.azDeg),
      moon: { illuminationPct: 0, phaseNameVi: 'Trăng non', altDeg: null, interferenceVi: null },
      howToWatchVi:
        `${horizonNoteVi}Quan sát được ${rangeVi(visStart, visEnd, tz)}; lúc ${fmtTime(bestAt, tz)} Mặt Trời ${whereVi(sunHor.altDeg, sunHor.azDeg)} và bị che ~${obscPct}%. ${safety}`,
      facts: [
        { labelVi: 'Loại (toàn cầu)', valueVi: titleVi },
        { labelVi: 'Tại vị trí bạn', valueVi: SOLAR_ECLIPSE_VI[localKind] || 'Nhật thực một phần' },
        { labelVi: 'Thấy được', valueVi: rangeVi(visStart, visEnd, tz) },
        { labelVi: 'Diện tích Mặt Trời bị che (khi thấy được)', valueVi: `~${obscPct}%` },
        { labelVi: 'Cực đại toàn cầu', valueVi: whenVi(peak, tz) },
      ],
      sky: skyLink('planet-sun', bestAt),
      visual: {
        kind: 'solar_eclipse',
        eclipseKind: kind,
        localKind,
        obscurationPct: obscPct,
        viewLabelVi: `Nhìn từ ${placeLabel(observer)} lúc ${fmtTime(bestAt, tz)}`,
        disc,
        greatest: ge.latitude != null ? { lat: round(ge.latitude), lon: round(ge.longitude) } : null,
        contacts,
        visibleFromObserver: true,
      },
    };
  }

  const greatest = ge.latitude != null ? { lat: round(ge.latitude), lon: round(ge.longitude) } : null;
  const disc = greatest ? solarDiscView(peak, greatest.lat, greatest.lon) : null;
  const obscPct = ge.obscuration != null ? Math.round(ge.obscuration * 1000) / 10 : null;
  const latVi = greatest ? `${Math.abs(greatest.lat)}°${greatest.lat >= 0 ? 'B' : 'N'}, ${Math.abs(greatest.lon)}°${greatest.lon >= 0 ? 'Đ' : 'T'}` : '';
  return {
    peakAt: iso(peak),
    peakLocalVi: whenVi(peak, tz),
    visibility: visibility(
      'not_visible',
      'Không quan sát được từ Việt Nam',
      `Bóng Mặt Trăng không đi qua ${placeLabel(observer)} lần này.`,
    ),
    best: null,
    direction: null,
    moon: { illuminationPct: 0, phaseNameVi: 'Trăng non', altDeg: null, interferenceVi: null },
    howToWatchVi: `Ở Việt Nam không thấy được lần nhật thực này${greatest ? `; điểm cực đại nằm ở ${latVi}` : ''} lúc ${whenVi(peak, tz)} (giờ VN). Có thể xem trực tuyến qua các kênh phát sóng trực tiếp. ${safety}`,
    facts: [
      { labelVi: 'Loại', valueVi: titleVi },
      { labelVi: 'Cực đại toàn cầu', valueVi: `${whenVi(peak, tz)} (giờ VN)` },
      ...(greatest ? [{ labelVi: 'Điểm cực đại', valueVi: latVi }] : []),
    ],
    sky: skyLink('planet-sun', peak),
    visual: {
      kind: 'solar_eclipse',
      eclipseKind: kind,
      localKind: null,
      obscurationPct: obscPct,
      viewLabelVi: greatest ? `Nhìn từ điểm cực đại (${latVi})` : 'Tại điểm cực đại',
      disc,
      greatest,
      contacts: [],
      visibleFromObserver: false,
    },
  };
}

/* ───────────── Mưa sao băng ───────────── */

function meteorDetails(raw, observer, obs) {
  const tz = observer.tzOffsetMinutes;
  const found = findMeteorShower(raw.computeId || raw.id);
  if (!found) return null;
  const { row, year } = found;
  const peak = meteorPeakForYear(row, year);
  const night = nightAround(peak, tz);
  const illum = moonIllumination(peak);
  const illumPct = Math.round(illum * 100);

  const samples = sampleTimes(night.start, night.end, 10).map((at) => {
    const sun = sunAltitude(at, obs);
    const rad = starHorizon(row.radiantRaDeg, row.radiantDecDeg, at, obs);
    const moon = bodyHorizon(Body.Moon, at, obs);
    const dark = sun < -12;
    const score = dark && rad.altDeg > 0 ? Math.sin((rad.altDeg * Math.PI) / 180) * (moon.altDeg > 0 ? 1 - 0.7 * illum : 1) : 0;
    return { at, sun, rad, moon, dark, score };
  });
  const darkSamples = samples.filter((s) => s.dark);
  const maxDarkAlt = darkSamples.reduce((m, s) => Math.max(m, s.rad.altDeg), -90);
  const best = samples.reduce((a, b) => (b.score > a.score ? b : a), samples[0]);

  const threshold = maxDarkAlt >= 35 ? 25 : Math.max(5, maxDarkAlt - 10);
  const bestIdx = samples.indexOf(best);
  let i0 = bestIdx;
  let i1 = bestIdx;
  while (i0 > 0 && samples[i0 - 1].dark && samples[i0 - 1].rad.altDeg >= threshold) i0 -= 1;
  while (i1 < samples.length - 1 && samples[i1 + 1].dark && samples[i1 + 1].rad.altDeg >= threshold) i1 += 1;
  const windowSamples = samples.slice(i0, i1 + 1);
  const winStart = samples[i0].at;
  const winEnd = samples[i1].at;
  const moonUpFraction = windowSamples.filter((s) => s.moon.altDeg > 0).length / Math.max(1, windowSamples.length);
  const { riseAt: moonRise, setAt: moonSet } = riseSetNear(Body.Moon, obs, night);
  const interference = moonInterference(illumPct, moonUpFraction, moonRise, moonSet, tz);

  const status = maxDarkAlt >= 30 ? 'visible' : maxDarkAlt >= 10 ? 'partly' : 'not_visible';
  const vis = visibility(
    status,
    status === 'visible'
      ? `Thấy tốt từ ${placeLabel(observer)}`
      : status === 'partly'
        ? `Điểm tỏa thấp (tối đa ${Math.round(maxDarkAlt)}°)`
        : 'Điểm tỏa quá thấp ở Việt Nam',
    status === 'visible'
      ? ''
      : 'Điểm tỏa càng thấp thì số sao băng thấy được càng ít, vì một phần lớn sao băng rơi dưới chân trời.',
  );
  const bestRate = row.zhr * Math.max(0, Math.sin((best.rad.altDeg * Math.PI) / 180));
  const nightLabel = `đêm ${fmtDate(night.start, tz)} rạng sáng ${fmtDate(night.end, tz)}`;
  const activity = row.activity ? `${row.activity.from[1]}/${row.activity.from[0]} – ${row.activity.to[1]}/${row.activity.to[0]}` : null;

  const howTo =
    status === 'not_visible'
      ? `Từ ${placeLabel(observer)} điểm tỏa gần như không lên khỏi chân trời trong giờ trời tối nên rất khó thấy sao băng của trận mưa này.`
      : `Xem tốt nhất ${rangeVi(winStart, winEnd, tz)} (${nightLabel}). ` +
        `Điểm tỏa ở chòm ${row.constellationVi}, lúc ${fmtTime(best.at, tz)} ${whereVi(best.rad.altDeg, best.rad.azDeg)}. ` +
        `Không cần nhìn thẳng vào điểm tỏa: nằm ngửa nhìn rộng lên khoảng giữa trời, lệch 40–60° khỏi điểm tỏa, để mắt thích nghi bóng tối 20–30 phút, tránh nhìn điện thoại. ` +
        `${interference}.`;

  const profile = samples
    .filter((_, idx) => idx % 3 === 0)
    .map((s) => ({ at: iso(s.at), radiantAltDeg: round(s.rad.altDeg), sunAltDeg: round(s.sun), moonAltDeg: round(s.moon.altDeg) }));

  return {
    peakAt: iso(peak),
    peakLocalVi: whenVi(peak, tz),
    visibility: vis,
    best: status === 'not_visible'
      ? null
      : { at: iso(best.at), startAt: iso(winStart), endAt: iso(winEnd), labelVi: `${rangeVi(winStart, winEnd, tz)}` },
    direction: status === 'not_visible' ? null : directionInfo(best.rad.altDeg, best.rad.azDeg),
    moon: {
      illuminationPct: illumPct,
      phaseNameVi: moonPhaseNameVi(moonPhaseAngle(peak)),
      altDeg: round(best.moon.altDeg),
      interferenceVi: interference,
    },
    howToWatchVi: howTo,
    facts: [
      { labelVi: 'Cực đại (theo λ☉ IMO)', valueVi: whenVi(peak, tz) },
      ...(activity ? [{ labelVi: 'Thời gian hoạt động', valueVi: activity }] : []),
      { labelVi: 'ZHR (điều kiện lý tưởng)', valueVi: `${row.zhr}/giờ${row.zhrNoteVi ? ` — ${row.zhrNoteVi}` : ''}` },
      ...(status === 'not_visible'
        ? []
        : [{ labelVi: 'Ước tính tối đa tại đây', valueVi: `~${Math.max(1, Math.round(bestRate))}/giờ (trời rất tối, không trăng); thành phố thấy ít hơn nhiều` }]),
      { labelVi: 'Tốc độ', valueVi: `${row.velocityKms} km/s` },
      { labelVi: 'Nguồn gốc', valueVi: row.parentVi },
      { labelVi: 'Độ sáng Mặt Trăng', valueVi: `${illumPct}%` },
    ],
    sky: skyLink(constellationSkyTarget(row.constellationNative), best.at),
    visual: {
      kind: 'meteor_shower',
      radiantRaDeg: row.radiantRaDeg,
      radiantDecDeg: row.radiantDecDeg,
      constellationNative: row.constellationNative,
      constellationVi: row.constellationVi,
      at: iso(best.at),
      lat: observer.lat,
      lon: observer.lon,
      radiantAltDeg: round(best.rad.altDeg),
      radiantAzDeg: Math.round(best.rad.azDeg),
      moon: { altDeg: round(best.moon.altDeg), azDeg: Math.round(best.moon.azDeg), illuminationPct: illumPct },
      zhr: row.zhr,
      velocityKms: row.velocityKms,
      profile,
    },
  };
}

/* ───────────── Hành tinh ───────────── */

function parsePlanetEvent(raw) {
  const id = String(raw.computeId || raw.id || '');
  const m = id.match(/^planet-(opposition|elongation|conjunction)-([a-z]+)(?:-([a-z]+))?-\d{4}-\d{2}-\d{2}$/);
  if (m) {
    const keys = [m[2], m[3]].filter((k) => k && PLANETS[k]);
    if (keys.length) return { kind: m[1], keys };
  }
  const t = String(raw.exploreTarget || '').replace(/^planet-/, '');
  if (PLANETS[t]) return { kind: 'highlight', keys: [t] };
  return null;
}

function planetDetails(raw, observer, obs) {
  const tz = observer.tzOffsetMinutes;
  const parsed = parsePlanetEvent(raw);
  if (!parsed) return null;
  const peak = new Date(raw.peakAt || raw.startAt);
  const night = nightAround(peak, tz);
  const bodies = parsed.keys.map((k) => ({ key: k, ...PLANETS[k] }));

  const samples = sampleTimes(night.start, night.end, 10).map((at) => {
    const sun = sunAltitude(at, obs);
    const hs = bodies.map((b) => bodyHorizon(b.body, at, obs));
    const minAlt = Math.min(...hs.map((h) => h.altDeg));
    return { at, sun, hs, minAlt };
  });
  const dark = samples.filter((s) => s.sun < -6);
  const best = (dark.length ? dark : samples).reduce((a, b) => (b.minAlt > a.minAlt ? b : a));
  const status = best.minAlt >= 10 ? 'visible' : best.minAlt >= 3 ? 'partly' : 'not_visible';
  const main = bodies[0];
  const mainHor = best.hs[0];
  const mag = planetMagnitude(main.body, best.at);
  const { riseAt, setAt } = riseSetNear(main.body, obs, night);
  const moonSnap = moonSnapshot(best.at, obs);

  const names = bodies.map((b) => b.nameVi).join(' và ');
  let howTo;
  const facts = [];
  if (parsed.kind === 'opposition') {
    let extra = '';
    if (main.key === 'jupiter') extra = ' Ống nhòm đặt cố định đã thấy được các vệ tinh Galileo như những chấm sáng nhỏ cạnh hành tinh.';
    if (main.key === 'mars') extra = ' Kính thiên văn nhỏ thấy đĩa màu cam; Sao Hỏa sáng hơn hẳn các sao xung quanh.';
    if (main.key === 'saturn') {
      try {
        const tilt = Illumination(Body.Saturn, MakeTime(best.at)).ring_tilt;
        extra = ` Kính thiên văn nhỏ (phóng đại ~30 lần) thấy vành, lúc này nghiêng khoảng ${Math.abs(Math.round(tilt))}° so với hướng nhìn.`;
      } catch {
        extra = ' Kính thiên văn nhỏ (phóng đại ~30 lần) thấy được vành.';
      }
    }
    howTo =
      `${main.nameVi} ${riseAt ? `mọc lúc ${fmtTime(riseAt, tz)} ở hướng Đông` : 'đã ở trên trời khi trời tối'}, ở trên trời suốt đêm và cao nhất lúc ${fmtTime(best.at, tz)} (${whereVi(mainHor.altDeg, mainHor.azDeg)}). ` +
      `Nhìn bằng mắt thường như một "ngôi sao" sáng không nhấp nháy.${extra}`;
    facts.push({ labelVi: 'Xung đối', valueVi: whenVi(peak, tz) });
  } else if (parsed.kind === 'elongation') {
    const evening = localParts(best.at, tz).hour >= 12;
    howTo =
      `${evening ? 'Ngay sau hoàng hôn' : 'Trước bình minh'}, tìm ${main.nameVi} ở chân trời phía ${compassVi(mainHor.azDeg)}: lúc ${fmtTime(best.at, tz)} cao ~${Math.round(mainHor.altDeg)}°. ` +
      (main.key === 'mercury'
        ? 'Sao Thủy luôn thấp và chỉ thấy trong khoảng 30–60 phút, cần chân trời thoáng (biển, đồng ruộng, sân thượng cao). Ống nhòm giúp tìm dễ hơn — tuyệt đối không quét ống nhòm khi Mặt Trời còn trên trời.'
        : 'Sao Kim là thiên thể sáng nhất sau Mặt Trời và Mặt Trăng, rất dễ thấy bằng mắt thường; kính thiên văn nhỏ thấy pha như trăng bán nguyệt.');
    facts.push({ labelVi: 'Xa Mặt Trời nhất', valueVi: whenVi(peak, tz) });
  } else if (parsed.kind === 'conjunction') {
    const sep = bodies.length === 2 ? round(Math.hypot(best.hs[0].altDeg - best.hs[1].altDeg, (best.hs[0].azDeg - best.hs[1].azDeg) * Math.cos((best.hs[0].altDeg * Math.PI) / 180)), 1) : null;
    howTo =
      `Lúc ${fmtTime(best.at, tz)}, ${names} ${whereVi(best.minAlt, mainHor.azDeg)}${sep != null ? `, cách nhau ~${sep}°` : ''}. ` +
      'Hai "ngôi sao" sáng nằm sát nhau dễ nhận ra bằng mắt thường; ống nhòm thấy cả hai trong cùng một khung.';
    facts.push({ labelVi: 'Gần nhau nhất', valueVi: whenVi(peak, tz) });
  } else {
    howTo = `Lúc ${fmtTime(best.at, tz)}, ${main.nameVi} ${whereVi(mainHor.altDeg, mainHor.azDeg)}.`;
  }
  if (status === 'not_visible') {
    howTo = `Từ ${placeLabel(observer)}, ${names} ở quá thấp hoặc dưới chân trời trong lúc trời tối quanh thời điểm này.`;
  }
  if (mag != null) facts.push({ labelVi: `Độ sáng ${main.nameVi}`, valueVi: `cấp ${mag}` });
  facts.push({ labelVi: 'Mặt Trăng', valueVi: `${moonSnap.illuminationPct}% — ${moonSnap.phaseNameVi}` });

  return {
    peakAt: iso(peak),
    peakLocalVi: whenVi(peak, tz),
    visibility: visibility(
      status,
      status === 'visible' ? `Thấy tốt từ ${placeLabel(observer)}` : status === 'partly' ? 'Thấp sát chân trời' : 'Không thấy được từ Việt Nam',
    ),
    best: status === 'not_visible' ? null : { at: iso(best.at), startAt: null, endAt: null, labelVi: `Lúc ${whenVi(best.at, tz)}` },
    direction: status === 'not_visible' ? null : directionInfo(mainHor.altDeg, mainHor.azDeg),
    moon: { illuminationPct: moonSnap.illuminationPct, phaseNameVi: moonSnap.phaseNameVi, altDeg: moonSnap.altDeg, interferenceVi: null },
    howToWatchVi: howTo,
    facts,
    sky: skyLink(main.target, best.at),
    visual: {
      kind: 'planets',
      at: iso(best.at),
      sunAltDeg: round(best.sun),
      bodies: bodies.map((b, idx) => ({
        id: b.key,
        nameVi: b.nameVi,
        altDeg: round(best.hs[idx].altDeg),
        azDeg: round(best.hs[idx].azDeg),
        mag: planetMagnitude(b.body, best.at),
      })),
      moon: moonSnap.altDeg > 0 ? { altDeg: moonSnap.altDeg, azDeg: moonSnap.azDeg, illuminationPct: moonSnap.illuminationPct, phaseDeg: moonSnap.phaseDeg } : null,
    },
    riseAt: iso(riseAt),
    setAt: iso(setAt),
  };
}

/* ───────────── API ───────────── */

function computeObservingDetailsUncached(raw, observer) {
  const obs = makeObserver(observer);
  switch (raw.type) {
    case 'moon_phase':
      return moonPhaseDetails(raw, observer, obs);
    case 'lunar_eclipse':
      return lunarEclipseDetails(raw, observer, obs);
    case 'solar_eclipse':
      return solarEclipseDetails(raw, observer, obs);
    case 'meteor_shower':
      return meteorDetails(raw, observer, obs);
    case 'planet_highlight':
      return planetDetails(raw, observer, obs);
    default:
      return null;
  }
}

/**
 * @param {{ id: string, computeId?: string|null, type: string, peakAt?: Date|string|null, startAt: Date|string, exploreTarget?: string|null }} raw
 * @param {{ lat: number, lon: number, tzOffsetMinutes: number, labelVi?: string }} observer
 */
function computeObservingDetails(raw, observer) {
  if (!raw || !observer || !Number.isFinite(observer.lat) || !Number.isFinite(observer.lon)) return null;
  const peak = new Date(raw.peakAt || raw.startAt);
  if (Number.isNaN(peak.getTime())) return null;
  const key = [raw.computeId || raw.id, raw.type, peak.getTime(), observer.lat, observer.lon, observer.tzOffsetMinutes, observer.labelVi].join('|');
  if (cache.has(key)) return cache.get(key);
  let result = null;
  try {
    result = computeObservingDetailsUncached(raw, observer);
  } catch (err) {
    result = null;
  }
  if (result) {
    result.observer = { lat: observer.lat, lon: observer.lon, labelVi: placeLabel(observer) };
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, result);
  return result;
}

/* ───────────── Bầu trời tối nay ───────────── */

/**
 * Tóm tắt bầu trời đêm nay: Mặt Trăng (pha, mọc/lặn) và các hành tinh sáng thấy được,
 * kèm thời điểm & hướng nhìn. Không dùng DB.
 */
function computeTonightSky(now, observer) {
  const tz = observer.tzOffsetMinutes;
  const obs = makeObserver(observer);
  const p = localParts(now, tz);
  let dayStart = localDayStartUtc(now, tz);
  if (p.hour < 6) dayStart = new Date(dayStart.getTime() - 86400000);
  const night = { start: localTimeOn(dayStart, 17), end: localTimeOn(dayStart, 31) };

  const sunset = searchRiseSetSafe(Body.Sun, obs, -1, localTimeOn(dayStart, 12), 1);
  const sunrise = searchRiseSetSafe(Body.Sun, obs, +1, localTimeOn(dayStart, 18), 1);
  const reference = now > night.start && now < night.end ? now : localTimeOn(dayStart, 20);

  const moon = moonSnapshot(reference, obs);
  const moonRs = riseSetNear(Body.Moon, obs, night);

  const samples = sampleTimes(night.start, night.end, 15).filter((at) => sunAltitude(at, obs) < -6);
  const planets = [];
  for (const [key, pl] of Object.entries(PLANETS)) {
    let best = null;
    let firstUp = null;
    let lastUp = null;
    for (const at of samples) {
      const h = bodyHorizon(pl.body, at, obs);
      if (h.altDeg >= 10) {
        if (!firstUp) firstUp = at;
        lastUp = at;
        // Ưu tiên buổi tối (trước 23h) để người xem không phải thức khuya.
        const lp = localParts(at, tz);
        const eveningBonus = lp.hour >= 18 && lp.hour < 23 ? 15 : 0;
        if (!best || h.altDeg + eveningBonus > best.score) best = { at, h, score: h.altDeg + eveningBonus };
      }
    }
    if (!best) continue;
    planets.push({
      id: key,
      nameVi: pl.nameVi,
      target: pl.target,
      bestAt: iso(best.at),
      bestTimeVi: fmtTime(best.at, tz),
      altDeg: round(best.h.altDeg),
      azDeg: round(best.h.azDeg),
      compassVi: compassVi(best.h.azDeg),
      mag: planetMagnitude(pl.body, best.at),
      visibleFromVi: firstUp && lastUp ? `${fmtTime(firstUp, tz)}–${fmtTime(lastUp, tz)}` : null,
    });
  }
  planets.sort((a, b) => (a.mag ?? 9) - (b.mag ?? 9));

  const moonHor = bodyHorizon(Body.Moon, reference, obs);
  return {
    dateVi: fmtDateYear(localTimeOn(dayStart, 12), tz),
    sunsetAt: iso(sunset),
    sunriseAt: iso(sunrise),
    sunsetVi: sunset ? fmtTime(sunset, tz) : null,
    sunriseVi: sunrise ? fmtTime(sunrise, tz) : null,
    moon: {
      ...moon,
      at: iso(reference),
      riseAt: iso(moonRs.riseAt),
      setAt: iso(moonRs.setAt),
      riseVi: moonRs.riseAt ? fmtTime(moonRs.riseAt, tz) : null,
      setVi: moonRs.setAt ? fmtTime(moonRs.setAt, tz) : null,
      compassVi: compassVi(moonHor.azDeg),
    },
    planets,
    darkSkyVi:
      moon.illuminationPct <= 25
        ? 'Trăng mờ — đêm nay hợp để ngắm sao ở nơi xa đèn.'
        : moon.illuminationPct >= 75
          ? 'Trăng sáng — dễ ngắm Mặt Trăng và hành tinh, khó thấy sao mờ.'
          : 'Ánh trăng vừa phải — chọn lúc trăng lặn để ngắm sao mờ.',
    observer: { lat: observer.lat, lon: observer.lon, labelVi: placeLabel(observer) },
  };
}

module.exports = {
  computeObservingDetails,
  computeTonightSky,
};
