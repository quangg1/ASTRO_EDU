'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  Compass,
  Flame,
  Gem,
  Globe2,
  LogIn,
  Medal,
  Orbit,
  Route,
  Sparkles,
  Telescope,
} from 'lucide-react'
import { ButtonLink } from '@/design-system'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/features/auth/public'
import {
  computeProgressPercent,
  loadLastLearningPathLessonId,
  loadLessonCompletion,
  syncLearningPathCompletion,
  useLearningPath,
  type LessonCompletionMap,
} from '@/features/learning-path/public'
import { getLessonById, getLessonNeighbors, type LearningModule } from '@/data/learningPathCurriculum'
import {
  fetchLearnerTiersWithProgress,
  loadGemWallet,
  syncGemWallet,
  type LearnerTierProgress,
} from '@/features/rewards/public'
import { DashboardForYouPanel, DashboardOnboardingWelcome } from '@/features/onboarding/public'
import { MoonPhaseDisc, useTonightAstronomyCalendar } from '@/features/astronomy-calendar/public'
import { passportRank, useExplorePassport } from '@/features/explore/public'

/* ------------------------------------------------------------------ helpers */

const DEPTHS = ['beginner', 'explorer', 'researcher'] as const

function moduleStats(mod: LearningModule, done: LessonCompletionMap) {
  let total = 0
  let completed = 0
  for (const node of mod.nodes) {
    for (const d of DEPTHS) {
      for (const le of node.depths[d] ?? []) {
        total += 1
        if (done[le.id]) completed += 1
      }
    }
  }
  return { total, completed, pct: total ? Math.round((completed / total) * 100) : 0 }
}

function lessonHref(moduleId: string, nodeId: string, lessonId: string) {
  return `/tutorial/${encodeURIComponent(moduleId)}/${encodeURIComponent(nodeId)}/${encodeURIComponent(lessonId)}`
}

function greeting(now: Date) {
  const h = now.getHours()
  if (h < 5) return 'Chúc một đêm ngắm sao vui'
  if (h < 11) return 'Chào buổi sáng'
  if (h < 13) return 'Chào buổi trưa'
  if (h < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

const panel =
  'relative overflow-hidden rounded-ds-panel border border-white/[0.07] bg-[linear-gradient(170deg,rgba(17,24,48,0.88),rgba(8,12,26,0.88))]'

function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ds-accent', className)}>
      {children}
    </p>
  )
}

/** Vòng tiến độ nhỏ (SVG) — % ở giữa. */
function ProgressRing({ pct, size = 88 }: { pct: number; size?: number }) {
  const r = size / 2 - 6
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`Hoàn thành ${pct}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#dash-ring)"
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, Math.max(0, pct)) / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
        <defs>
          <linearGradient id="dash-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" />
            <stop offset="100%" stopColor="var(--color-brand-amber)" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-lg font-semibold text-ds-text">
        {pct}%
      </span>
    </div>
  )
}

function Bar({ pct, tone = 'accent' }: { pct: number; tone?: 'accent' | 'amber' | 'gem' }) {
  const color =
    tone === 'amber'
      ? 'from-amber-300 to-[var(--color-brand-amber)]'
      : tone === 'gem'
        ? 'from-fuchsia-300 to-[var(--color-gem)]'
        : 'from-cyan-300 to-[var(--color-accent)]'
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-700', color)}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ page */

export default function DashboardOverviewPage() {
  const { user, checked, loading } = useAuthStore()
  const userId = user?.id ?? null
  const { modules } = useLearningPath()
  const [done, setDone] = useState<LessonCompletionMap>({})
  const [lastLessonId, setLastLessonId] = useState<string | null>(null)
  const [streak, setStreak] = useState<{ days: number; activeToday: boolean } | null>(null)
  const [gemBalance, setGemBalance] = useState(0)
  const [tierProgress, setTierProgress] = useState<LearnerTierProgress | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const refreshGems = () => setGemBalance(loadGemWallet(userId).balance)
    refreshGems()
    void syncGemWallet(userId).then((w) => {
      setGemBalance(w.balance)
      setStreak(w.streak ?? null)
    })
    window.addEventListener('gem-wallet-changed', refreshGems)
    return () => window.removeEventListener('gem-wallet-changed', refreshGems)
  }, [userId])

  useEffect(() => {
    if (!userId) {
      setTierProgress(null)
      return
    }
    let cancelled = false
    void fetchLearnerTiersWithProgress().then((res) => {
      if (!cancelled && res) setTierProgress(res.progress)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    setDone(loadLessonCompletion(userId))
    setLastLessonId(loadLastLearningPathLessonId(userId))
    void syncLearningPathCompletion(userId).then((synced) => {
      setDone(synced)
      setLastLessonId(loadLastLearningPathLessonId(userId))
    })
  }, [userId])

  const doneCount = useMemo(() => Object.values(done).filter(Boolean).length, [done])
  const overallPct = useMemo(() => computeProgressPercent(done, modules), [done, modules])
  const perModule = useMemo(
    () => modules.map((m) => ({ mod: m, ...moduleStats(m, done) })).sort((a, b) => a.mod.order - b.mod.order),
    [modules, done],
  )

  const current = useMemo(() => (lastLessonId ? getLessonById(lastLessonId, modules) ?? null : null), [lastLessonId, modules])
  const currentModuleStats = current ? moduleStats(current.module, done) : null
  /** Bài đã đánh dấu xong → gợi ý bài kế tiếp thay vì mở lại bài cũ. */
  const resume = useMemo(() => {
    if (!current) return null
    if (!done[current.lesson.id]) return current
    const next = getLessonNeighbors(current.lesson.id, modules)?.next
    if (!next) return current
    return getLessonById(next.lesson.id, modules) ?? current
  }, [current, done, modules])

  if (!checked && loading) {
    return <div className={cn(panel, 'p-6 text-sm text-ds-muted')}>Đang đồng bộ thông tin học tập…</div>
  }

  const name = user?.displayName?.trim() || (user?.email ? user.email.split('@')[0] : '')
  const dateLabel = now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="space-y-6 pb-10">
      {/* ---------------------------------------------------------------- header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm capitalize text-ds-subtle">{dateLabel}</p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight text-ds-text sm:text-4xl">
            {greeting(now)}
            {name ? (
              <>
                , <span className="text-gradient-aurora">{name}</span>
              </>
            ) : null}
          </h1>
        </div>
        {!user ? (
          <div className="flex gap-2">
            <ButtonLink href="/login?redirect=/dashboard" variant="glass" size="sm">
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </ButtonLink>
            <ButtonLink href="/register" variant="solar" size="sm">
              Tạo tài khoản
            </ButtonLink>
          </div>
        ) : null}
      </header>

      <Suspense fallback={null}>
        <DashboardOnboardingWelcome explainOnly />
      </Suspense>

      {/* ---------------------------------------------------------------- hero row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ContinueCard
          signedIn={Boolean(user)}
          resume={resume}
          moduleStats={currentModuleStats}
          doneCount={doneCount}
        />
        <TonightCard />
      </section>

      {/* ---------------------------------------------------------------- stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={BookOpenCheck}
          label="Bài đã học"
          value={String(doneCount)}
          hint={doneCount ? `${overallPct}% toàn lộ trình` : 'Chưa có bài nào'}
          href="/tutorial"
        />
        <StatTile
          icon={Gem}
          tone="gem"
          label="Gem"
          value={String(gemBalance)}
          hint="Kiếm thêm khi học, ngắm sao, khám phá"
          href="/gem"
        />
        <TierTile tier={tierProgress} signedIn={Boolean(user)} />
        <StatTile
          icon={Flame}
          tone="amber"
          label="Chuỗi ngày học"
          value={user ? `${streak?.days ?? 0} ngày` : '—'}
          hint={
            !user
              ? 'Đăng nhập để giữ chuỗi'
              : streak?.activeToday
                ? 'Hôm nay đã học — giữ vững nhé!'
                : streak?.days
                  ? 'Học một bài hôm nay để giữ chuỗi'
                  : 'Học một bài để bắt đầu chuỗi'
          }
          href="/tutorial"
        />
      </section>

      {/* ---------------------------------------------------------------- path + quick */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={cn(panel, 'p-5 sm:p-6 lg:col-span-2')}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <Eyebrow>Lộ trình của bạn</Eyebrow>
              <h2 className="mt-1 font-heading text-lg font-semibold text-ds-text">Tiến độ theo module</h2>
            </div>
            <Link href="/tutorial" className="inline-flex items-center gap-1 text-sm font-medium text-ds-accent hover:text-ds-text">
              Mở lộ trình <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {perModule.length ? (
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {perModule.map(({ mod, completed, total, pct }) => (
                <li key={mod.id}>
                  <Link
                    href={`/tutorial/${encodeURIComponent(mod.id)}`}
                    className="group flex h-full flex-col gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-ds-accent/30 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-xl" aria-hidden>
                        {mod.emoji || '🪐'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ds-text group-hover:text-white">{mod.titleVi}</p>
                        <p className="mt-0.5 text-xs text-ds-subtle">
                          {completed}/{total} bài{pct === 100 ? ' · Hoàn thành' : ''}
                        </p>
                      </div>
                      <span className={cn('font-mono text-xs', pct ? 'text-ds-accent' : 'text-ds-subtle')}>{pct}%</span>
                    </div>
                    <Bar pct={pct} tone={pct === 100 ? 'amber' : 'accent'} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-ds-muted">Đang tải lộ trình…</p>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className={cn(panel, 'p-5')}>
            <Eyebrow>Đi nhanh</Eyebrow>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { href: '/explore', icon: Globe2, label: 'Khám phá 3D' },
                { href: '/explore?view=sky', icon: Telescope, label: 'Bầu trời đêm' },
                { href: '/explore?view=solar&entity=overview', icon: Orbit, label: 'Toàn cảnh' },
                { href: '/calendar', icon: CalendarDays, label: 'Lịch thiên văn' },
                { href: '/community', icon: Compass, label: 'Cộng đồng' },
                { href: '/tutorial', icon: Route, label: 'Lộ trình' },
              ].map(({ href, icon: Icon, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-sm text-ds-muted transition hover:border-ds-accent/30 hover:text-ds-text"
                >
                  <Icon className="h-4 w-4 shrink-0 text-ds-accent" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
          </div>
          <PassportCard userId={userId} />
          {user && doneCount > 0 ? <DashboardForYouPanel secondaryOnly /> : null}
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ cards */

function ContinueCard({
  signedIn,
  resume,
  moduleStats: stats,
  doneCount,
}: {
  signedIn: boolean
  resume: ReturnType<typeof getLessonById> | null
  moduleStats: { pct: number; completed: number; total: number } | null
  doneCount: number
}) {
  if (resume && stats) {
    return (
      <div className={cn(panel, 'p-6 sm:p-7 lg:col-span-2')}>
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <ProgressRing pct={stats.pct} />
          <div className="min-w-0 flex-1">
            <Eyebrow>Tiếp tục học</Eyebrow>
            <p className="mt-1 text-sm text-ds-subtle">
              {resume.module.emoji} {resume.module.titleVi} · {stats.completed}/{stats.total} bài
            </p>
            <h2 className="mt-2 font-heading text-2xl font-semibold leading-snug text-ds-text">{resume.lesson.titleVi}</h2>
            <p className="mt-1 text-sm text-ds-muted">{resume.node.titleVi}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink href={lessonHref(resume.module.id, resume.node.id, resume.lesson.id)} variant="solar">
                Học tiếp <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href={`/tutorial/${encodeURIComponent(resume.module.id)}`} variant="glass">
                Xem module
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(panel, 'p-6 sm:p-7 lg:col-span-2')}>
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
      <div className="relative">
        <Eyebrow className="text-ds-brand-amber">{signedIn ? 'Bắt đầu hành trình' : 'Chào mừng đến CosmoLearn'}</Eyebrow>
        <h2 className="mt-2 max-w-xl font-heading text-2xl font-semibold leading-snug text-ds-text">
          {signedIn
            ? doneCount
              ? 'Chọn bài tiếp theo trong lộ trình'
              : 'Bài đầu tiên chỉ mất 5 phút: vì sao thiên văn học khác chiêm tinh?'
            : 'Đăng nhập để lưu tiến độ, nhận Gem và được gợi ý bài học riêng cho bạn'}
        </h2>
        <p className="mt-2 max-w-xl text-sm text-ds-muted">
          {signedIn
            ? 'Mỗi bài nối thẳng sang mô phỏng 3D — học xong là bay tới tận nơi để xem.'
            : 'Bạn vẫn có thể khám phá Hệ Mặt Trời 3D và bầu trời đêm nay mà không cần tài khoản.'}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {signedIn ? (
            <ButtonLink href="/tutorial" variant="solar">
              <Sparkles className="h-4 w-4" />
              Vào lộ trình học
            </ButtonLink>
          ) : (
            <ButtonLink href="/login?redirect=/dashboard" variant="solar">
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </ButtonLink>
          )}
          <ButtonLink href="/explore" variant="glass">
            <Globe2 className="h-4 w-4" />
            Mở Khám phá 3D
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}

function TonightCard() {
  const { data, loading } = useTonightAstronomyCalendar()
  const sky = data?.sky ?? null
  const events = [...(data?.live ?? []), ...(data?.upcoming ?? [])]
  const next = events[0] ?? null
  const planets = sky?.planets ?? []

  return (
    <div className={cn(panel, 'flex flex-col p-5 sm:p-6')}>
      <div className="flex items-center justify-between gap-2">
        <Eyebrow>Bầu trời tối nay</Eyebrow>
        <Link href="/calendar" className="text-xs font-medium text-ds-accent hover:text-ds-text">
          Lịch thiên văn →
        </Link>
      </div>

      {loading && !sky ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-white/[0.04]" />
      ) : sky ? (
        <div className="mt-4 flex items-center gap-4">
          <MoonPhaseDisc phaseDeg={sky.moon.phaseDeg} brightLimbAngleDeg={sky.moon.brightLimbAngleDeg} size={64} />
          <div className="min-w-0">
            <p className="font-medium text-ds-text">{sky.moon.phaseNameVi}</p>
            <p className="text-sm text-ds-muted">
              Sáng {Math.round(sky.moon.illuminationPct)}%
              {sky.moon.riseVi ? ` · mọc ${sky.moon.riseVi}` : ''}
            </p>
            {planets.length ? (
              <p className="mt-1 text-xs text-ds-subtle">
                Thấy được: {planets.slice(0, 4).map((p) => p.nameVi).join(', ')}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ds-muted">Chưa tải được dữ liệu bầu trời.</p>
      )}

      {next ? (
        <Link
          href={`/calendar?event=${encodeURIComponent(next.id)}`}
          className="mt-4 block rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 transition hover:border-ds-accent/30"
        >
          <p className="text-[11px] uppercase tracking-wider text-ds-brand-amber">Sự kiện gần nhất</p>
          <p className="mt-0.5 font-medium text-ds-text">{next.titleVi}</p>
          {next.summaryVi ? <p className="mt-0.5 line-clamp-2 text-xs text-ds-muted">{next.summaryVi}</p> : null}
        </Link>
      ) : null}

      <ButtonLink href="/explore?view=sky" variant="glass" size="sm" className="mt-auto w-full justify-center pt-2">
        <Telescope className="h-4 w-4" />
        Mở bầu trời đêm nay
      </ButtonLink>
    </div>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  href,
  tone = 'accent',
}: {
  icon: React.ElementType
  label: string
  value: string
  hint: string
  href: string
  tone?: 'accent' | 'amber' | 'gem'
}) {
  const iconColor = tone === 'amber' ? 'text-ds-brand-amber' : tone === 'gem' ? 'text-[var(--color-gem)]' : 'text-ds-accent'
  return (
    <Link href={href} className={cn(panel, 'group block p-4 transition hover:border-white/15 sm:p-5')}>
      <div className="flex items-center gap-2 text-xs text-ds-subtle">
        <Icon className={cn('h-4 w-4', iconColor)} />
        {label}
      </div>
      <p className="mt-2 font-heading text-3xl font-semibold tabular-nums text-ds-text">{value}</p>
      <p className="mt-1 line-clamp-1 text-xs text-ds-muted">{hint}</p>
    </Link>
  )
}

function TierTile({ tier, signedIn }: { tier: LearnerTierProgress | null; signedIn: boolean }) {
  const current = tier?.current ?? null
  const next = tier?.next ?? null
  return (
    <Link href="/gem/tiers" className={cn(panel, 'group block p-4 transition hover:border-white/15 sm:p-5')}>
      <div className="flex items-center gap-2 text-xs text-ds-subtle">
        <Medal className="h-4 w-4 text-ds-brand-amber" />
        Hạng người học
      </div>
      {signedIn && current ? (
        <>
          <p className="mt-2 truncate font-heading text-xl font-semibold text-ds-text">{current.nameVi}</p>
          <div className="mt-2">
            <Bar pct={tier?.progressPct ?? 0} tone="amber" />
          </div>
          <p className="mt-1.5 line-clamp-1 text-xs text-ds-muted">
            {next ? `${tier?.gemsToNext ?? 0} Gem nữa lên ${next.nameVi}` : 'Đã đạt hạng cao nhất'}
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 font-heading text-xl font-semibold text-ds-text">—</p>
          <p className="mt-1 line-clamp-1 text-xs text-ds-muted">
            {signedIn ? 'Đang tải…' : 'Đăng nhập để tính hạng'}
          </p>
        </>
      )}
    </Link>
  )
}

function PassportCard({ userId }: { userId: string | null }) {
  const { summary } = useExplorePassport(userId ?? undefined)
  // Sổ đọc từ localStorage → chỉ hiện số sau khi mount, tránh lệch hydration (server luôn 0).
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const counts = mounted ? summary.counts : { total: 0, discovery: 0, sky: 0, story: 0 }
  const { rank, next, progressPct } = passportRank(counts.total)
  const rows = [
    { label: 'Hệ Mặt Trời', value: counts.discovery },
    { label: 'Bầu trời', value: counts.sky },
    { label: 'Story tour', value: counts.story },
  ]
  return (
    <Link href="/explore?view=solar&passport=1" className={cn(panel, 'group block p-5 transition hover:border-white/15')}>
      <div className="flex items-center justify-between">
        <Eyebrow>Sổ thám hiểm</Eyebrow>
        <ArrowRight className="h-4 w-4 text-ds-subtle transition group-hover:translate-x-0.5 group-hover:text-ds-text" />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <p className="font-heading text-lg font-semibold text-ds-text">{rank.name}</p>
        <p className="text-xs tabular-nums text-ds-subtle">
          {next ? `${counts.total}/${next.min} dấu` : `${counts.total} dấu`}
        </p>
      </div>
      <div className="mt-2">
        <Bar pct={progressPct} tone="amber" />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {rows.map((r) => (
          <div key={r.label} className="rounded-lg bg-white/[0.03] py-1.5">
            <dt className="text-[10px] text-ds-subtle">{r.label}</dt>
            <dd className="font-heading text-base font-semibold tabular-nums text-ds-text">{r.value}</dd>
          </div>
        ))}
      </dl>
    </Link>
  )
}
