'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, X } from 'lucide-react'
import { getStaticAssetUrl } from '@/lib/apiConfig'
import {
  buildStudioGlobeEntity,
  type ResolvedNasaCatalogItem,
} from '@/features/content3d/showcase/public'
import type { ShowcaseEntityContentDTO } from '@/features/content3d/showcase/public'
import { BODY_RADIUS_KM, BODY_TINT } from '@/features/explore/public'
import { useHideCosmoWhile } from '@/features/agent/cosmoVisibility'

type Props = {
  open: boolean
  initialId: string
  resolvedCatalog: ResolvedNasaCatalogItem[]
  showcaseContent: ShowcaseEntityContentDTO[] | undefined
  onClose: () => void
}

type BodyOption = { id: string; name: string; radiusKm: number; textureUrl: string | null; tint: string }

const PRESETS: Array<[string, string, string]> = [
  ['planet-earth', 'planet-sun', 'Trái Đất & Mặt Trời'],
  ['moon-luna', 'planet-earth', 'Mặt Trăng & Trái Đất'],
  ['planet-earth', 'planet-jupiter', 'Trái Đất & Sao Mộc'],
  ['dwarf-pluto', 'moon-luna', 'Diêm Vương & Mặt Trăng'],
  ['moon-ganymede', 'planet-mercury', 'Ganymede & Sao Thủy'],
]

function textureFor(id: string, content: ShowcaseEntityContentDTO[] | undefined): string | null {
  if (id === 'planet-sun') return getStaticAssetUrl('/textures/8k_sun.jpg')
  const e = buildStudioGlobeEntity(id, content)
  const remote = String((e as { remoteTextureUrl?: string } | null)?.remoteTextureUrl || '').trim()
  if (remote) return remote
  const path = String(e?.texturePath || '').trim()
  return path ? getStaticAssetUrl(path) : null
}

function fmtRatio(x: number): string {
  return x.toLocaleString('vi-VN', { maximumFractionDigits: x < 10 ? 1 : 0 })
}

/** Câu so sánh dễ nhớ: "rộng gấp 11 lần… chứa vừa ~1.321 …". */
function compareSentence(big: BodyOption, small: BodyOption): string[] {
  const r = big.radiusKm / small.radiusKm
  if (r < 1.08) return [`${big.name} và ${small.name} gần như to bằng nhau.`]
  const lines = [`${big.name} rộng gấp ${fmtRatio(r)} lần ${small.name}.`]
  const vol = r ** 3
  if (vol >= 2) {
    lines.push(
      vol >= 1e6
        ? `Bên trong ${big.name} chứa vừa khoảng ${(vol / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu ${small.name}.`
        : `Bên trong ${big.name} chứa vừa khoảng ${Math.round(vol).toLocaleString('vi-VN')} ${small.name}.`,
    )
  }
  // Quy về đồ vật quen thuộc: vật nhỏ = viên bi 1,5 cm.
  const bigCm = 1.5 * r
  lines.push(
    `Nếu ${small.name} là viên bi 1,5 cm thì ${big.name} ${
      bigCm >= 100
        ? `là quả cầu cao ${(bigCm / 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} m`
        : `là quả bóng ${Math.round(bigCm)} cm`
    }.`,
  )
  return lines
}

function Globe({ body, px }: { body: BodyOption; px: number }) {
  const size = Math.max(3, px)
  return (
    <div
      className="relative shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: body.tint,
        backgroundImage: body.textureUrl ? `url("${body.textureUrl}")` : undefined,
        // Ảnh bề mặt dạng trụ (2:1) → lấy nửa giữa, trông như một bán cầu.
        backgroundSize: 'auto 100%',
        backgroundPosition: 'center',
        // Vật quá nhỏ so với vật kia (vài pixel) → thêm vòng sáng để mắt tìm thấy, kích thước vẫn đúng tỉ lệ.
        boxShadow:
          body.id === 'planet-sun'
            ? `0 0 ${Math.min(80, size / 4)}px rgba(251,191,36,0.55)`
            : size < 10
              ? '0 0 0 4px rgba(125,211,252,0.35), 0 0 0 9px rgba(125,211,252,0.12)'
              : undefined,
      }}
      aria-hidden
    >
      {body.id !== 'planet-sun' ? (
        <span
          className="absolute inset-0 rounded-full"
          style={{ background: 'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.18), transparent 45%, rgba(0,0,0,0.55) 100%)' }}
        />
      ) : null}
    </div>
  )
}

/** So sánh kích thước hai thiên thể — đúng tỉ lệ, kèm câu so sánh dễ nhớ. */
export function ExploreSizeCompare({ open, initialId, resolvedCatalog, showcaseContent, onClose }: Props) {
  useHideCosmoWhile(open, 'size-compare')

  const options = useMemo((): BodyOption[] => {
    const nameById = new Map(resolvedCatalog.map((c) => [c.id, c.displayName]))
    return Object.entries(BODY_RADIUS_KM)
      .filter(([id]) => id === 'planet-sun' || nameById.has(id))
      .map(([id, radiusKm]) => ({
        id,
        name: id === 'planet-sun' ? 'Mặt Trời' : nameById.get(id) ?? id,
        radiusKm,
        textureUrl: open ? textureFor(id, showcaseContent) : null,
        tint: BODY_TINT[id] ?? '#94a3b8',
      }))
      .sort((a, b) => b.radiusKm - a.radiusKm)
  }, [resolvedCatalog, showcaseContent, open])

  const [aId, setAId] = useState(initialId)
  const [bId, setBId] = useState('planet-earth')
  useEffect(() => {
    if (!open) return
    const start = BODY_RADIUS_KM[initialId] ? initialId : 'planet-jupiter'
    setAId(start)
    setBId(start === 'planet-earth' ? 'moon-luna' : 'planet-earth')
  }, [open, initialId])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  const a = options.find((o) => o.id === aId) ?? options[0]
  const b = options.find((o) => o.id === bId) ?? options[1]
  if (!a || !b) return null
  const big = a.radiusKm >= b.radiusKm ? a : b
  const small = big === a ? b : a
  const STAGE = 240
  const bigPx = STAGE
  const smallPx = (small.radiusKm / big.radiusKm) * STAGE

  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="min-w-0 flex-1">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-sky-400/50"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-compare-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#070b16]/95 p-4 shadow-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/80">Đúng tỉ lệ</p>
            <h2 id="size-compare-title" className="text-lg font-semibold text-white">
              So sánh kích thước
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {select(aId, setAId, 'Thiên thể thứ nhất')}
          <button
            type="button"
            onClick={() => {
              setAId(bId)
              setBId(aId)
            }}
            className="shrink-0 rounded-lg p-2 text-slate-300 hover:bg-white/10"
            aria-label="Đổi chỗ"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          {select(bId, setBId, 'Thiên thể thứ hai')}
        </div>

        <div className="mt-4 flex h-[264px] items-end justify-center gap-6 overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_bottom,rgba(56,189,248,0.08),transparent_70%)] px-4 pb-3">
          {[a, b].map((body, slot) => (
            <div key={slot} className="flex min-w-0 flex-col items-center gap-1.5">
              <Globe body={body} px={body === big ? bigPx : smallPx} />
              <span className="max-w-[10rem] truncate text-[12px] font-medium text-slate-200">{body.name}</span>
              <span className="text-[10px] tabular-nums text-slate-500">
                Ø {Math.round(body.radiusKm * 2).toLocaleString('vi-VN')} km
              </span>
            </div>
          ))}
        </div>

        <ul className="mt-3 space-y-1 text-[13px] leading-relaxed text-slate-200">
          {compareSentence(big, small).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESETS.map(([x, y, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setAId(x)
                setBId(y)
              }}
              className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-slate-300 transition hover:bg-white/10"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
