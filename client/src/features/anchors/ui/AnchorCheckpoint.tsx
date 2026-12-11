'use client'

import { useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { checkpointPassed, type ArticleCheck, type SurfaceAnchor } from '@galaxies/contracts'
import { Button } from '@/design-system'
import { cn } from '@/lib/cn'
import { hasClientSession } from '@/features/auth/public'
import { recordAnchorCheck } from '../api/anchorsApi'
import { stableShuffle } from '../lib/shuffle'

type Props = { anchor: Pick<SurfaceAnchor, 'bodyId' | 'id' | 'checks'> }

/** Kiểm tra nhanh tại địa danh — kết quả vào mastery + lịch ôn (đơn vị `anc:<body>/<id>`). */
export function AnchorCheckpoint({ anchor }: Props) {
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'guest'>('idle')

  const done = anchor.checks.every((c) => picked[c.id] != null)
  const correct = anchor.checks.filter((c) => picked[c.id] === c.answer).length
  const passed = checkpointPassed(correct, anchor.checks.length)

  const choose = (check: ArticleCheck, optionIndex: number) => {
    if (picked[check.id] != null) return
    const next = { ...picked, [check.id]: optionIndex }
    setPicked(next)
    if (anchor.checks.every((c) => next[c.id] != null)) {
      const results = anchor.checks.map((c) => ({ conceptId: c.conceptId, correct: next[c.id] === c.answer }))
      const ok = checkpointPassed(results.filter((r) => r.correct).length, results.length)
      if (!hasClientSession()) {
        setSaved('guest')
        return
      }
      setSaved('saving')
      recordAnchorCheck(anchor, results, ok).then((res) => setSaved(res ? 'saved' : 'idle'))
    }
  }

  const reset = () => {
    setPicked({})
    setSaved('idle')
  }

  return (
    <section aria-label="Kiểm tra nhanh" className="space-y-4">
      {anchor.checks.map((check, qi) => (
        <CheckItem key={check.id} check={check} number={qi + 1} picked={picked[check.id]} onPick={(i) => choose(check, i)} />
      ))}
      {done && (
        <div
          className={cn(
            'rounded-ds-card border px-4 py-3 text-sm',
            passed ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100' : 'border-amber-400/30 bg-amber-400/10 text-amber-100',
          )}
          role="status"
        >
          <p className="font-heading font-semibold">
            {passed ? 'Bạn đã nắm được địa danh này' : 'Chưa đạt — đọc lại đoạn trên rồi thử lần nữa'} ({correct}/{anchor.checks.length})
          </p>
          <p className="mt-1 text-xs opacity-80">
            {saved === 'saving' && 'Đang lưu vào tiến độ…'}
            {saved === 'saved' && (passed ? 'Đã lưu — địa danh sẽ vào lịch ôn tập của bạn.' : 'Đã lưu kết quả.')}
            {saved === 'guest' && 'Đăng nhập để lưu kết quả và nhận lịch ôn tập.'}
          </p>
          {!passed && (
            <Button size="xs" variant="soft" className="mt-2" onClick={reset}>
              Làm lại
            </Button>
          )}
        </div>
      )}
    </section>
  )
}

function CheckItem({
  check,
  number,
  picked,
  onPick,
}: {
  check: ArticleCheck
  number: number
  picked: number | undefined
  onPick: (optionIndex: number) => void
}) {
  const options = useMemo(() => stableShuffle(check.options, check.id), [check.options, check.id])
  const answered = picked != null
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ds-text">
        <span className="mr-1.5 font-mono text-xs text-ds-muted">{number}.</span>
        {check.question}
      </legend>
      <div className="grid gap-1.5">
        {options.map(({ item, index }) => {
          const isAnswer = index === check.answer
          const isPicked = index === picked
          return (
            <button
              key={index}
              type="button"
              disabled={answered}
              onClick={() => onPick(index)}
              className={cn(
                'flex items-center gap-2 rounded-ds-control border px-3 py-2 text-left text-sm transition-colors',
                !answered && 'border-ds-border bg-ds-surface/40 hover:border-ds-accent/50 hover:bg-ds-accent/10',
                answered && isAnswer && 'border-emerald-400/50 bg-emerald-400/10 text-emerald-100',
                answered && isPicked && !isAnswer && 'border-rose-400/50 bg-rose-400/10 text-rose-100',
                answered && !isAnswer && !isPicked && 'border-ds-border/60 opacity-60',
              )}
            >
              <span className="flex-1">{item}</span>
              {answered && isAnswer && <Check className="h-4 w-4 shrink-0" aria-label="Đáp án đúng" />}
              {answered && isPicked && !isAnswer && <X className="h-4 w-4 shrink-0" aria-label="Bạn chọn" />}
            </button>
          )
        })}
      </div>
      {answered && <p className="text-xs leading-relaxed text-ds-muted">{check.explanation}</p>}
    </fieldset>
  )
}
