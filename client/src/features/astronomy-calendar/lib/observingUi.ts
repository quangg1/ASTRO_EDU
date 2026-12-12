import type {
  AstronomyCalendarEvent,
  AstronomyEventType,
  AstronomyVisibilityStatus,
} from '../types'

/** Lịch hiển thị theo giờ Việt Nam (UTC+7), không theo múi giờ máy người xem. */
export const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh'

export type CalendarLocationId = 'hanoi' | 'danang' | 'hcm'

export const CALENDAR_LOCATIONS: Array<{ id: CalendarLocationId; labelVi: string; shortVi: string }> = [
  { id: 'hanoi', labelVi: 'Hà Nội', shortVi: 'Hà Nội' },
  { id: 'danang', labelVi: 'Đà Nẵng', shortVi: 'Đà Nẵng' },
  { id: 'hcm', labelVi: 'TP. Hồ Chí Minh', shortVi: 'TP.HCM' },
]

export function parseCalendarLocation(raw: string | null | undefined): CalendarLocationId {
  return raw === 'hcm' || raw === 'danang' ? raw : 'hanoi'
}

function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Các phần ngày giờ theo giờ Việt Nam. */
export function vnParts(iso: string | Date | null | undefined) {
  const d = iso instanceof Date ? iso : toDate(iso ?? null)
  if (!d) return null
  const shifted = new Date(d.getTime() + 7 * 3600000)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  }
}

export function vnDayKey(iso: string | Date | null | undefined): string | null {
  const p = vnParts(iso)
  if (!p) return null
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const WEEKDAY_LONG_VI = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']

export function vnTime(iso: string | null | undefined): string {
  const p = vnParts(iso)
  return p ? `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}` : ''
}

/** "T7, 14/12" */
export function vnShortDate(iso: string | null | undefined): string {
  const p = vnParts(iso)
  return p ? `${WEEKDAY_VI[p.weekday]}, ${p.day}/${p.month}` : ''
}

/** "Thứ bảy, 14/12/2026" */
export function vnLongDate(iso: string | null | undefined): string {
  const p = vnParts(iso)
  return p ? `${WEEKDAY_LONG_VI[p.weekday]}, ${p.day}/${p.month}/${p.year}` : ''
}

export function vnMonthLabel(year: number, month: number): string {
  return `Tháng ${month}/${year}`
}

export function eventPeakIso(event: AstronomyCalendarEvent): string {
  return event.observing?.peakAt || event.peakAt || event.startAt
}

export function eventBestIso(event: AstronomyCalendarEvent): string {
  return event.observing?.best?.at || eventPeakIso(event)
}

/** Sự kiện có diễn ra (thời điểm xem tốt nhất / đỉnh) trong đêm nay không. */
export function isTonightEvent(event: AstronomyCalendarEvent, now = new Date()): boolean {
  const best = toDate(eventBestIso(event))
  if (!best) return false
  const p = vnParts(now)
  if (!p) return false
  // Đêm nay = 12:00 hôm nay → 12:00 mai (giờ VN); trước 6h sáng coi là đêm qua chưa hết.
  const noonUtc = Date.UTC(p.year, p.month - 1, p.day, 12 - 7)
  const start = p.hour < 6 ? noonUtc - 86400000 : noonUtc
  return best.getTime() >= start && best.getTime() < start + 86400000
}

export type VisibilityTone = 'success' | 'warning' | 'danger' | 'neutral'

export function visibilityTone(status: AstronomyVisibilityStatus | undefined): VisibilityTone {
  switch (status) {
    case 'visible':
      return 'success'
    case 'partly':
      return 'warning'
    case 'not_visible':
      return 'danger'
    default:
      return 'neutral'
  }
}

export type TypeFilter = 'all' | 'meteor_shower' | 'eclipse' | 'planet_highlight' | 'moon_phase'

export const TYPE_FILTERS: Array<{ id: TypeFilter; labelVi: string }> = [
  { id: 'all', labelVi: 'Tất cả' },
  { id: 'meteor_shower', labelVi: 'Mưa sao băng' },
  { id: 'eclipse', labelVi: 'Nhật / Nguyệt thực' },
  { id: 'planet_highlight', labelVi: 'Hành tinh' },
  { id: 'moon_phase', labelVi: 'Pha trăng' },
]

export function matchesTypeFilter(event: AstronomyCalendarEvent, filter: TypeFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'eclipse') return event.type === 'lunar_eclipse' || event.type === 'solar_eclipse'
  return event.type === filter
}

/** Màu theo loại (đồng bộ chú giải lưới tháng & thẻ). */
export const TYPE_COLORS: Record<AstronomyEventType, string> = {
  meteor_shower: '#c4b5fd',
  lunar_eclipse: '#fb7185',
  solar_eclipse: '#fbbf24',
  planet_highlight: '#22d3ee',
  moon_phase: '#e2e8f0',
}

export const TYPE_LABELS: Record<AstronomyEventType, string> = {
  meteor_shower: 'Mưa sao băng',
  lunar_eclipse: 'Nguyệt thực',
  solar_eclipse: 'Nhật thực',
  planet_highlight: 'Hành tinh',
  moon_phase: 'Pha trăng',
}

/** Trăng non và thượng/hạ huyền là "sự kiện phụ" — hiện gọn để không lấn át sự kiện chính. */
export function isMinorEvent(event: AstronomyCalendarEvent): boolean {
  if (event.type !== 'moon_phase') return false
  return !/tròn/i.test(event.titleVi)
}
