'use client'

import { useState } from 'react'
import { getStaticAssetUrl } from '@/lib/apiConfig'
import type { SkyExploreTarget } from '@/features/explore/public'

type Props = {
  target: SkyExploreTarget
  className?: string
  /** Ảnh lớn kèm dòng ghi công (tác giả · giấy phép · nguồn) — bắt buộc khi ảnh đủ lớn để xem. */
  withCredit?: boolean
}

/** Ảnh thật của thiên hà / tinh vân / cụm sao. Ẩn gọn nếu ảnh chưa có trên CDN. */
export function DeepSkyPhoto({ target, className = '', withCredit = false }: Props) {
  const [failed, setFailed] = useState(false)
  const info = target.deepSky
  if (!info?.imagePath || failed) return null
  const src = getStaticAssetUrl(info.imagePath)
  const credit = info.imageCredit

  if (!withCredit) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-lg bg-black object-cover ${className}`}
      />
    )
  }

  return (
    <figure className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Ảnh ${target.nameVi}`}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full max-h-44 w-full rounded-lg bg-black object-cover"
      />
      {credit ? (
        <figcaption className="mt-1 truncate text-[9.5px] text-slate-500">
          Ảnh:{' '}
          <a
            href={credit.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-dotted underline-offset-2 hover:text-slate-300"
            title={`${credit.credit} · ${credit.license}`}
          >
            {credit.credit}
          </a>{' '}
          · {credit.license}
        </figcaption>
      ) : null}
    </figure>
  )
}
