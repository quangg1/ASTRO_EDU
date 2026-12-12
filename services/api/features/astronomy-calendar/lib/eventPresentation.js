/** Serialize event + deep link Explore (Sky) + thông tin quan sát theo vị trí. */

const { computeObservingDetails } = require('./observingDetails');

function buildExploreHref({ exploreView, exploreTarget, lat, lon, peakAt, lessonHref }) {
  if (lessonHref && !exploreTarget) {
    return lessonHref;
  }
  const params = new URLSearchParams();
  if (exploreView === 'sky') {
    params.set('view', 'sky');
    if (exploreTarget) params.set('target', exploreTarget);
  } else if (exploreTarget) {
    params.set('entity', exploreTarget);
  }
  if (Number.isFinite(lat)) params.set('lat', String(lat));
  if (Number.isFinite(lon)) params.set('lon', String(lon));
  if (peakAt instanceof Date && !Number.isNaN(peakAt.getTime())) {
    params.set('time', peakAt.toISOString());
  }
  const q = params.toString();
  return q ? `/explore?${q}` : '/explore?view=sky';
}

/** Link La bàn bầu trời đúng mục tiêu + đúng giờ xem tốt nhất + đúng vị trí người xem. */
function buildSkyHref(sky, observer) {
  if (!sky || sky.view !== 'sky') return null;
  const time = sky.time ? new Date(sky.time) : null;
  return buildExploreHref({
    exploreView: 'sky',
    exploreTarget: sky.target || null,
    lat: observer?.lat,
    lon: observer?.lon,
    peakAt: time,
    lessonHref: null,
  });
}

function toIso(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/** Sự kiện sinh tự động: giờ đỉnh được tính lại (ví dụ mưa sao băng theo λ☉) thay cho bản đã lưu. */
function isComputedSource(source) {
  const s = String(source || '');
  return s.startsWith('computed:') || s.startsWith('catalog:');
}

/**
 * Tên cũ đã lưu trong DB trước khi sửa thuật ngữ (cho tới khi admin nhập lại gợi ý):
 * 'bán nguyệt' = nửa vầng trăng, không phải nguyệt thực penumbral; trăng 1/4 là thượng/hạ huyền.
 */
const LEGACY_TITLE_FIXES = {
  'Nguyệt thực bán nguyệt': 'Nguyệt thực nửa tối',
  'Nhật thực hình nhẫn': 'Nhật thực hình khuyên',
  'Trăng khuyết đầu': 'Trăng thượng huyền',
  'Trăng khuyết cuối': 'Trăng hạ huyền',
};

function serializeCalendarEvent(raw, { now, observer }) {
  const startAt = raw.startAt instanceof Date ? raw.startAt : new Date(raw.startAt);
  const endAt = raw.endAt instanceof Date ? raw.endAt : new Date(raw.endAt);
  let peakAt = raw.peakAt
    ? raw.peakAt instanceof Date
      ? raw.peakAt
      : new Date(raw.peakAt)
    : null;

  const observing = observer ? computeObservingDetails(raw, observer) : null;
  if (observing?.peakAt && isComputedSource(raw.source)) {
    peakAt = new Date(observing.peakAt);
  }

  const isLive = now >= startAt && now <= endAt;
  const lessonHref =
    typeof raw.lessonHref === 'string' && raw.lessonHref.trim() ? raw.lessonHref.trim() : null;
  const skyHref = buildSkyHref(observing?.sky, observer);
  const exploreHref =
    skyHref ||
    buildExploreHref({
      exploreView: raw.exploreView,
      exploreTarget: raw.exploreTarget,
      lat: observer?.lat,
      lon: observer?.lon,
      peakAt: peakAt || startAt,
      lessonHref,
    });
  const ctaLabelVi = skyHref
    ? 'Xem trên bầu trời'
    : lessonHref && !raw.exploreTarget
      ? 'Đọc bài pha trăng'
      : 'Mở La bàn Sky';

  return {
    id: raw.id,
    type: raw.type,
    source: raw.source,
    titleVi: (isComputedSource(raw.source) && LEGACY_TITLE_FIXES[raw.titleVi]) || raw.titleVi,
    summaryVi: raw.summaryVi || '',
    startAt: toIso(startAt),
    endAt: toIso(endAt),
    peakAt: peakAt ? toIso(peakAt) : null,
    isLive,
    exploreView: raw.exploreView || null,
    exploreTarget: raw.exploreTarget || null,
    exploreHref,
    skyHref,
    lessonHref,
    ctaLabelVi,
    priority: raw.priority ?? 0,
    observing,
  };
}

module.exports = {
  buildExploreHref,
  buildSkyHref,
  serializeCalendarEvent,
};
