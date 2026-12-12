'use client'

import { useId, useMemo, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import type { LessonSection } from '@/features/courses/public'
import { formatSciVi, sliderUnitTarget } from './lessonArticleModel'

function compile(formula: string): ((x: number) => number) | null {
  if (!formula.trim()) return (x) => x
  try {
    // Công thức do biên tập viên viết trong Studio (Math.*, x) — giống SliderBlock cũ.
    const fn = new Function('x', `return (${formula.replace(/\^/g, '**')})`) as (x: number) => unknown
    return (x) => Number(fn(x))
  } catch {
    return null
  }
}

/** Khung thử nghiệm tương tác: kéo biến đầu vào, đọc kết quả bằng số kiểu Việt Nam. */
export function LessonSlider({ section }: { section: LessonSection }) {
  const min = Number(section.sliderMin ?? 0)
  const max = Number(section.sliderMax ?? 100)
  const step = Number(section.sliderStep ?? 1) || 1
  const title = String(section.title || '').trim()
  const label = String(section.sliderLabel || 'x').trim()
  const unit = String(section.sliderUnit || '').trim()
  const unitFor = sliderUnitTarget(unit, title)
  const fn = useMemo(() => compile(String(section.sliderFormula ?? 'x')), [section.sliderFormula])
  const [value, setValue] = useState(() => Math.min(max, Math.max(min, min + Math.round((max - min) / 2 / step) * step)))
  const id = useId()
  const result = fn ? fn(value) : NaN
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0

  return (
    <div className="lp-interactive">
      <p className="lp-kicker">
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        Thử nghiệm tương tác
      </p>
      {title ? <p className="mt-1.5 font-sans text-[15.5px] font-semibold leading-snug text-slate-100">{title}</p> : null}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <label htmlFor={id} className="font-sans text-[13.5px] text-slate-400">
          {label}
        </label>
        <span className="font-mono text-[15px] tabular-nums text-slate-100">
          {formatSciVi(value)}
          {unitFor === 'input' && unit ? <span className="ml-1 font-sans text-[13px] text-slate-400">{unit}</span> : null}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="lp-range mt-2 w-full"
        style={{ ['--lp-range-pct' as string]: `${pct}%` }}
      />
      <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-slate-500">
        <span>{formatSciVi(min)}</span>
        <span>{formatSciVi(max)}</span>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-white/[0.07] pt-4">
        <span className="font-sans text-[13px] uppercase tracking-[0.08em] text-slate-500">Kết quả</span>
        <span className="font-mono text-[1.6rem] font-medium leading-none tabular-nums text-sky-200" aria-live="polite">
          {formatSciVi(result)}
          {unitFor === 'output' && unit ? <span className="ml-1.5 font-sans text-[14px] font-normal text-slate-400">{unit}</span> : null}
        </span>
      </div>
      {section.caption ? <p className="mt-3 font-sans text-[13px] leading-relaxed text-slate-400">{section.caption}</p> : null}
    </div>
  )
}
