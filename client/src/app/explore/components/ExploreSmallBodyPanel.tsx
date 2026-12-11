'use client'

import { useEffect, useState } from 'react'
import { DamitShapeViewer, DAMIT_VIEW_SECONDS_PER_TURN } from '@/components/3d/showcase/DamitShapeViewer'
import {
  asteroidNumberFromName,
  damitCredit,
  getDamitEntry,
  type DamitEntry,
  isSmallBodyGroupVisible,
  loadSmallBodies,
  loadSmallBodyNames,
  smallBodyPeriodYears,
  useShowcaseStore,
  useSmallBodyStore,
  type SmallBodyData,
} from '@/features/content3d/showcase/public'

/**
 * Lớp vật thể nhỏ: bật/tắt từng nhóm (vành đai chính, NEO, Trojan, ngoài Sao Hải Vương, sao chổi)
 * và thẻ thông tin khi click một vật. Mỗi nhóm có một câu giải thích ngắn — người học thấy
 * ngay "đám chấm này là gì" thay vì chỉ thấy điểm sáng.
 */

const GROUP_BLURB_VI: Record<string, string> = {
  'main-belt':
    'Hàng trăm nghìn khối đá giữa Sao Hoả và Sao Mộc. Lực hấp dẫn của Sao Mộc ngăn chúng kết lại thành một hành tinh, và tạo ra các "khe Kirkwood" thưa vật.',
  neo: 'Vật có quỹ đạo đi vào trong 1,3 AU — có thể tiến gần quỹ đạo Trái Đất. Đây là nhóm được theo dõi kỹ nhất để phòng va chạm.',
  trojan:
    'Hai đám vật đi cùng quỹ đạo với Sao Mộc, đứng trước và sau nó 60° — tại các điểm Lagrange L4 và L5, nơi lực hấp dẫn cân bằng.',
  outer:
    'Centaur bay giữa các hành tinh khí khổng lồ; vật ngoài Sao Hải Vương (như Pluto) thuộc vành đai Kuiper — "kho lạnh" còn sót lại từ thuở hệ Mặt Trời hình thành.',
  comet:
    'Khối băng và bụi trên quỹ đạo rất dẹt. Khi lại gần Mặt Trời, băng thăng hoa tạo thành đầu sao chổi và đuôi dài.',
  other: 'Các vật chưa được xếp vào nhóm quỹ đạo cụ thể.',
}

const CLASS_LABEL_VI: Record<string, string> = {
  MBA: 'Vành đai chính',
  IMB: 'Rìa trong vành đai chính',
  OMB: 'Rìa ngoài vành đai chính',
  MCA: 'Cắt quỹ đạo Sao Hoả',
  APO: 'NEO nhóm Apollo',
  ATE: 'NEO nhóm Aten',
  AMO: 'NEO nhóm Amor',
  IEO: 'NEO trong quỹ đạo Trái Đất (Atira)',
  TJN: 'Trojan Sao Mộc',
  CEN: 'Centaur',
  TNO: 'Vật ngoài Sao Hải Vương',
  PAA: 'Quỹ đạo parabol',
  HYA: 'Quỹ đạo hyperbol',
  AST: 'Tiểu hành tinh',
  JFc: 'Sao chổi họ Sao Mộc',
  JFC: 'Sao chổi họ Sao Mộc',
  HTC: 'Sao chổi kiểu Halley',
  ETc: 'Sao chổi kiểu Encke',
  CTc: 'Sao chổi kiểu Chiron',
  COM: 'Sao chổi',
}

const fmt = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d, minimumFractionDigits: 0 })

export function ExploreSmallBodyPanel() {
  const layerOn = useSmallBodyStore((s) => s.layerOn)
  const status = useSmallBodyStore((s) => s.status)
  const groupVisible = useSmallBodyStore((s) => s.groupVisible)
  const selectedIndex = useSmallBodyStore((s) => s.selectedIndex)
  const storyTourActive = useShowcaseStore((s) => s.storyTourActive)
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<SmallBodyData | null>(null)
  const [names, setNames] = useState<string[] | null>(null)

  useEffect(() => {
    if (status !== 'ready' || data) return
    loadSmallBodies().then(setData).catch(() => {})
  }, [status, data])
  useEffect(() => {
    if (selectedIndex == null || names) return
    loadSmallBodyNames().then(setNames).catch(() => {})
  }, [selectedIndex, names])

  // Link trực tiếp tới một vật: `?sb=4179` (số hiệu) hoặc `?sb=Toutatis` (tên) — dùng cho bài học.
  useEffect(() => {
    if (!data || typeof window === 'undefined') return
    const q = new URLSearchParams(window.location.search).get('sb')?.trim()
    if (!q) return
    let alive = true
    void loadSmallBodyNames().then((list) => {
      if (!alive) return
      setNames(list)
      const byNumber = /^\d+$/.test(q)
      const needle = q.toLowerCase()
      const idx = list.findIndex((n) => {
        const t = n.trim()
        return byNumber ? t.startsWith(`${q} `) : t.toLowerCase().includes(needle)
      })
      if (idx >= 0) {
        const s = useSmallBodyStore.getState()
        if (!s.layerOn) s.setLayerOn(true)
        s.select(idx)
      }
    })
    return () => {
      alive = false
    }
  }, [data])

  if (storyTourActive) return null
  const store = useSmallBodyStore.getState()
  const total = data?.count ?? 0

  return (
    <>
    {selectedIndex != null && data && selectedIndex < data.count ? (
      // Thẻ thông tin ở cột phải (cột trái là panel "Thiên thể"); cuộn khi màn hình thấp.
      <div className="pointer-events-auto fixed right-4 top-24 z-[24] max-h-[calc(100vh-17rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl">
        <SelectedCard
          data={data}
          index={selectedIndex}
          name={names?.[selectedIndex] ?? '…'}
          onClose={() => store.select(null)}
        />
      </div>
    ) : null}
    <div className="pointer-events-auto fixed bottom-4 left-4 z-[24] flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2">

      {open ? (
        <div className="rounded-2xl border border-white/[0.1] bg-[rgba(8,10,16,0.9)] p-3 text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Vật thể nhỏ</span>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={layerOn}
                onChange={(e) => store.setLayerOn(e.target.checked)}
                className="accent-cyan-400"
              />
              Hiện lớp
            </label>
          </div>
          {status === 'loading' ? <p className="text-[11px] text-slate-400">Đang tải dữ liệu JPL…</p> : null}
          {status === 'error' ? <p className="text-[11px] text-rose-300">Không tải được dữ liệu vật thể nhỏ.</p> : null}
          {data ? (
            <ul className="flex flex-col gap-1">
              {data.meta.groups.map((g) => {
                const on = isSmallBodyGroupVisible(groupVisible, g.id)
                const n = data.meta.groupCounts[g.id] ?? 0
                if (!n) return null
                return (
                  <li key={g.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-2 rounded-lg px-1.5 py-1 hover:bg-white/5 ${layerOn ? '' : 'opacity-40'}`}
                      title={GROUP_BLURB_VI[g.id]}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={!layerOn}
                        onChange={(e) => store.setGroupVisible(g.id, e.target.checked)}
                        className="mt-0.5 accent-cyan-400"
                      />
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: g.color }} aria-hidden />
                      <span className="flex-1 text-[12px] leading-tight">
                        {g.labelVi}
                        <span className="ml-1 text-[10px] tabular-nums text-slate-500">{fmt(n, 0)}</span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          ) : null}
          {data ? (
            <p className="mt-2 border-t border-white/10 pt-2 text-[10px] leading-snug text-slate-500">
              {fmt(total, 0)} vật thật từ NASA/JPL Small-Body Database. Bấm vào một chấm để xem thông tin.
            </p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="self-start rounded-xl border border-white/[0.1] bg-[rgba(8,10,16,0.82)] px-3 py-1.5 text-[11px] text-slate-200 shadow-lg backdrop-blur-xl hover:bg-white/10"
      >
        Tiểu hành tinh & sao chổi
        {total ? <span className="ml-1.5 tabular-nums text-slate-500">{fmt(total, 0)}</span> : null}
      </button>
    </div>
    </>
  )
}

/**
 * Hình dạng + trục quay thật (DAMIT) nếu tiểu hành tinh này có mô hình (~12.000 vật).
 * Dòng ghi nguồn là bắt buộc theo giấy phép CC BY 4.0 của DAMIT.
 */
function RealShapeSection({ name }: { name: string }) {
  const [entry, setEntry] = useState<DamitEntry | null>(null)
  const number = asteroidNumberFromName(name)
  useEffect(() => {
    let alive = true
    setEntry(null)
    void getDamitEntry(number).then((e) => alive && setEntry(e))
    return () => {
      alive = false
    }
  }, [number])
  if (!entry) return null
  const credit = damitCredit(entry)
  const speedup = Math.round((entry.periodHours * 3600) / DAMIT_VIEW_SECONDS_PER_TURN)
  return (
    <div className="mt-2 rounded-xl border border-white/[0.08] bg-black/30 p-2">
      <p className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
        <span>Hình dạng thật</span>
        <span className="normal-case tracking-normal text-slate-500">tua nhanh ×{fmt(speedup, 0)}</span>
      </p>
      <DamitShapeViewer entry={entry} className="mt-1 h-36 w-full" />
      <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
        <dt className="text-slate-500">Tự quay một vòng</dt>
        <dd className="tabular-nums">{fmt(entry.periodHours, 2)} giờ</dd>
        <dt className="text-slate-500">Trục quay (λ, β)</dt>
        <dd className="tabular-nums">
          {fmt(entry.poleLambdaDeg, 0)}°, {fmt(entry.poleBetaDeg, 0)}°
          {entry.poleBetaDeg < 0 ? ' · quay nghịch' : ''}
        </dd>
      </dl>
      <p className="mt-1 text-[10px] leading-snug text-slate-500">
        Vạch xanh là trục quay. Hình dạng được suy ra từ độ sáng thay đổi khi vật quay — chưa tàu nào chụp vật này.
      </p>
      <a
        href={credit.modelUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-1 block text-[10px] leading-snug text-slate-500 underline decoration-slate-600 hover:text-slate-300"
      >
        {credit.text}
      </a>
    </div>
  )
}

function SelectedCard({
  data,
  index,
  name,
  onClose,
}: {
  data: SmallBodyData
  index: number
  name: string
  onClose: () => void
}) {
  const a = data.orbit[index * 4]
  const e = data.orbit[index * 4 + 1]
  const iDeg = (data.inclination[index] * 180) / Math.PI
  const period = smallBodyPeriodYears(data, index)
  const group = data.meta.groups[data.group[index]]
  const cls = data.meta.classes[data.classCode[index]] ?? 'AST'
  const perihelion = a * (1 - e)
  const aphelion = a * (1 + e)
  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[rgba(8,10,16,0.92)] p-3 text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400">
            <span className="h-2 w-2 rounded-full" style={{ background: group?.color }} aria-hidden />
            {CLASS_LABEL_VI[cls] ?? cls}
          </p>
          <h3 className="mt-0.5 text-[15px] font-semibold leading-tight">{name.trim()}</h3>
        </div>
        <button type="button" onClick={onClose} className="rounded-md px-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Đóng">
          ×
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-slate-500">Bán trục lớn</dt>
        <dd className="tabular-nums">{fmt(a)} AU</dd>
        <dt className="text-slate-500">Gần / xa Mặt Trời nhất</dt>
        <dd className="tabular-nums">
          {fmt(perihelion)} – {fmt(aphelion)} AU
        </dd>
        <dt className="text-slate-500">Độ lệch tâm</dt>
        <dd className="tabular-nums">{fmt(e, 3)}</dd>
        <dt className="text-slate-500">Độ nghiêng</dt>
        <dd className="tabular-nums">{fmt(iDeg, 1)}°</dd>
        <dt className="text-slate-500">Một vòng quanh Mặt Trời</dt>
        <dd className="tabular-nums">{period < 2 ? `${fmt(period * 365.25, 0)} ngày` : `${fmt(period, 1)} năm`}</dd>
      </dl>
      <RealShapeSection name={name} />
      {group ? <p className="mt-2 text-[11px] leading-snug text-slate-400">{GROUP_BLURB_VI[group.id]}</p> : null}
      {e > 0.6 ? (
        <p className="mt-1 text-[11px] leading-snug text-amber-200/80">
          Quỹ đạo rất dẹt: khoảng cách tới Mặt Trời thay đổi {fmt(aphelion / Math.max(perihelion, 1e-6), 0)} lần trong một vòng.
        </p>
      ) : null}
    </div>
  )
}
