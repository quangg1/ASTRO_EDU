/**
 * Công cụ thiên văn dùng chung cho lịch: vị trí thiên thể theo người quan sát,
 * giờ địa phương, bóng Trái Đất, Mặt Trăng... Tất cả tính bằng astronomy-engine,
 * không gọi mạng, không đọc DB.
 */

const {
  Body,
  Observer,
  MakeTime,
  Equator,
  Horizon,
  Illumination,
  MoonPhase,
  SearchRiseSet,
  SiderealTime,
  AngleFromSun,
  GeoVector,
  HelioVector,
  GeoMoon,
  RotateVector,
  Rotation_EQJ_EQD,
  Rotation_EQJ_ECL,
  VectorFromSphere,
  EquatorFromVector,
  Spherical,
  Search,
  KM_PER_AU,
} = require('astronomy-engine');

const DEG = Math.PI / 180;
const SUN_RADIUS_KM = 695700;
/** Bán kính Trái Đất phóng to ~1.0156 để tính bóng (theo astronomy-engine / Danjon). */
const EARTH_ECLIPSE_RADIUS_KM = 6459;
const MOON_RADIUS_KM = 1737.4;

const COMPASS_VI = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];

function round(n, digits = 1) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function toDate(value) {
  if (value instanceof Date) return value;
  if (value && value.date instanceof Date) return value.date;
  return new Date(value);
}

function makeObserver(observer) {
  return new Observer(observer.lat, observer.lon, 0);
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

/** Hướng la bàn 8 hướng tiếng Việt từ azimuth (0 = Bắc, 90 = Đông). */
function compassVi(azDeg) {
  const idx = Math.round((((azDeg % 360) + 360) % 360) / 45) % 8;
  return COMPASS_VI[idx];
}

/** Các phần giờ địa phương (theo offset phút) của một thời điểm UTC. */
function localParts(date, tzOffsetMinutes) {
  const shifted = new Date(toDate(date).getTime() + tzOffsetMinutes * 60000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  };
}

const pad2 = (n) => String(n).padStart(2, '0');

function fmtTime(date, tz) {
  const p = localParts(date, tz);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

function fmtDate(date, tz) {
  const p = localParts(date, tz);
  return `${pad2(p.day)}/${pad2(p.month)}`;
}

function fmtDateYear(date, tz) {
  const p = localParts(date, tz);
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year}`;
}

/** Nửa đêm giờ địa phương (UTC) của ngày chứa `date`. */
function localDayStartUtc(date, tz) {
  const shifted = new Date(toDate(date).getTime() + tz * 60000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - tz * 60000);
}

function localTimeOn(dayStartUtc, hour, minute = 0) {
  return new Date(dayStartUtc.getTime() + (hour * 60 + minute) * 60000);
}

/**
 * Đêm "gần nhất" với một thời điểm: đỉnh trước 12h trưa thuộc đêm hôm trước
 * (rạng sáng), đỉnh sau 12h thuộc đêm bắt đầu tối hôm đó.
 * Trả về khung 17:00 → 07:00 hôm sau (giờ địa phương).
 */
function nightAround(date, tz) {
  const p = localParts(date, tz);
  let dayStart = localDayStartUtc(date, tz);
  if (p.hour < 12) dayStart = new Date(dayStart.getTime() - 86400000);
  return {
    eveningDayStart: dayStart,
    start: localTimeOn(dayStart, 17, 0),
    end: localTimeOn(dayStart, 31, 0),
  };
}

function bodyHorizon(body, date, obs) {
  const t = MakeTime(toDate(date));
  const eq = Equator(body, t, obs, true, true);
  const hor = Horizon(t, obs, eq.ra, eq.dec, 'normal');
  return { altDeg: hor.altitude, azDeg: hor.azimuth, raHours: eq.ra, decDeg: eq.dec, distAu: eq.dist };
}

/** Toạ độ J2000 (độ) → alt/az cho người quan sát (có tuế sai về ngày quan sát). */
function starHorizon(raDeg, decDeg, date, obs) {
  const t = MakeTime(toDate(date));
  const vec = VectorFromSphere(new Spherical(decDeg, raDeg, 1), t);
  const eqd = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(t), vec));
  const hor = Horizon(t, obs, eqd.ra, eqd.dec, 'normal');
  return { altDeg: hor.altitude, azDeg: hor.azimuth };
}

function sunAltitude(date, obs) {
  return bodyHorizon(Body.Sun, date, obs).altDeg;
}

function moonIllumination(date) {
  const info = Illumination(Body.Moon, MakeTime(toDate(date)));
  return info.phase_fraction;
}

/** Góc pha Mặt Trăng (0 = trăng non, 90 = thượng huyền, 180 = tròn, 270 = hạ huyền). */
function moonPhaseAngle(date) {
  return MoonPhase(MakeTime(toDate(date)));
}

function moonPhaseNameVi(phaseDeg) {
  const p = ((phaseDeg % 360) + 360) % 360;
  if (p < 10 || p >= 350) return 'Trăng non';
  if (p < 80) return 'Trăng lưỡi liềm đầu tháng';
  if (p < 100) return 'Trăng thượng huyền';
  if (p < 170) return 'Trăng khuyết đầu tháng (gần tròn)';
  if (p < 190) return 'Trăng tròn';
  if (p < 260) return 'Trăng khuyết cuối tháng';
  if (p < 280) return 'Trăng hạ huyền';
  return 'Trăng lưỡi liềm cuối tháng';
}

/**
 * Góc của điểm giữa rìa sáng Mặt Trăng đo từ hướng thiên đỉnh (độ, ngược chiều kim đồng hồ
 * khi nhìn lên trời) — Meeus, Astronomical Algorithms ch.48 (χ − q).
 */
function moonBrightLimbZenithAngle(date, obs) {
  const t = MakeTime(toDate(date));
  const sun = Equator(Body.Sun, t, obs, true, true);
  const moon = Equator(Body.Moon, t, obs, true, true);
  const a0 = sun.ra * 15 * DEG;
  const d0 = sun.dec * DEG;
  const a = moon.ra * 15 * DEG;
  const d = moon.dec * DEG;
  const chi = Math.atan2(
    Math.cos(d0) * Math.sin(a0 - a),
    Math.sin(d0) * Math.cos(d) - Math.cos(d0) * Math.sin(d) * Math.cos(a0 - a),
  );
  const lst = (SiderealTime(t) + obs.longitude / 15) * 15 * DEG;
  const H = lst - a;
  const phi = obs.latitude * DEG;
  const q = Math.atan2(Math.sin(H), Math.tan(phi) * Math.cos(d) - Math.sin(d) * Math.cos(H));
  return ((((chi - q) / DEG) % 360) + 360) % 360;
}

function moonSnapshot(date, obs) {
  const hor = bodyHorizon(Body.Moon, date, obs);
  const phaseDeg = moonPhaseAngle(date);
  return {
    illuminationPct: Math.round(moonIllumination(date) * 100),
    phaseDeg: round(phaseDeg, 1),
    phaseNameVi: moonPhaseNameVi(phaseDeg),
    waxing: phaseDeg < 180,
    altDeg: round(hor.altDeg),
    azDeg: Math.round(hor.azDeg),
    brightLimbAngleDeg: round(moonBrightLimbZenithAngle(date, obs)),
  };
}

function searchRiseSetSafe(body, obs, direction, start, days) {
  try {
    const t = SearchRiseSet(body, obs, direction, MakeTime(toDate(start)), days);
    return t ? t.date : null;
  } catch {
    return null;
  }
}

/** Lấy mẫu đều trong [start, end] với bước `stepMin` phút. */
function sampleTimes(start, end, stepMin) {
  const out = [];
  for (let ms = start.getTime(); ms <= end.getTime(); ms += stepMin * 60000) out.push(new Date(ms));
  return out;
}

/** Kinh độ hoàng đạo J2000 của Mặt Trời (độ) — đơn vị λ☉ trong danh mục IMO. */
function sunLongitudeJ2000(date) {
  const t = MakeTime(toDate(date));
  const v = RotateVector(Rotation_EQJ_ECL(), GeoVector(Body.Sun, t, true));
  return ((Math.atan2(v.y, v.x) / DEG) % 360 + 360) % 360;
}

/** Thời điểm Mặt Trời đạt λ☉ (J2000) trong khoảng [start, start + days]. */
function searchSunLongitudeJ2000(lambdaDeg, start, days) {
  const t1 = MakeTime(toDate(start));
  const t2 = t1.AddDays(days);
  const f = (t) => {
    const diff = sunLongitudeJ2000(t.date) - lambdaDeg;
    return ((diff + 540) % 360) - 180;
  };
  const hit = Search(f, t1, t2, { dt_tolerance_seconds: 1 });
  return hit ? hit.date : null;
}

function elongationFromSun(body, date) {
  return AngleFromSun(body, MakeTime(toDate(date)));
}

function planetMagnitude(body, date) {
  try {
    return round(Illumination(body, MakeTime(toDate(date))).mag, 1);
  } catch {
    return null;
  }
}

/**
 * Bóng Trái Đất tại khoảng cách Mặt Trăng: vị trí tâm Mặt Trăng so với trục bóng
 * (km, mặt phẳng vuông góc trục — Bắc thiên cầu lên trên, Đông sang trái như khi nhìn lên trời),
 * bán kính vùng tối (umbra) và vùng nửa tối (penumbra).
 */
function earthShadowAtMoon(date) {
  const t = MakeTime(toDate(date));
  const e = HelioVector(Body.Earth, t);
  const m = GeoMoon(t);
  const ee = e.x * e.x + e.y * e.y + e.z * e.z;
  const u = (e.x * m.x + e.y * m.y + e.z * m.z) / ee;
  const dx = m.x - u * e.x;
  const dy = m.y - u * e.y;
  const dz = m.z - u * e.z;
  const rKm = KM_PER_AU * Math.hypot(dx, dy, dz);
  const umbraKm = SUN_RADIUS_KM - (1 + u) * (SUN_RADIUS_KM - EARTH_ECLIPSE_RADIUS_KM);
  const penumbraKm = -SUN_RADIUS_KM + (1 + u) * (SUN_RADIUS_KM + EARTH_ECLIPSE_RADIUS_KM);

  const len = Math.sqrt(ee);
  const ax = e.x / len;
  const ay = e.y / len;
  const az = e.z / len;
  // east = z × axis ; north = axis × east
  let exx = -ay;
  let exy = ax;
  const en = Math.hypot(exx, exy) || 1;
  exx /= en;
  exy /= en;
  const nx = ay * 0 - az * exy;
  const ny = az * exx - ax * 0;
  const nz = ax * exy - ay * exx;
  const eastKm = KM_PER_AU * (dx * exx + dy * exy);
  const northKm = KM_PER_AU * (dx * nx + dy * ny + dz * nz);
  return {
    rKm,
    umbraKm,
    penumbraKm,
    eastKm,
    northKm,
    umbralMagnitude: (umbraKm + MOON_RADIUS_KM - rKm) / (2 * MOON_RADIUS_KM),
    penumbralMagnitude: (penumbraKm + MOON_RADIUS_KM - rKm) / (2 * MOON_RADIUS_KM),
  };
}

/** Mặt Trời & Mặt Trăng nhìn từ một điểm (độ; Bắc lên trên, Đông sang trái). */
function solarDiscView(date, lat, lon) {
  const obs = new Observer(lat, lon, 0);
  const t = MakeTime(toDate(date));
  const s = Equator(Body.Sun, t, obs, true, true);
  const m = Equator(Body.Moon, t, obs, true, true);
  const sunRadiusDeg = Math.asin(SUN_RADIUS_KM / (s.dist * KM_PER_AU)) / DEG;
  const moonRadiusDeg = Math.asin(MOON_RADIUS_KM / (m.dist * KM_PER_AU)) / DEG;
  let dRaH = m.ra - s.ra;
  if (dRaH > 12) dRaH -= 24;
  if (dRaH < -12) dRaH += 24;
  const eastDeg = dRaH * 15 * Math.cos(s.dec * DEG);
  const northDeg = m.dec - s.dec;
  const sunHor = Horizon(t, obs, s.ra, s.dec, 'normal');
  return {
    sunRadiusDeg: round(sunRadiusDeg, 4),
    moonRadiusDeg: round(moonRadiusDeg, 4),
    moonOffsetEastDeg: round(eastDeg, 4),
    moonOffsetNorthDeg: round(northDeg, 4),
    sunAltDeg: round(sunHor.altitude),
    sunAzDeg: Math.round(sunHor.azimuth),
  };
}

/**
 * Tỉ lệ diện tích đĩa thứ nhất (bán kính a) bị đĩa thứ hai (bán kính b) che khi hai tâm cách nhau c.
 * Cùng công thức với Obscuration() nội bộ của astronomy-engine.
 */
function discOverlapFraction(a, b, c) {
  if (c >= a + b) return 0;
  if (c <= Math.abs(a - b)) return a <= b ? 1 : (b * b) / (a * a);
  const x = (a * a - b * b + c * c) / (2 * c);
  const y = Math.sqrt(Math.max(0, a * a - x * x));
  const lens1 = a * a * Math.acos(Math.max(-1, Math.min(1, x / a))) - x * y;
  const lens2 = b * b * Math.acos(Math.max(-1, Math.min(1, (c - x) / b))) - (c - x) * y;
  return (lens1 + lens2) / (Math.PI * a * a);
}

/** Phần trăm diện tích Mặt Trời bị che nhìn từ (lat, lon) tại thời điểm `date`. */
function solarObscurationAt(date, lat, lon) {
  const v = solarDiscView(date, lat, lon);
  const sep = Math.hypot(v.moonOffsetEastDeg, v.moonOffsetNorthDeg);
  return discOverlapFraction(v.sunRadiusDeg, v.moonRadiusDeg, sep);
}

module.exports = {
  Body,
  discOverlapFraction,
  solarObscurationAt,
  DEG,
  MOON_RADIUS_KM,
  round,
  toDate,
  addMinutes,
  makeObserver,
  compassVi,
  localParts,
  fmtTime,
  fmtDate,
  fmtDateYear,
  localDayStartUtc,
  localTimeOn,
  nightAround,
  bodyHorizon,
  starHorizon,
  sunAltitude,
  moonIllumination,
  moonPhaseAngle,
  moonPhaseNameVi,
  moonBrightLimbZenithAngle,
  moonSnapshot,
  searchRiseSetSafe,
  sampleTimes,
  sunLongitudeJ2000,
  searchSunLongitudeJ2000,
  elongationFromSun,
  planetMagnitude,
  earthShadowAtMoon,
  solarDiscView,
};
