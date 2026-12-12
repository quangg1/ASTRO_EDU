'use client'

import Link from 'next/link'
import { Check } from 'lucide-react'
import {
  DEPTH_META,
  type DepthLevel,
  type LearningConcept,
  type LearningModule,
  type LearningNode,
} from '@/features/learning-path/data/learningPathCurriculum'

const DEPTHS: DepthLevel[] = ['beginner', 'explorer', 'researcher']

function lessonHref(moduleId: string, nodeId: string, lessonId: string): string {
  return `/tutorial/${encodeURIComponent(moduleId)}/${encodeURIComponent(nodeId)}/${encodeURIComponent(lessonId)}`
}

type Props = {
  module: LearningModule
  node: LearningNode
  depth: DepthLevel
  lessonId: string
  isDone: (lessonId: string) => boolean
  concepts: LearningConcept[]
  activeConceptId: string | null
  onConcept: (conceptId: string) => void
}

/** Cột phải (màn rộng): đổi mức độ, các bài cùng chủ đề, khái niệm trong bài. */
export function LessonSideRail({ module, node, depth, lessonId, isDone, concepts, activeConceptId, onConcept }: Props) {
  const siblings = node.depths?.[depth] ?? []
  const indexHere = Math.max(0, siblings.findIndex((l) => l.id === lessonId))

  return (
    <div className="space-y-8 font-sans">
      <section>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-500">Mức độ</p>
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-white/[0.02] p-1" role="tablist">
          {DEPTHS.map((d) => {
            const list = node.depths?.[d] ?? []
            const target = list[Math.min(indexHere, list.length - 1)]
            const active = d === depth
            const cls = `rounded-md px-1.5 py-1.5 text-center text-[12px] leading-tight transition-colors ${
              active ? 'bg-sky-300/15 text-sky-100' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`
            if (!target || active) {
              return (
                <span key={d} role="tab" aria-selected={active} className={`${cls} ${!target ? 'opacity-40' : ''}`}>
                  {DEPTH_META[d].labelVi}
                </span>
              )
            }
            return (
              <Link key={d} role="tab" aria-selected={false} href={lessonHref(module.id, node.id, target.id)} className={cls}>
                {DEPTH_META[d].labelVi}
              </Link>
            )
          })}
        </div>
      </section>

      {siblings.length > 1 ? (
        <section>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-500">Trong chủ đề này</p>
          <p className="mt-1.5 text-[13px] leading-snug text-slate-300">{node.titleVi}</p>
          <ol className="mt-3 space-y-0.5">
            {siblings.map((l, i) => {
              const here = l.id === lessonId
              const done = isDone(l.id)
              const inner = (
                <>
                  <span
                    className={`mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border font-mono text-[10px] tabular-nums ${
                      done
                        ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                        : here
                          ? 'border-sky-300/60 text-sky-200'
                          : 'border-white/15 text-slate-500'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" aria-label="Đã đọc" /> : i + 1}
                  </span>
                  <span className="line-clamp-2">{l.titleVi}</span>
                </>
              )
              const cls = `flex gap-2.5 rounded-md px-2 py-1.5 text-[12.5px] leading-snug ${
                here ? 'bg-white/[0.05] text-slate-100' : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
              }`
              return (
                <li key={l.id}>
                  {here ? (
                    <span className={cls} aria-current="page">
                      {inner}
                    </span>
                  ) : (
                    <Link href={lessonHref(module.id, node.id, l.id)} className={cls}>
                      {inner}
                    </Link>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}

      {concepts.length > 0 ? (
        <section>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-500">Khái niệm trong bài</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {concepts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onConcept(c.id)}
                className={`rounded-full border px-2.5 py-1 text-[12px] transition-colors ${
                  activeConceptId === c.id
                    ? 'border-sky-300/60 bg-sky-300/15 text-sky-100'
                    : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-slate-100'
                }`}
              >
                {c.title || c.id}
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
