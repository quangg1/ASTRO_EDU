#!/usr/bin/env node
/**
 * In các sự kiện lịch thiên văn được tính toán (astronomy-engine + danh mục IMO) — KHÔNG ghi DB.
 * Dùng để đối chiếu độ chính xác với NASA / IMO / timeanddate trước khi admin "Import gợi ý".
 *
 *   node scripts/print-astronomy-calendar.js                       # 2026-12-01 → 2027-12-31, Hà Nội
 *   node scripts/print-astronomy-calendar.js --from 2027-01-01 --to 2027-06-30 --preset hcm
 *   node scripts/print-astronomy-calendar.js --all-phases --details  # kèm mọi pha trăng + thông tin quan sát
 *   node scripts/print-astronomy-calendar.js --json > events.json
 */

const { generateCalendarEvents } = require('../features/astronomy-calendar/lib/generateCalendarEvents');
const { computeObservingDetails } = require('../features/astronomy-calendar/lib/observingDetails');
const { resolveObserverFromQuery } = require('../features/astronomy-calendar/lib/vnObserverPresets');
const { fmtTime, fmtDateYear } = require('../features/astronomy-calendar/lib/astroObserving');

function arg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}
const flag = (name) => process.argv.includes(`--${name}`);

const start = new Date(`${arg('from', '2026-12-01')}T00:00:00Z`);
const end = new Date(`${arg('to', '2027-12-31')}T23:59:59Z`);
const observer = resolveObserverFromQuery({ preset: arg('preset', 'hanoi') });

const events = generateCalendarEvents({ start, end, observer, includeTonightPlanets: false });

if (flag('json')) {
  const rows = events.map((e) => ({ ...e, observing: computeObservingDetails(e, observer) }));
  process.stdout.write(`${JSON.stringify(rows, null, 2)}\n`);
  process.exit(0);
}

const tz = observer.tzOffsetMinutes;
console.log(`Lịch thiên văn ${start.toISOString().slice(0, 10)} → ${end.toISOString().slice(0, 10)} · ${observer.labelVi} (UTC+${tz / 60})`);
console.log('Không ghi cơ sở dữ liệu.\n');

for (const e of events) {
  const isQuarter = e.type === 'moon_phase' && /^moon-q[13]-/.test(e.id);
  if (isQuarter && !flag('all-phases')) continue;
  const peak = e.peakAt || e.startAt;
  const obs = computeObservingDetails(e, observer);
  const vis = obs?.visibility ? `[${obs.visibility.status}] ${obs.visibility.labelVi}` : '';
  console.log(`${fmtDateYear(peak, tz)} ${fmtTime(peak, tz)}  ${e.type.padEnd(16)} ${e.titleVi}  ${vis}`);
  if (flag('details') && obs) {
    if (obs.best) console.log(`    Xem tốt nhất: ${obs.best.labelVi}`);
    if (obs.direction) console.log(`    ${obs.direction.labelVi}`);
    if (obs.moon) console.log(`    Mặt Trăng: ${obs.moon.illuminationPct}%${obs.moon.interferenceVi ? ` — ${obs.moon.interferenceVi}` : ''}`);
    for (const f of obs.facts || []) console.log(`    · ${f.labelVi}: ${f.valueVi}`);
    console.log(`    Cách xem: ${obs.howToWatchVi}`);
  }
}
