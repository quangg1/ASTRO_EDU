'use client'

import type { ReactNode } from 'react'
import type { NarrativeBeatGuide, NarrativeBeatScene } from '@/features/content3d/narrative/types'
import { SectionTitle } from '@/features/content3d/narrative/ui/narrativeDetailShared'

const SCENE_ROWS: { key: keyof NarrativeBeatScene; icon: string; labelVi: string }[] = [
  { key: 'landscapeVi', icon: '🏞️', labelVi: 'Cảnh quan' },
  { key: 'skyVi', icon: '🌌', labelVi: 'Bầu trời' },
  { key: 'temperatureVi', icon: '🌡️', labelVi: 'Nhiệt độ' },
  { key: 'dayLengthVi', icon: '⏱️', labelVi: 'Một ngày' },
]

function hasText(s: string | undefined): s is string {
  return typeof s === 'string' && s.trim().length > 0
}

/** “Nếu bạn đứng ở đó” — thẻ cảm quan ngay dưới mô tả chính. */
export function StageSceneCard({ scene, accent }: { scene?: NarrativeBeatScene; accent: string }) {
  if (!scene) return null
  const rows = SCENE_ROWS.filter((r) => hasText(scene[r.key]))
  if (rows.length === 0) return null
  return (
    <section
      aria-label="Nếu bạn đứng ở đó"
      className="mt-4 rounded-lg border px-3 py-2.5"
      style={{ borderColor: `${accent}40`, background: `linear-gradient(180deg, ${accent}14, transparent)` }}
    >
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
        Nếu bạn đứng ở đó
      </h3>
      <dl className="mt-2 space-y-2">
        {rows.map((r) => (
          <div key={r.key} className="flex gap-2 text-[12.5px] leading-snug">
            <dt className="mt-px shrink-0 text-sm" aria-hidden>
              {r.icon}
            </dt>
            <dd className="min-w-0 text-ds-muted">
              <span className="font-semibold text-slate-200">{r.labelVi}: </span>
              {scene[r.key]}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * Các mục mở rộng của giai đoạn: sinh vật tiêu biểu, lục địa & khí hậu, bằng chứng, câu hỏi.
 * `organismsExtra` (vd. thẻ mô hình 3D) hiện ngay dưới danh sách sinh vật.
 */
export function StageGuideSections({
  guide,
  accent,
  organismsExtra,
}: {
  guide?: NarrativeBeatGuide
  accent: string
  organismsExtra?: ReactNode
}) {
  const organisms = (guide?.organisms ?? []).filter((o) => hasText(o.nameVi) || hasText(o.scientificName))
  const evidence = (guide?.evidenceVi ?? []).filter(hasText)
  const questions = (guide?.reflectionQuestionsVi ?? []).filter(hasText)
  const continents = guide?.continentsClimateVi

  return (
    <>
      {organisms.length > 0 ? (
        <section aria-label="Sinh vật tiêu biểu">
          <SectionTitle accent={accent}>Sinh vật tiêu biểu</SectionTitle>
          <ul className="space-y-2">
            {organisms.map((o) => (
              <li
                key={`${o.scientificName}-${o.nameVi}`}
                className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-2"
              >
                <p className="text-[13px] font-medium leading-snug text-slate-100">{o.nameVi}</p>
                {hasText(o.scientificName) && o.scientificName !== o.nameVi ? (
                  <p className="text-[11.5px] italic leading-snug" style={{ color: `${accent}` }}>
                    {o.scientificName}
                  </p>
                ) : null}
                {hasText(o.descriptionVi) ? (
                  <p className="mt-1 text-[12px] leading-snug text-ds-muted">{o.descriptionVi}</p>
                ) : null}
              </li>
            ))}
          </ul>
          {organismsExtra}
        </section>
      ) : (
        organismsExtra
      )}

      {hasText(continents) ? (
        <section aria-label="Lục địa và khí hậu">
          <SectionTitle accent={accent}>Lục địa & khí hậu</SectionTitle>
          <p className="text-[13px] leading-relaxed text-ds-muted">{continents}</p>
        </section>
      ) : null}

      {evidence.length > 0 ? (
        <section aria-label="Bằng chứng">
          <SectionTitle accent={accent}>Bằng chứng — làm sao ta biết?</SectionTitle>
          <ul className="space-y-1.5">
            {evidence.map((e, i) => (
              <li key={i} className="flex gap-2 text-[12.5px] leading-snug text-ds-muted">
                <span className="mt-px shrink-0 text-sm" aria-hidden>
                  🔎
                </span>
                <span>{e}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {questions.length > 0 ? (
        <section aria-label="Câu hỏi suy ngẫm">
          <SectionTitle accent={accent}>Câu hỏi suy ngẫm</SectionTitle>
          <ol
            className="list-decimal space-y-1.5 rounded-lg border px-3 py-2 pl-7 text-[12.5px] leading-snug text-slate-200 marker:text-ds-subtle"
            style={{ borderColor: `${accent}40`, background: `${accent}0f` }}
          >
            {questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  )
}
