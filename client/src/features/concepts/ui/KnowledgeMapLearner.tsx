'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, Check, Circle, Search, Sparkles, X } from 'lucide-react'
import { loadLessonCompletion, useLearningPath } from '@/features/learning-path/public'
import { useAuthStore } from '@/features/auth/public'
import { buildDependentsMap, buildSeenConceptIds, searchConcepts } from '@/features/concepts/public'
import type { LearningConcept } from '@/data/learningPathCurriculum'

type ConceptState = 'learned' | 'ready' | 'locked'
type LessonRef = { href: string; title: string; moduleId: string; depth: number }

const LEVELS = ['Cơ bản', 'Cơ chế', 'Chuyên sâu'] as const
const DEPTH_KEYS = ['beginner', 'explorer', 'researcher'] as const
const OTHER_GROUP = '__other'

const STATE_STYLE: Record<ConceptState, string> = {
  learned: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-50',
  ready: 'border-amber-300/60 bg-amber-300/10 text-amber-50',
  locked: 'border-white/10 bg-white/[0.03] text-slate-300',
}

function StateIcon({ state, className = 'h-3 w-3' }: { state: ConceptState; className?: string }) {
  if (state === 'learned') return <Check className={`${className} text-emerald-300`} aria-hidden />
  if (state === 'ready') return <Sparkles className={`${className} text-amber-300`} aria-hidden />
  return <Circle className={`${className} text-slate-500`} aria-hidden />
}

const STATE_LABEL: Record<ConceptState, string> = {
  learned: 'Đã học',
  ready: 'Sẵn sàng học',
  locked: 'Chưa học',
}

/**
 * Bản đồ tri thức cho người học: khái niệm gom theo module của Lộ trình và theo 3 tầng,
 * mỗi khái niệm có trạng thái rõ ràng; chọn một khái niệm → thấy cần biết gì trước, nó mở ra gì, học ở bài nào.
 */
export default function KnowledgeMapLearner() {
  const { modules, concepts, loaded } = useLearningPath()
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const selectedId = searchParams.get('c')?.trim() || null
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | ConceptState>('all')
  const [tick, setTick] = useState(0)
  const detailRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bump = () => setTick((t) => t + 1)
    window.addEventListener('storage', bump)
    window.addEventListener('lp-progress-changed', bump)
    return () => {
      window.removeEventListener('storage', bump)
      window.removeEventListener('lp-progress-changed', bump)
    }
  }, [])

  const byId = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts])
  const dependents = useMemo(() => buildDependentsMap(concepts), [concepts])
  const seen = useMemo(
    () => buildSeenConceptIds(modules, loadLessonCompletion(userId)),
    // tick: tiến độ đổi ở tab khác / sau khi học xong một bài.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modules, userId, tick],
  )

  /** Khái niệm → các bài dạy nó (bài đầu tiên quyết định module + tầng hiển thị). */
  const lessonsByConcept = useMemo(() => {
    const map = new Map<string, LessonRef[]>()
    for (const m of modules) {
      for (const n of m.nodes) {
        DEPTH_KEYS.forEach((key, depth) => {
          for (const lesson of n.depths[key] ?? []) {
            const ids = new Set<string>([
              ...(lesson.conceptIds ?? []).map((x) => String(x || '').trim()),
              ...(lesson.conceptAnchors ?? []).map((a) => String(a.conceptId || '').trim()),
            ])
            for (const id of ids) {
              if (!id) continue
              const ref: LessonRef = {
                href: `/tutorial/${m.id}/${n.id}/${lesson.id}`,
                title: lesson.titleVi || lesson.title || 'Bài học',
                moduleId: m.id,
                depth,
              }
              const arr = map.get(id)
              if (arr) arr.push(ref)
              else map.set(id, [ref])
            }
          }
        })
      }
    }
    return map
  }, [modules])

  const stateOf = useMemo(() => {
    const cache = new Map<string, ConceptState>()
    return (id: string): ConceptState => {
      const hit = cache.get(id)
      if (hit) return hit
      let s: ConceptState
      if (seen.has(id)) s = 'learned'
      else {
        const prereqs = (byId.get(id)?.prerequisites ?? []).filter((p) => byId.has(p))
        s = prereqs.every((p) => seen.has(p)) ? 'ready' : 'locked'
      }
      cache.set(id, s)
      return s
    }
  }, [seen, byId])

  const groups = useMemo(() => {
    const out = new Map<string, LearningConcept[][]>()
    const ensure = (g: string) => {
      if (!out.has(g)) out.set(g, [[], [], []])
      return out.get(g)!
    }
    for (const c of concepts) {
      const first = lessonsByConcept.get(c.id)?.[0]
      const level = first ? first.depth : Math.min(2, Math.max(0, c.difficulty_level ?? 0))
      ensure(first?.moduleId ?? OTHER_GROUP)[level].push(c)
    }
    for (const levels of out.values()) for (const l of levels) l.sort((a, b) => a.title.localeCompare(b.title, 'vi'))
    return out
  }, [concepts, lessonsByConcept])

  const counts = useMemo(() => {
    let learned = 0
    let ready = 0
    for (const c of concepts) {
      const s = stateOf(c.id)
      if (s === 'learned') learned++
      else if (s === 'ready') ready++
    }
    return { learned, ready, total: concepts.length }
  }, [concepts, stateOf])

  const select = (id: string | null) => {
    const sp = new URLSearchParams(searchParams.toString())
    if (id) sp.set('c', id)
    else sp.delete('c')
    const qs = sp.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    if (id && window.matchMedia('(max-width: 1023px)').matches) {
      window.setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    }
  }

  const selected = selectedId ? byId.get(selectedId) ?? null : null
  const results = useMemo(() => searchConcepts(concepts, query, 8), [concepts, query])
  const startHere = useMemo(
    () =>
      concepts
        .filter((c) => stateOf(c.id) === 'ready' && lessonsByConcept.has(c.id))
        .sort((a, b) => (lessonsByConcept.get(a.id)![0].depth - lessonsByConcept.get(b.id)![0].depth) || (dependents.get(b.id)?.size ?? 0) - (dependents.get(a.id)?.size ?? 0))
        .slice(0, 6),
    [concepts, stateOf, lessonsByConcept, dependents],
  )

  if (!loaded) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-ds-muted">Đang tải bản đồ tri thức…</div>
  }

  const moduleOrder = [...modules.map((m) => m.id), OTHER_GROUP].filter((id) => groups.has(id))
  const pct = counts.total ? Math.round((counts.learned / counts.total) * 100) : 0

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-20 sm:px-6">
      <Link href="/tutorial" className="inline-flex items-center gap-1.5 text-xs text-ds-muted transition hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Lộ trình học
      </Link>
      <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Bản đồ tri thức</h1>
          <p className="mt-2 text-sm leading-relaxed text-ds-muted">
            {counts.total} khái niệm thiên văn, xếp theo module và theo ba tầng từ dễ đến khó. Chọn một khái niệm để xem cần biết
            gì trước, nó mở ra điều gì và học ở bài nào.
          </p>
        </div>
        <div className="min-w-[15rem] rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="text-xs text-ds-muted">
            Đã học <strong className="text-white">{counts.learned}</strong>/{counts.total} khái niệm ·{' '}
            <strong className="text-amber-200">{counts.ready}</strong> sẵn sàng học
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm khái niệm: lỗ đen, quang phổ, thị sai…"
            aria-label="Tìm khái niệm"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400/50"
          />
          {query && results.length ? (
            <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950 shadow-xl">
              {results.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      select(c.id)
                      setQuery('')
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/10"
                  >
                    <StateIcon state={stateOf(c.id)} /> {c.title}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {(
          [
            ['all', 'Tất cả'],
            ['ready', 'Sẵn sàng học'],
            ['learned', 'Đã học'],
            ['locked', 'Chưa học'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
              filter === id ? 'border-sky-400/50 bg-sky-400/15 text-sky-50' : 'border-white/10 text-ds-muted hover:bg-white/5'
            }`}
          >
            {id !== 'all' ? <StateIcon state={id} /> : null}
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="order-2 space-y-4 lg:order-1">
          {moduleOrder.map((gid) => {
            const mod = modules.find((m) => m.id === gid)
            const levels = groups.get(gid)!
            const all = levels.flat()
            const learned = all.filter((c) => stateOf(c.id) === 'learned').length
            const visible = levels.map((l) => (filter === 'all' ? l : l.filter((c) => stateOf(c.id) === filter)))
            if (!visible.some((l) => l.length)) return null
            return (
              <section key={gid} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                    <span aria-hidden>{mod?.emoji ?? '✨'}</span>
                    {mod ? mod.titleVi || mod.title : 'Khái niệm bổ trợ'}
                  </h2>
                  <span className="text-xs tabular-nums text-ds-muted">
                    {learned}/{all.length} đã học
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {visible.map((list, level) =>
                    list.length ? (
                      <div key={level} className="grid gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                        <p className="pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ds-subtle">{LEVELS[level]}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {list.map((c) => {
                            const s = stateOf(c.id)
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => select(c.id)}
                                title={STATE_LABEL[s]}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] transition hover:brightness-125 ${STATE_STYLE[s]} ${
                                  selectedId === c.id ? 'ring-2 ring-sky-300' : ''
                                }`}
                              >
                                <StateIcon state={s} />
                                {c.title}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : null,
                  )}
                </div>
              </section>
            )
          })}
        </div>

        <aside ref={detailRef} className="order-1 scroll-mt-20 lg:order-2">
          <div className="rounded-2xl border border-white/10 bg-[#070b16] p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            {selected ? (
              <ConceptDetail
                concept={selected}
                state={stateOf(selected.id)}
                prereqs={(selected.prerequisites ?? []).map((p) => byId.get(p)).filter(Boolean) as LearningConcept[]}
                unlocks={[...(dependents.get(selected.id) ?? [])].map((d) => byId.get(d)).filter(Boolean) as LearningConcept[]}
                lessons={lessonsByConcept.get(selected.id) ?? []}
                stateOf={stateOf}
                onSelect={select}
              />
            ) : (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300/90">Bắt đầu từ đây</p>
                <p className="mt-1 text-sm leading-relaxed text-ds-muted">
                  Những khái niệm bạn có thể học ngay — không cần kiến thức nền, hoặc bạn đã học đủ phần nền.
                </p>
                <ul className="mt-3 space-y-1.5">
                  {startHere.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => select(c.id)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-left text-sm text-amber-50 transition hover:border-amber-300/50"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{c.title}</span>
                          <span className="block truncate text-[11px] text-ds-subtle">{c.short_description}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-ds-muted">
                  <p className="flex items-center gap-2"><StateIcon state="learned" /> Đã học — có trong bài bạn đã hoàn thành</p>
                  <p className="flex items-center gap-2"><StateIcon state="ready" /> Gợi ý học tiếp — bạn đã đủ kiến thức nền</p>
                  <p className="flex items-center gap-2"><StateIcon state="locked" /> Chưa học — mọi bài đều mở, nhưng nên học phần nền trước</p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

function MiniList({
  title,
  hint,
  items,
  stateOf,
  onSelect,
  empty,
}: {
  title: string
  hint: string
  items: LearningConcept[]
  stateOf: (id: string) => ConceptState
  onSelect: (id: string) => void
  empty: string
}) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 6)
  return (
    <section className="mt-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/80">
        {title} {items.length ? `(${items.length})` : ''}
      </p>
      <p className="mt-0.5 text-[11px] text-ds-subtle">{hint}</p>
      {items.length ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shown.map((c) => {
            const s = stateOf(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c.id)}
                title={STATE_LABEL[s]}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition hover:brightness-125 ${STATE_STYLE[s]}`}
              >
                <StateIcon state={s} />
                {c.title}
              </button>
            )
          })}
          {items.length > 6 ? (
            <button type="button" onClick={() => setAll((v) => !v)} className="px-1 text-xs text-sky-300 hover:underline">
              {all ? 'Thu gọn' : `+${items.length - 6} nữa`}
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mt-1.5 text-xs text-ds-muted">{empty}</p>
      )}
    </section>
  )
}

function ConceptDetail({
  concept,
  state,
  prereqs,
  unlocks,
  lessons,
  stateOf,
  onSelect,
}: {
  concept: LearningConcept
  state: ConceptState
  prereqs: LearningConcept[]
  unlocks: LearningConcept[]
  lessons: LessonRef[]
  stateOf: (id: string) => ConceptState
  onSelect: (id: string | null) => void
}) {
  const missing = prereqs.filter((p) => stateOf(p.id) !== 'learned')
  const level = lessons[0]?.depth ?? concept.difficulty_level ?? 0
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] ${STATE_STYLE[state]}`}>
            <StateIcon state={state} /> {STATE_LABEL[state]}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-white">{concept.title}</h2>
          <p className="text-[11px] text-ds-subtle">Tầng {LEVELS[Math.min(2, Math.max(0, level))]}</p>
        </div>
        <button type="button" onClick={() => onSelect(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Đóng">
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-200">{concept.short_description || concept.explanation}</p>

      {/* Sơ đồ đường học: nền → khái niệm → mở ra */}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs">
        <span className="shrink-0 rounded-lg bg-white/[0.06] px-2 py-1 text-slate-300">{prereqs.length} nền tảng</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <span className="min-w-0 flex-1 truncate rounded-lg bg-sky-400/15 px-2 py-1 text-center font-semibold text-sky-50">{concept.title}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <span className="shrink-0 rounded-lg bg-white/[0.06] px-2 py-1 text-slate-300">mở ra {unlocks.length}</span>
      </div>

      {state === 'locked' && missing.length ? (
        <p className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2 text-xs leading-relaxed text-amber-50">
          Nên học trước: {missing.slice(0, 3).map((m) => m.title).join(', ')}
          {missing.length > 3 ? ` và ${missing.length - 3} khái niệm khác` : ''}.
        </p>
      ) : null}

      {lessons.length ? (
        <section className="mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/80">Học ở bài</p>
          <ul className="mt-2 space-y-1.5">
            {lessons.slice(0, 3).map((l, i) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${
                    i === 0 ? 'bg-white font-semibold text-slate-900 hover:bg-white/90' : 'border border-white/10 text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{l.title}</span>
                  <span className="shrink-0 text-[10px] opacity-70">{LEVELS[l.depth]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-4 text-xs text-ds-muted">Khái niệm bổ trợ — chưa có bài học riêng trong Lộ trình.</p>
      )}

      <MiniList
        title="Cần biết trước"
        hint="Kiến thức nền của khái niệm này."
        items={prereqs}
        stateOf={stateOf}
        onSelect={onSelect}
        empty="Không cần kiến thức nền — học được ngay."
      />
      <MiniList
        title="Mở ra"
        hint="Hiểu khái niệm này rồi, bạn học tiếp được:"
        items={unlocks}
        stateOf={stateOf}
        onSelect={onSelect}
        empty="Đây là khái niệm đích — chưa có khái niệm nào xây tiếp trên nó."
      />
    </div>
  )
}
