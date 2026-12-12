'use client'

import { useMemo, useState } from 'react'
import { clsx } from 'clsx'
import { Award, BookOpen, Compass, Globe2, History, Lock, Navigation, Sparkles, Stars, X } from 'lucide-react'
import {
  type ExplorePassportSummary,
  type PassportStamp,
  buildExploreHref,
  getConstellationNameVi,
  resolvePassportEntityLabel,
  resolvePassportStampVisual,
  WESTERN_CONSTELLATION_BRIDGE_MAP,
} from '@/features/explore/public'
import {
  NASA_SHOWCASE_ITEMS,
  NASA_SHOWCASE_STORIES,
  getStoryEntityFacts,
  resolveStoryUnlockEntityId,
  useShowcaseCatalogGen,
} from '@/features/content3d/showcase/public'

type TabId = 'solar' | 'sky' | 'story' | 'history'

type Props = {
  open: boolean
  summary: ExplorePassportSummary
  loggedIn: boolean
  userDisplayName?: string | null
  userId?: string | null
  onClose: () => void
  onNavigate?: (href: string) => void
}

const GROUP_LABEL: Record<string, string> = {
  planets_moons: 'Hành tinh & mặt trăng',
  dwarf_asteroids: 'Hành tinh lùn & tiểu hành tinh',
  comets: 'Sao chổi',
  spacecraft: 'Tàu vũ trụ',
}
const GROUP_ORDER = ['planets_moons', 'dwarf_asteroids', 'comets', 'spacecraft']

const PLANET_IDS = [
  'planet-mercury',
  'planet-venus',
  'planet-earth',
  'planet-mars',
  'planet-jupiter',
  'planet-saturn',
  'planet-uranus',
  'planet-neptune',
]
const NAME_VI: Record<string, string> = {
  'planet-mercury': 'Sao Thủy',
  'planet-venus': 'Sao Kim',
  'planet-earth': 'Trái Đất',
  'planet-mars': 'Sao Hỏa',
  'planet-jupiter': 'Sao Mộc',
  'planet-saturn': 'Sao Thổ',
  'planet-uranus': 'Sao Thiên Vương',
  'planet-neptune': 'Sao Hải Vương',
  'planet-sun': 'Mặt Trời',
  'moon-luna': 'Mặt Trăng',
}
const ZODIAC_SLUGS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpius',
  'sagittarius',
  'capricornus',
  'aquarius',
  'pisces',
]

/** Hạng theo tổng số dấu đã có. */
const RANKS = [
  { min: 0, name: 'Tân binh' },
  { min: 5, name: 'Nhà thám hiểm' },
  { min: 15, name: 'Hoa tiêu vũ trụ' },
  { min: 35, name: 'Nhà du hành' },
  { min: 70, name: 'Huyền thoại thiên hà' },
]

function entityNameVi(id: string): string {
  return NAME_VI[id] || getStoryEntityFacts(id)?.nameVi || resolvePassportEntityLabel(id)
}

function constellationName(id: string): string {
  const vi = getConstellationNameVi(id)
  if (vi) return vi
  const slug = id.replace(/^constellation-western-/, '')
  return slug
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ')
}

function entityImage(id: string): { image?: string; gradient: string; accent: string } {
  const v = resolvePassportStampVisual({ kind: 'discovery', id: `discovery:${id}`, label: id } as PassportStamp)
  return { image: v.imageUrl, gradient: v.gradient, accent: v.accent }
}

function Progress({ value, max, tone = 'sky' }: { value: number; max: number; tone?: 'sky' | 'amber' | 'violet' | 'emerald' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  const color = { sky: 'bg-sky-300', amber: 'bg-amber-300', violet: 'bg-violet-300', emerald: 'bg-emerald-300' }[tone]
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className={clsx('h-full rounded-full transition-[width] duration-700', color)} style={{ width: `${pct}%` }} />
    </div>
  )
}

/**
 * Sổ thám hiểm dạng bộ sưu tập: thấy cả những gì đã và CHƯA khám phá (mờ, bấm để bay tới),
 * hạng thám hiểm, huy hiệu có tiến độ và gợi ý nên đi đâu tiếp.
 */
export function ExplorePassportOverlay({ open, summary, loggedIn, userDisplayName, onClose, onNavigate }: Props) {
  const [tab, setTab] = useState<TabId>('solar')
  const catalogGen = useShowcaseCatalogGen()

  const model = useMemo(() => {
    const ids = (kind: string, prefix: string) =>
      new Set(summary.stamps.filter((s) => s.kind === kind).map((s) => s.id.slice(prefix.length)))
    const discovered = ids('discovery', 'discovery:')
    const sky = ids('sky', 'sky:')
    const stories = ids('story', 'story:')
    const history = summary.stamps.filter((s) => s.kind === 'dh_beat' || s.kind === 'dh_site')

    const groups = GROUP_ORDER.map((g) => {
      const items = NASA_SHOWCASE_ITEMS.filter((i) => i.group === g)
      return { id: g, label: GROUP_LABEL[g] ?? g, items, found: items.filter((i) => discovered.has(i.id)).length }
    }).filter((g) => g.items.length)
    const solarTotal = groups.reduce((s, g) => s + g.items.length, 0)
    const solarFound = groups.reduce((s, g) => s + g.found, 0)

    const constellationIds = WESTERN_CONSTELLATION_BRIDGE_MAP.map((r) => r.entityId)
    const zodiacIds = ZODIAC_SLUGS.map((s) => `constellation-western-${s}`)
    const otherConstellations = constellationIds.filter((id) => !zodiacIds.includes(id))
    const constellationsFound = constellationIds.filter((id) => sky.has(id)).length

    const moonsFound = [...discovered].filter((id) => id.startsWith('moon-')).length
    const craftFound = NASA_SHOWCASE_ITEMS.filter((i) => i.group === 'spacecraft' && discovered.has(i.id)).length
    const planetsFound = PLANET_IDS.filter((id) => discovered.has(id)).length
    const zodiacFound = zodiacIds.filter((id) => sky.has(id)).length
    const storyTotal = NASA_SHOWCASE_STORIES.length

    const badges = [
      { id: 'first', icon: Compass, name: 'Bước chân đầu tiên', hint: 'Khám phá 1 thiên thể', value: Math.min(1, solarFound), max: 1 },
      { id: 'planets', icon: Globe2, name: 'Gia đình Mặt Trời', hint: 'Đủ 8 hành tinh', value: planetsFound, max: 8 },
      { id: 'moons', icon: Sparkles, name: 'Săn mặt trăng', hint: '5 mặt trăng', value: Math.min(5, moonsFound), max: 5 },
      { id: 'craft', icon: Navigation, name: 'Kỹ sư sứ mệnh', hint: '3 tàu vũ trụ', value: Math.min(3, craftFound), max: 3 },
      { id: 'story', icon: BookOpen, name: 'Người nghe chuyện', hint: 'Xong 1 story tour', value: Math.min(1, stories.size), max: 1 },
      { id: 'stories', icon: BookOpen, name: 'Biên niên sử', hint: 'Xong mọi story tour', value: stories.size, max: Math.max(1, storyTotal) },
      { id: 'stars', icon: Stars, name: 'Người ngắm sao', hint: '5 chòm sao', value: Math.min(5, constellationsFound), max: 5 },
      { id: 'zodiac', icon: Stars, name: 'Vòng hoàng đạo', hint: 'Đủ 12 chòm hoàng đạo', value: zodiacFound, max: 12 },
      { id: 'history', icon: History, name: 'Nhà cổ sinh', hint: '5 mốc lịch sử Trái Đất', value: Math.min(5, history.length), max: 5 },
    ]

    // Gợi ý: hành tinh chưa tới → story chưa xem → chòm hoàng đạo chưa gặp.
    const suggestions: { id: string; label: string; detail: string; href: string }[] = []
    const nextPlanet = PLANET_IDS.find((id) => !discovered.has(id))
    if (nextPlanet) {
      suggestions.push({
        id: nextPlanet,
        label: entityNameVi(nextPlanet),
        detail: 'Hành tinh chưa ghé thăm',
        href: buildExploreHref({ view: 'solar', entityId: nextPlanet }),
      })
    }
    const nextStory = NASA_SHOWCASE_STORIES.find((s) => !stories.has(s.id))
    if (nextStory) {
      suggestions.push({
        id: nextStory.id,
        label: nextStory.title,
        detail: 'Story tour chưa xem',
        href: buildExploreHref({ view: 'solar', entityId: resolveStoryUnlockEntityId(nextStory) }),
      })
    }
    const nextZodiac = zodiacIds.find((id) => !sky.has(id))
    if (nextZodiac) {
      suggestions.push({
        id: nextZodiac,
        label: constellationName(nextZodiac),
        detail: 'Chòm hoàng đạo chưa tìm',
        href: buildExploreHref({ view: 'sky', targetId: nextZodiac }),
      })
    }

    const total = summary.counts.total
    const rankIndex = RANKS.reduce((acc, r, i) => (total >= r.min ? i : acc), 0)
    const rank = RANKS[rankIndex]
    const nextRank = RANKS[rankIndex + 1] ?? null

    return {
      discovered,
      sky,
      stories,
      history,
      groups,
      solarTotal,
      solarFound,
      zodiacIds,
      otherConstellations,
      constellationsFound,
      constellationTotal: constellationIds.length,
      storyTotal,
      badges,
      suggestions,
      total,
      rank,
      nextRank,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogGen: danh mục nạp sau từ API
  }, [summary, catalogGen])

  if (!open) return null

  const go = (href: string) => onNavigate?.(href)
  const name = userDisplayName?.trim() || 'Thám hiểm viên'
  const tabs: { id: TabId; label: string; found: number; total: number }[] = [
    { id: 'solar', label: 'Hệ Mặt Trời', found: model.solarFound, total: model.solarTotal },
    { id: 'sky', label: 'Bầu trời', found: model.constellationsFound, total: model.constellationTotal },
    { id: 'story', label: 'Story tour', found: model.stories.size, total: model.storyTotal },
    { id: 'history', label: 'Lịch sử Trái Đất', found: model.history.length, total: 0 },
  ]

  return (
    <div className="pointer-events-auto fixed inset-0 z-[35] flex items-end justify-center bg-[#03050a]/75 p-2 backdrop-blur-md sm:items-center sm:p-6 sm:pt-20">
      <div
        role="dialog"
        aria-labelledby="explore-passport-title"
        className="flex max-h-[min(88vh,860px)] w-full max-w-6xl flex-col overflow-hidden rounded-[1.4rem] border border-white/[0.1] bg-[linear-gradient(165deg,rgba(12,15,28,0.98),rgba(6,8,16,0.99))] shadow-[0_32px_100px_rgba(0,0,0,0.75)]"
      >
        {/* Đầu sổ: người dùng, hạng, tiến độ */}
        <header className="shrink-0 border-b border-white/[0.07] px-5 py-4 sm:px-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400/30 to-violet-500/30 ring-1 ring-white/10">
              <Compass className="h-6 w-6 text-sky-200" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-300/90">Sổ thám hiểm</p>
              <h2 id="explore-passport-title" className="truncate font-heading text-xl font-semibold text-white sm:text-2xl">
                {name}
              </h2>
              <div className="mt-2 flex max-w-md items-center gap-3">
                <span className="shrink-0 rounded-full bg-amber-300/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-300/30">
                  {model.rank.name}
                </span>
                <div className="min-w-0 flex-1">
                  <Progress
                    value={model.total - model.rank.min}
                    max={(model.nextRank?.min ?? model.total) - model.rank.min || 1}
                    tone="amber"
                  />
                </div>
                <span className="shrink-0 text-[11px] tabular-nums text-white/50">
                  {model.nextRank ? `${model.total}/${model.nextRank.min} dấu` : `${model.total} dấu`}
                </span>
              </div>
              {!loggedIn ? (
                <p className="mt-1.5 text-[11px] text-amber-200/70">Đăng nhập để lưu sổ lên tài khoản và mở trên máy khác.</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
              aria-label="Đóng sổ thám hiểm"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_19rem]">
          {/* Bộ sưu tập */}
          <div className="min-h-0 overflow-y-auto px-4 py-4 sm:px-6">
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={clsx(
                    'rounded-xl border px-3 py-2.5 text-left transition',
                    tab === t.id ? 'border-sky-300/40 bg-sky-400/10' : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15',
                  )}
                >
                  <span className={clsx('block text-xs font-semibold', tab === t.id ? 'text-white' : 'text-white/70')}>{t.label}</span>
                  <span className="mt-1 block text-[11px] tabular-nums text-white/45">
                    {t.total ? `${t.found}/${t.total}` : `${t.found} mốc`}
                  </span>
                  {t.total ? (
                    <span className="mt-1.5 block">
                      <Progress value={t.found} max={t.total} />
                    </span>
                  ) : null}
                </button>
              ))}
            </div>

            {tab === 'solar'
              ? model.groups.map((g) => (
                  <section key={g.id} className="mb-5">
                    <div className="mb-2 flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold text-white">{g.label}</h3>
                      <span className="text-[11px] tabular-nums text-white/45">
                        {g.found}/{g.items.length}
                      </span>
                    </div>
                    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                      {g.items.map((item) => {
                        const found = model.discovered.has(item.id)
                        const vis = entityImage(item.id)
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => go(buildExploreHref({ view: 'solar', entityId: item.id }))}
                              title={found ? 'Đã khám phá — bấm để bay tới' : 'Chưa khám phá — bấm để bay tới'}
                              className={clsx(
                                'group flex w-full flex-col items-center gap-1.5 rounded-xl border p-2 transition',
                                found ? 'border-white/10 bg-white/[0.04] hover:border-sky-300/40' : 'border-white/[0.05] bg-white/[0.01] hover:border-white/20',
                              )}
                            >
                              <span
                                className={clsx(
                                  'relative h-12 w-12 rounded-full ring-1 ring-white/10 transition sm:h-14 sm:w-14',
                                  !found && 'opacity-35 grayscale',
                                )}
                                style={{
                                  background: vis.image ? `center / cover no-repeat url(${vis.image})` : vis.gradient,
                                  boxShadow: found ? `0 0 18px ${vis.accent}44` : undefined,
                                }}
                              >
                                {!found ? (
                                  <span className="absolute inset-0 flex items-center justify-center text-base font-semibold text-white/80">?</span>
                                ) : null}
                              </span>
                              <span className={clsx('w-full truncate text-center text-[11px]', found ? 'text-white/85' : 'text-white/35')}>
                                {entityNameVi(item.id)}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                ))
              : null}

            {tab === 'sky' ? (
              <>
                <section className="mb-5">
                  <div className="mb-2 flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-white">12 chòm hoàng đạo</h3>
                    <span className="text-[11px] tabular-nums text-white/45">
                      {model.zodiacIds.filter((id) => model.sky.has(id)).length}/12
                    </span>
                  </div>
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {model.zodiacIds.map((id) => {
                      const found = model.sky.has(id)
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            onClick={() => go(buildExploreHref({ view: 'sky', targetId: id }))}
                            className={clsx(
                              'flex w-full flex-col items-center gap-1 rounded-xl border px-2 py-3 transition',
                              found ? 'border-sky-300/30 bg-sky-400/10 hover:border-sky-300/60' : 'border-white/[0.05] bg-white/[0.01] hover:border-white/20',
                            )}
                          >
                            <Stars className={clsx('h-5 w-5', found ? 'text-sky-200' : 'text-white/20')} />
                            <span className={clsx('w-full truncate text-center text-[11px]', found ? 'text-white/85' : 'text-white/35')}>
                              {constellationName(id)}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
                <section>
                  <h3 className="mb-2 text-sm font-semibold text-white">Các chòm sao khác</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {model.otherConstellations.map((id) => {
                      const found = model.sky.has(id)
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            onClick={() => go(buildExploreHref({ view: 'sky', targetId: id }))}
                            className={clsx(
                              'rounded-full border px-2.5 py-1 text-[11px] transition',
                              found ? 'border-sky-300/30 bg-sky-400/10 text-sky-100' : 'border-white/[0.06] text-white/35 hover:text-white/70',
                            )}
                          >
                            {constellationName(id)}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              </>
            ) : null}

            {tab === 'story' ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {NASA_SHOWCASE_STORIES.map((story) => {
                  const done = model.stories.has(story.id)
                  const entityId = resolveStoryUnlockEntityId(story)
                  const vis = entityImage(entityId)
                  return (
                    <li key={story.id}>
                      <button
                        type="button"
                        onClick={() => go(buildExploreHref({ view: 'solar', entityId }))}
                        className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3 text-left transition hover:border-violet-300/40"
                      >
                        <span
                          className={clsx('h-16 w-16 shrink-0 rounded-full ring-1 ring-white/10', !done && 'opacity-50 grayscale')}
                          style={{ background: vis.image ? `center / cover no-repeat url(${vis.image})` : vis.gradient }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-white">{story.title}</span>
                          <span className="mt-0.5 block line-clamp-2 text-[11.5px] text-white/50">{story.subtitle}</span>
                          <span className={clsx('mt-1.5 inline-block text-[11px] font-medium', done ? 'text-emerald-300' : 'text-white/40')}>
                            {done ? '✓ Đã hoàn thành' : `${story.waypoints?.length ?? 0} chặng · chưa xem`}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}

            {tab === 'history' ? (
              model.history.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {model.history.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        disabled={!s.exploreHref}
                        onClick={() => s.exploreHref && go(s.exploreHref)}
                        className="flex w-full items-center gap-3 rounded-xl border border-amber-300/15 bg-amber-400/[0.04] px-3 py-2.5 text-left transition hover:border-amber-300/40"
                      >
                        <History className="h-4 w-4 shrink-0 text-amber-200" />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-medium text-white">{s.label}</span>
                          <span className="block truncate text-[10.5px] text-white/40">{s.subtitle}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-white/45">
                  Mở Lịch sử Trái Đất trong Hệ Mặt Trời và xem từng giai đoạn để ghi dấu tại đây.
                </p>
              )
            ) : null}
          </div>

          {/* Huy hiệu + gợi ý */}
          <aside className="min-h-0 overflow-y-auto border-t border-white/[0.07] bg-black/20 px-4 py-4 lg:border-l lg:border-t-0">
            {model.suggestions.length ? (
              <section className="mb-5">
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">Đi đâu tiếp?</h3>
                <ul className="space-y-2">
                  {model.suggestions.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => go(s.href)}
                        className="flex w-full items-center gap-3 rounded-xl border border-sky-300/15 bg-sky-400/[0.06] px-3 py-2.5 text-left transition hover:border-sky-300/40"
                      >
                        <Navigation className="h-4 w-4 shrink-0 text-sky-300" />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-white">{s.label}</span>
                          <span className="block text-[10.5px] text-white/45">{s.detail}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section>
              <h3 className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
                Huy hiệu
                <span className="tabular-nums normal-case tracking-normal text-white/40">
                  {model.badges.filter((b) => b.value >= b.max).length}/{model.badges.length}
                </span>
              </h3>
              <ul className="grid grid-cols-3 gap-2">
                {model.badges.map((b) => {
                  const earned = b.value >= b.max
                  return (
                    <li
                      key={b.id}
                      title={`${b.name} — ${b.hint} (${Math.min(b.value, b.max)}/${b.max})`}
                      className={clsx(
                        'flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2.5 text-center',
                        earned ? 'border-amber-300/30 bg-amber-300/[0.07]' : 'border-white/[0.06] bg-white/[0.02]',
                      )}
                    >
                      <span
                        className={clsx(
                          'flex h-9 w-9 items-center justify-center rounded-full',
                          earned ? 'bg-amber-300/20 text-amber-200 ring-1 ring-amber-300/40' : 'bg-white/[0.04] text-white/25',
                        )}
                      >
                        {earned ? <b.icon className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                      </span>
                      <span className={clsx('text-[10px] font-medium leading-tight', earned ? 'text-white' : 'text-white/45')}>{b.name}</span>
                      {!earned ? (
                        <span className="text-[9.5px] tabular-nums text-white/35">
                          {Math.min(b.value, b.max)}/{b.max}
                        </span>
                      ) : (
                        <Award className="h-3 w-3 text-amber-300" />
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
