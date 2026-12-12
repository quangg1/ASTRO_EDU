/**
 * Đối chiếu số liệu lịch thiên văn với nguồn tham chiếu (12/2026):
 *  - NASA GSFC: nguyệt thực 2027-02-20 23:14 TD, nửa tối, umbral −0.057; nhật thực 2027-08-02 toàn phần,
 *    cực đại gần 25.5°N 33.2°E.
 *  - IMO: Quadrantids 2027 "near 3:30 UT on January 4th".
 *  - timeanddate (Hà Nội): trăng tròn 24/12/2026 08:28, trăng non 08/01/2027 03:24.
 *  - NAOJ: Sao Hỏa xung đối 2027-02-19 ~15:5x UT; Sao Thủy GĐX Đông 2027-02-03 ~06 UT.
 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { generateCalendarEvents } = require('../lib/generateCalendarEvents');
const { computeObservingDetails } = require('../lib/observingDetails');
const { serializeCalendarEvent } = require('../lib/eventPresentation');

const HANOI = { lat: 21.03, lon: 105.85, tzOffsetMinutes: 420, labelVi: 'Hà Nội' };
const HCM = { lat: 10.82, lon: 106.63, tzOffsetMinutes: 420, labelVi: 'TP. Hồ Chí Minh' };

const events = generateCalendarEvents({
  start: new Date('2026-12-01T00:00:00Z'),
  end: new Date('2027-12-31T23:59:59Z'),
  observer: HANOI,
  includeTonightPlanets: false,
});
const byId = (prefix) => events.find((e) => e.id.startsWith(prefix));
const minutesApart = (a, b) => Math.abs(new Date(a) - new Date(b)) / 60000;

describe('astronomy calendar accuracy', () => {
  it('moon phases match timeanddate (Hanoi) within 2 minutes', () => {
    assert.ok(minutesApart(byId('moon-q2-2026-12-24').peakAt, '2026-12-24T01:28:00Z') < 2);
    assert.ok(minutesApart(byId('moon-q0-2027-01-07').peakAt, '2027-01-07T20:24:00Z') < 2);
  });

  it('Quadrantids 2027 peak follows IMO solar longitude (~03:30 UT Jan 4)', () => {
    const q = byId('quadrantids-2027');
    assert.ok(q);
    assert.ok(minutesApart(q.peakAt, '2027-01-04T03:30:00Z') < 30);
    assert.equal(q.exploreTarget, 'constellation-western-bootes');
  });

  it('includes Eta Aquariids and Leonids, uses valid sky targets', () => {
    assert.ok(byId('eta-aquariids-2027'));
    assert.ok(byId('leonids-2027'));
    for (const e of events.filter((x) => x.type === 'meteor_shower')) {
      assert.match(e.exploreTarget, /^constellation-western-[a-z-]+$/);
    }
  });

  it('penumbral lunar eclipse is named "nửa tối" and matches NASA magnitude', () => {
    const le = byId('lunar-eclipse-2027-02-20');
    assert.ok(le);
    assert.equal(le.titleVi, 'Nguyệt thực nửa tối');
    assert.ok(minutesApart(le.peakAt, '2027-02-20T23:13:00Z') < 3);
    const obs = computeObservingDetails(le, HANOI);
    assert.ok(Math.abs(obs.visual.umbralMagnitude - -0.057) < 0.01);
    assert.equal(obs.visibility.status, 'partly');
  });

  it('Aug 2027 penumbral eclipse is not visible from Vietnam (Moon below horizon)', () => {
    const le = byId('lunar-eclipse-2027-08-17');
    assert.equal(computeObservingDetails(le, HANOI).visibility.status, 'not_visible');
  });

  it('solar eclipses: 2027-08-02 total, not visible from Hà Nội, sunset partial from TP.HCM', () => {
    const se = byId('solar-eclipse-2027-08-02');
    assert.ok(se);
    assert.equal(se.titleVi, 'Nhật thực toàn phần');
    const hn = computeObservingDetails(se, HANOI);
    assert.equal(hn.visibility.status, 'not_visible');
    assert.ok(Math.abs(hn.visual.greatest.lat - 25.5) < 0.5);
    const hcm = computeObservingDetails(se, HCM);
    assert.equal(hcm.visibility.status, 'partly');
    assert.ok(hcm.best && hcm.best.startAt);
  });

  it('planet events: Mars opposition 2027-02-19 and Mercury eastern elongation 2027-02-03', () => {
    const mars = byId('planet-opposition-mars-2027-02-19');
    assert.ok(mars);
    assert.ok(minutesApart(mars.peakAt, '2027-02-19T15:51:00Z') < 30);
    const merc = byId('planet-elongation-mercury-2027-02-03');
    assert.ok(merc);
    assert.ok(minutesApart(merc.peakAt, '2027-02-03T06:00:00Z') < 60);
  });

  it('meteor observing details: Geminids 2026 visible from Hà Nội with radiant chart data', () => {
    const g = byId('geminids-2026');
    const obs = computeObservingDetails(g, HANOI);
    assert.equal(obs.visibility.status, 'visible');
    assert.equal(obs.visual.kind, 'meteor_shower');
    assert.ok(obs.visual.radiantAltDeg > 30);
    assert.ok(obs.moon.illuminationPct >= 0 && obs.moon.illuminationPct <= 100);
    assert.ok(obs.howToWatchVi.length > 40);
  });

  it('serialization corrects stale catalog peaks and deep-links sky view at best time', () => {
    const g = byId('geminids-2026');
    const stale = { ...g, peakAt: new Date('2026-12-14T12:00:00Z') };
    const out = serializeCalendarEvent(stale, { now: new Date('2026-12-01T00:00:00Z'), observer: HANOI });
    assert.equal(out.peakAt, g.peakAt.toISOString());
    assert.match(out.exploreHref, /^\/explore\?view=sky&target=constellation-western-gemini&lat=21\.03&lon=105\.85&time=/);
  });
});
