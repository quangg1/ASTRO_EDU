const { AppError } = require('../../../shared/errors');
const {
  astronomyEventRepository,
  eventEngagementRepository,
} = require('../repositories/astronomyEventRepository');
const { generateCalendarEvents } = require('../lib/generateCalendarEvents');
const { serializeCalendarEvent } = require('../lib/eventPresentation');
const { resolveObserverFromQuery, VN_OBSERVER_PRESETS } = require('../lib/vnObserverPresets');
const { GEM_EARN } = require('../../rewards/constants/gemEarn');
const { getCachedSeasonalMultiplier, scaleEarn } = require('../../rewards/services/gemRuntimeConfigService');
const { getTypeKitMap, resolveEventContent } = require('./typeKitService');
const { dayKeysForEventInMonth, calendarDayKey } = require('../lib/eventDateRange');
const { computeTonightSky } = require('../lib/observingDetails');
const { localParts } = require('../lib/astroObserving');

const URGENT_WINDOW_MS = 7 * 86400000;

function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

function localDayStart(now, tzOffsetMinutes) {
  const shifted = new Date(now.getTime() + tzOffsetMinutes * 60 * 1000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - tzOffsetMinutes * 60 * 1000);
}

function inferEventKind(raw) {
  if (raw.type === 'moon_phase' && raw.exploreView == null && raw.lessonHref) return 'educational';
  if (raw.type === 'moon_phase') return 'educational';
  return 'observable';
}

function rawComputeToDocFields(raw, overrides = {}) {
  const peakAt = raw.peakAt instanceof Date ? raw.peakAt : raw.peakAt ? new Date(raw.peakAt) : null;
  return {
    eventId: overrides.eventId || raw.id,
    computeId: raw.id,
    status: overrides.status || 'draft',
    eventKind: overrides.eventKind || inferEventKind(raw),
    type: raw.type,
    source: raw.source || 'computed:import',
    titleVi: raw.titleVi,
    summaryVi: raw.summaryVi || '',
    startAt: raw.startAt instanceof Date ? raw.startAt : new Date(raw.startAt),
    endAt: raw.endAt instanceof Date ? raw.endAt : new Date(raw.endAt),
    peakAt,
    exploreView: raw.exploreView || null,
    exploreTarget: raw.exploreTarget || null,
    lessonHref: raw.lessonHref || null,
    quizHref: overrides.quizHref || null,
    difficulty: overrides.difficulty || (raw.type === 'meteor_shower' ? 'beginner' : null),
    moonPhaseHint: overrides.moonPhaseHint || null,
    priority: raw.priority ?? 0,
    featured: overrides.featured ?? (raw.type === 'meteor_shower' || raw.priority >= 9),
    urgencyRank: overrides.urgencyRank ?? raw.priority ?? 0,
    ...overrides,
  };
}

function docToRawEvent(doc) {
  return {
    id: doc.eventId,
    computeId: doc.computeId || null,
    type: doc.type,
    source: doc.source,
    titleVi: doc.titleVi,
    summaryVi: doc.summaryVi,
    subtitleVi: doc.subtitleVi,
    subtitleEn: doc.subtitleEn,
    descriptionVi: doc.descriptionVi,
    observationTipsVi: doc.observationTipsVi,
    visibilityLabelVi: doc.visibilityLabelVi,
    typeLabelVi: doc.typeLabelVi,
    startAt: doc.startAt,
    endAt: doc.endAt,
    peakAt: doc.peakAt,
    exploreView: doc.exploreView,
    exploreTarget: doc.exploreTarget,
    lessonHref: doc.lessonHref,
    eventKind: doc.eventKind,
    difficulty: doc.difficulty,
    moonPhaseHint: doc.moonPhaseHint,
    quizHref: doc.quizHref,
    priority: doc.priority,
    featured: doc.featured,
  };
}

/**
 * Nội dung hiển thị: chữ biên tập viết tay luôn được ưu tiên; nếu trống thì dùng thông tin
 * quan sát tính theo vị trí (thay cho câu mặc định chung chung của type kit).
 */
function resolveContentWithObserving(doc, kitMap, observing) {
  const content = resolveEventContent(doc, kitMap);
  if (!observing) return content;
  return {
    ...content,
    visibilityLabelVi: String(doc.visibilityLabelVi || '').trim() || observing.visibility?.labelVi || content.visibilityLabelVi,
    observationTipsVi: String(doc.observationTipsVi || '').trim() || observing.howToWatchVi || content.observationTipsVi,
  };
}

function enrichSerializedEvent(base, doc, engagement, kitMap) {
  return {
    ...base,
    eventKind: doc.eventKind || 'observable',
    difficulty: doc.difficulty || null,
    moonPhaseHint: doc.moonPhaseHint || null,
    quizHref: doc.quizHref || null,
    featured: Boolean(doc.featured),
    content: resolveContentWithObserving(doc, kitMap, base.observing),
    engagement: engagement
      ? {
          reminded: Boolean(engagement.remindedAt),
          checkedIn: Boolean(engagement.checkedInAt),
          gemAwarded: Boolean(engagement.gemAwardedAt),
          gemAmount: engagement.gemAmount || 0,
          observationPhotoUrl: engagement.observationPhotoUrl || null,
          checkedInAt: engagement.checkedInAt ? new Date(engagement.checkedInAt).toISOString() : null,
        }
      : undefined,
  };
}

function serializeDoc(doc, { now, observer, engagement, kitMap }) {
  const base = serializeCalendarEvent(docToRawEvent(doc), { now, observer });
  return enrichSerializedEvent(base, doc, engagement, kitMap);
}

async function loadEngagementMap(userId, docs) {
  if (!userId || !docs.length) return {};
  const rows = await eventEngagementRepository.listForUserEvents(
    userId,
    docs.map((doc) => doc.eventId),
  );
  return Object.fromEntries(rows.map((row) => [row.eventId, row]));
}

async function buildCalendarFromDb({
  query,
  now = new Date(),
  days = 90,
  tonightOnly = false,
  userId = null,
  type = null,
  eventKind = null,
}) {
  const observer = resolveObserverFromQuery(query);
  const start = tonightOnly ? localDayStart(now, observer.tzOffsetMinutes) : now;
  const end = tonightOnly ? addDays(start, 1) : addDays(now, days);

  const docs = await astronomyEventRepository.listPublished({ start, end, type, eventKind });
  const filtered = tonightOnly
    ? docs.filter((d) => d.endAt >= now && d.startAt <= addDays(start, 1))
    : docs.filter((d) => d.endAt >= now);

  const engagementMap = await loadEngagementMap(userId, filtered);
  const kitMap = await getTypeKitMap();

  const events = filtered.map((d) =>
    serializeDoc(d, { now, observer, engagement: engagementMap[d.eventId], kitMap }),
  );
  const live = events.filter((e) => e.isLive);
  const upcoming = events.filter((e) => !e.isLive);

  let sky = null;
  if (tonightOnly) {
    try {
      sky = computeTonightSky(now, observer);
    } catch {
      sky = null;
    }
  }

  return {
    generatedAt: now.toISOString(),
    source: 'database',
    sky,
    observer: {
      lat: observer.lat,
      lon: observer.lon,
      tzOffsetMinutes: observer.tzOffsetMinutes,
      presetId: observer.presetId,
      labelVi: observer.labelVi,
    },
    presets: Object.values(VN_OBSERVER_PRESETS).map((p) => ({
      id: p.id,
      labelVi: p.labelVi,
      lat: p.lat,
      lon: p.lon,
      tzOffsetMinutes: p.tzOffsetMinutes,
    })),
    live,
    upcoming,
    events,
  };
}

async function getMonthCalendar({ year, month, query, userId = null }) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    throw new AppError(400, 'INVALID_MONTH', 'Tháng không hợp lệ');
  }
  const observer = resolveObserverFromQuery(query);
  // Ranh giới tháng theo giờ địa phương của người xem (không phải UTC).
  const tzMs = observer.tzOffsetMinutes * 60000;
  const monthStart = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0) - tzMs);
  const monthEnd = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999) - tzMs);
  const now = new Date();

  const docs = await astronomyEventRepository.listPublished({
    start: monthStart,
    end: monthEnd,
    limit: 200,
  });
  const engagementMap = await loadEngagementMap(userId, docs);
  const kitMap = await getTypeKitMap();

  const events = docs.map((d) =>
    serializeDoc(d, { now, observer, engagement: engagementMap[d.eventId], kitMap }),
  );

  const days = {};
  for (const ev of events) {
    const start = new Date(ev.startAt);
    const end = new Date(ev.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;

    const keys = dayKeysForEventInMonth(start, end, y, m, observer.tzOffsetMinutes);
    for (const key of keys) {
      if (!days[key]) days[key] = [];
      if (!days[key].some((row) => row.id === ev.id)) days[key].push(ev);
    }
  }

  const moonPhases = events
    .filter((e) => e.type === 'moon_phase')
    .map((e) => {
      // Ngày theo giờ địa phương (trước đây cắt chuỗi UTC → lệch 1 ngày với pha sau 17:00 UTC).
      const p = localParts(new Date(e.peakAt || e.startAt), observer.tzOffsetMinutes);
      return {
        date: calendarDayKey(p.year, p.month, p.day),
        titleVi: e.titleVi,
        eventId: e.id,
        phaseDeg: e.observing?.visual?.phaseDeg ?? null,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    year: y,
    month: m,
    observer: {
      lat: observer.lat,
      lon: observer.lon,
      tzOffsetMinutes: observer.tzOffsetMinutes,
      presetId: observer.presetId,
      labelVi: observer.labelVi,
    },
    days,
    moonPhases,
    events,
  };
}

function eventPeakTime(event) {
  return new Date(event.peakAt || event.startAt);
}

function buildUrgencyTagVi(countdownMs) {
  if (countdownMs <= 0) return 'ĐANG DIỄN RA';
  const days = Math.ceil(countdownMs / 86400000);
  if (days <= 1) return 'SẮP TỚI · HÔM NAY';
  if (days <= 7) return `SẮP TỚI · ${days} NGÀY NỮA`;
  return `SẮP TỚI · ${days} NGÀY`;
}

async function defaultGemCheckInAmount() {
  const mult = await getCachedSeasonalMultiplier();
  return scaleEarn(GEM_EARN.astronomy_event_observed, mult);
}

function buildUrgencyPayload(event, now, gemCheckInAmount) {
  const target = eventPeakTime(event);
  const countdownMs = Math.max(0, target.getTime() - now.getTime());
  const days = Math.ceil(countdownMs / 86400000);
  const isObservable = (event.eventKind || 'observable') === 'observable';
  return {
    event,
    countdownMs,
    daysUntil: days,
    isWithinUrgentWindow: event.isLive || countdownMs <= URGENT_WINDOW_MS,
    urgencyTagVi: buildUrgencyTagVi(countdownMs),
    labelVi: event.summaryVi || event.titleVi,
    gemCheckInAmount: isObservable ? gemCheckInAmount : null,
  };
}

async function getFeatured({ query, userId = null }) {
  const now = new Date();
  const calendar = await buildCalendarFromDb({ query, now, days: 120, userId });
  const events = calendar.events;
  const gemCheckInAmount = await defaultGemCheckInAmount();

  const upcoming = events
    .filter((e) => eventPeakTime(e) > now || e.isLive)
    .sort((a, b) => eventPeakTime(a) - eventPeakTime(b));

  const nextEclipse = upcoming.find(
    (e) => e.type === 'lunar_eclipse' || e.type === 'solar_eclipse',
  );

  const primaryCandidate = upcoming.find((e) => {
    const ms = Math.max(0, eventPeakTime(e).getTime() - now.getTime());
    return e.isLive || ms <= URGENT_WINDOW_MS;
  });

  const primaryEvent = primaryCandidate || null;
  const urgency = primaryEvent ? buildUrgencyPayload(primaryEvent, now, gemCheckInAmount) : null;

  const secondaryCandidate = upcoming.find((e) => {
    if (primaryEvent && e.id === primaryEvent.id) return false;
    const ms = Math.max(0, eventPeakTime(e).getTime() - now.getTime());
    return ms > URGENT_WINDOW_MS;
  });

  const secondaryUrgency = secondaryCandidate
    ? buildUrgencyPayload(secondaryCandidate, now, gemCheckInAmount)
    : null;

  return {
    urgency,
    secondaryUrgency,
    nextEclipse: nextEclipse || null,
    featured: events.filter((e) => e.featured).slice(0, 5),
    observer: calendar.observer,
    gemCheckInAmount,
  };
}

async function importSuggestionsFromCompute({ days = 90, actorUserId = null, publish = false } = {}) {
  const observer = resolveObserverFromQuery({ preset: 'hanoi' });
  const now = new Date();
  const end = addDays(now, days);
  const rawEvents = generateCalendarEvents({
    start: now,
    end,
    observer,
    now,
    includeTonightPlanets: false,
  });

  let created = 0;
  let updated = 0;
  for (const raw of rawEvents) {
    const fields = rawComputeToDocFields(raw, {
      status: publish ? 'published' : 'draft',
      publishedBy: publish && actorUserId ? String(actorUserId) : null,
      publishedAt: publish ? now : null,
    });
    const existing = await astronomyEventRepository.findByComputeId(raw.id);
    if (existing) {
      // Chỉ đồng bộ phần tính toán được; nội dung biên tập viết tay giữ nguyên.
      await astronomyEventRepository.applyComputeUpdate(existing._id, {
        titleVi: fields.titleVi,
        summaryVi: fields.summaryVi,
        startAt: fields.startAt,
        endAt: fields.endAt,
        peakAt: fields.peakAt,
        exploreView: fields.exploreView,
        exploreTarget: fields.exploreTarget,
        lessonHref: fields.lessonHref,
        priority: fields.priority,
        eventKind: fields.eventKind,
      });
      updated += 1;
    } else {
      await astronomyEventRepository.create({
        ...fields,
        authoredBy: actorUserId ? String(actorUserId) : null,
      });
      created += 1;
    }
  }
  return { created, updated, total: rawEvents.length };
}

async function ensurePublishedSeed() {
  const { ensureTypeKitsSeed } = require('./typeKitService');
  await ensureTypeKitsSeed();
  const count = await astronomyEventRepository.countPublished();
  if (count > 0) return { seeded: false, count };
  const result = await importSuggestionsFromCompute({ days: 365, publish: true });
  return { seeded: true, ...result };
}

function eventToAdminDto(doc) {
  const d = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(d._id),
    eventId: d.eventId,
    computeId: d.computeId,
    status: d.status,
    eventKind: d.eventKind,
    type: d.type,
    source: d.source,
    titleVi: d.titleVi,
    summaryVi: d.summaryVi,
    subtitleVi: d.subtitleVi || '',
    subtitleEn: d.subtitleEn || '',
    descriptionVi: d.descriptionVi || '',
    observationTipsVi: d.observationTipsVi || '',
    visibilityLabelVi: d.visibilityLabelVi || '',
    typeLabelVi: d.typeLabelVi || '',
    startAt: d.startAt?.toISOString?.() || d.startAt,
    endAt: d.endAt?.toISOString?.() || d.endAt,
    peakAt: d.peakAt?.toISOString?.() || d.peakAt,
    exploreView: d.exploreView,
    exploreTarget: d.exploreTarget,
    lessonHref: d.lessonHref,
    quizHref: d.quizHref,
    difficulty: d.difficulty,
    moonPhaseHint: d.moonPhaseHint,
    priority: d.priority,
    featured: d.featured,
    urgencyRank: d.urgencyRank,
    gemRewardOverride: d.gemRewardOverride,
    authoredBy: d.authoredBy,
    publishedBy: d.publishedBy,
    publishedAt: d.publishedAt?.toISOString?.() || d.publishedAt,
    reviewNote: d.reviewNote,
    createdAt: d.createdAt?.toISOString?.() || d.createdAt,
    updatedAt: d.updatedAt?.toISOString?.() || d.updatedAt,
  };
}

async function listUpcomingPublished({ now = new Date(), limit = 6 } = {}) {
  return astronomyEventRepository.listPublished({ start: now, limit });
}

async function findEventByPublicId(eventId) {
  return astronomyEventRepository.findPublishedByPublicId(eventId);
}

module.exports = {
  addDays,
  localDayStart,
  rawComputeToDocFields,
  serializeDoc,
  buildCalendarFromDb,
  getMonthCalendar,
  getFeatured,
  importSuggestionsFromCompute,
  ensurePublishedSeed,
  eventToAdminDto,
  findEventByPublicId,
  listUpcomingPublished,
  inferEventKind,
};
