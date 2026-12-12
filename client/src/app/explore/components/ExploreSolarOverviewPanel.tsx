'use client'

import { useState } from 'react'
import { clsx } from 'clsx'
import { ChevronsLeft, ChevronsRight, Info, MousePointerClick, Ruler } from 'lucide-react'
import { planetsData } from '@/features/content3d/showcase/public'

/** Nhóm hành tinh theo thứ tự từ Mặt Trời ra (khớp `planetsData`). */
const ROCKY = new Set(['Mercury', 'Venus', 'Earth', 'Mars'])

const SHORT_NOTE: Record<string, string> = {
  Mercury: 'nhỏ nhất, gần Mặt Trời nhất',
  Venus: 'mây dày, nóng nhất',
  Earth: 'nơi duy nhất biết có sự sống',
  Mars: 'hành tinh đỏ',
  Jupiter: 'lớn nhất, khí khổng lồ',
  Saturn: 'vành đai băng đá rực rỡ',
  Uranus: 'băng khổng lồ nằm nghiêng',
  Neptune: 'xa nhất, gió mạnh nhất',
}

type Props = {
  /** Bay tới hành tinh (id catalog `planet-*`). */
  onSelectPlanet: (entityId: string) => void
  /**
   * Khoảng cách quỹ đạo trong cảnh có theo tỉ lệ AU thật không (catalog có quỹ đạo `planet-*`).
   * Mặc định cảnh dùng khoảng cách thu gọn để cả 8 hành tinh cùng vừa khung.
   */
  distancesToScale: boolean
}

/**
 * Panel trái của chế độ Toàn cảnh Hệ Mặt Trời (`?entity=overview`) — thay cho "Chưa chọn".
 * Giữ `data-explore-tour="explore-panel"` để ShowcasePanelViewOffset dịch tâm hình sang vùng trống bên phải.
 */
export function ExploreSolarOverviewPanel({ onSelectPlanet, distancesToScale }: Props) {
  const [collapsed, setCollapsed] = useState(false)

  if (collapsed) {
    return (
      <button
        type="button"
        data-explore-tour="explore-panel-expand"
        onClick={() => setCollapsed(false)}
        className="ds-glass-strong fixed left-4 top-28 z-[24] flex h-12 items-center gap-2 rounded-full pl-3 pr-4 text-sm font-medium text-ds-text transition hover:border-ds-accent/50"
        aria-label="Mở panel Toàn cảnh Hệ Mặt Trời"
      >
        <ChevronsRight className="h-5 w-5 text-ds-accent" strokeWidth={1.75} />
        <span className="max-w-[12rem] truncate">Hệ Mặt Trời</span>
      </button>
    )
  }

  const renderPlanet = (name: string) => {
    const idx = planetsData.findIndex((p) => p.name === name)
    const p = planetsData[idx]
    if (!p) return null
    return (
      <li key={p.name}>
        <button
          type="button"
          onClick={() => onSelectPlanet(`planet-${p.name.toLowerCase()}`)}
          className="group flex w-full items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.07]"
          title={`Bay tới ${p.nameVi}`}
        >
          <span className="w-4 shrink-0 text-right font-mono text-[11px] tabular-nums text-ds-subtle">{idx + 1}</span>
          <span
            aria-hidden
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: p.orbitColor, boxShadow: `0 0 10px ${p.orbitColor}` }}
          />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-ds-text">{p.nameVi}</span>
            <span className="block truncate text-[12px] text-ds-muted">{SHORT_NOTE[p.name] ?? ''}</span>
          </span>
          <span aria-hidden className="text-ds-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ds-text">
            →
          </span>
        </button>
      </li>
    )
  }

  const names = planetsData.map((p) => p.name)
  const rocky = names.filter((n) => ROCKY.has(n))
  const giants = names.filter((n) => !ROCKY.has(n))

  return (
    <aside
      data-explore-tour="explore-panel"
      aria-label="Toàn cảnh Hệ Mặt Trời"
      className={clsx(
        'ds-glass-strong ds-fade-up fixed z-[24] flex min-h-0 flex-col overflow-hidden rounded-ds-panel',
        'left-2 right-2 top-[6.75rem] max-h-[52dvh]',
        'sm:left-4 sm:right-auto sm:w-[min(420px,calc(100vw-2rem))]',
        'md:top-[7rem] md:bottom-[5.75rem] md:max-h-none',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40"
        style={{ background: 'radial-gradient(ellipse 80% 100% at 20% 0%, rgba(251,191,36,0.18), transparent 70%)' }}
      />
      <header className="relative shrink-0 px-5 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
          <p className="min-w-0 flex-1 truncate font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-amber-200">
            Toàn cảnh
          </p>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-ds-muted transition hover:border-white/25 hover:bg-white/[0.06] hover:text-ds-text"
            aria-label="Thu gọn panel"
            title="Thu gọn panel"
          >
            <ChevronsLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
        <h2 className="mt-2 font-display text-[1.9rem] font-semibold uppercase leading-[1.05] tracking-[-0.02em] text-ds-text">
          Hệ Mặt Trời
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ds-muted">Mặt Trời và 8 hành tinh quay quanh nó</p>
      </header>

      <section className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain border-t border-white/[0.06] px-5 py-4">
        <p className="text-[15px] leading-[1.7] text-ds-text/85">
          Mặt Trời nằm ở trung tâm, chiếm hơn 99,8% khối lượng của cả hệ. Tám hành tinh quay quanh nó theo cùng một
          chiều, trên những quỹ đạo gần như nằm chung một mặt phẳng. Hành tinh càng xa thì đi một vòng càng lâu: Sao
          Thủy mất 88 ngày, còn Sao Hải Vương mất khoảng 165 năm.
        </p>

        <div>
          <h3 className="mb-1 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ds-subtle">
            Hành tinh đá — vòng trong
          </h3>
          <p className="mb-2.5 text-[13px] leading-relaxed text-ds-muted">
            Nhỏ, đặc, có bề mặt rắn bằng đá và kim loại.
          </p>
          <ol className="space-y-1.5">{rocky.map(renderPlanet)}</ol>
        </div>

        <p className="rounded-xl border border-dashed border-white/[0.1] px-3 py-2 text-[12.5px] leading-relaxed text-ds-muted">
          Giữa Sao Hỏa và Sao Mộc là <span className="text-ds-text">vành đai tiểu hành tinh</span> — ranh giới giữa
          hai nhóm hành tinh.
        </p>

        <div>
          <h3 className="mb-1 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ds-subtle">
            Hành tinh khổng lồ — vòng ngoài
          </h3>
          <p className="mb-2.5 text-[13px] leading-relaxed text-ds-muted">
            Rất lớn, không có bề mặt rắn: Sao Mộc và Sao Thổ là khí khổng lồ (chủ yếu hiđrô, heli); Sao Thiên Vương
            và Sao Hải Vương là băng khổng lồ. Cả bốn đều có vành đai và nhiều vệ tinh.
          </p>
          <ol className="space-y-1.5">{giants.map(renderPlanet)}</ol>
        </div>

        <div className="flex gap-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-3.5 py-3">
          <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" strokeWidth={1.75} />
          <p className="text-[13px] leading-relaxed text-ds-text/85">
            {distancesToScale ? (
              <>
                <span className="font-semibold text-amber-100">Lưu ý tỉ lệ:</span> khoảng cách quỹ đạo theo đúng tỉ lệ
                thật, nhưng Mặt Trời và các hành tinh được phóng to rất nhiều để nhìn thấy được — nên các hành tinh
                vòng trong trông rất sát nhau.
              </>
            ) : (
              <>
                <span className="font-semibold text-amber-100">Lưu ý tỉ lệ:</span> khoảng cách giữa các quỹ đạo đã
                được thu gọn và hành tinh được phóng to để cả 8 hành tinh vừa một khung hình. Thực tế Sao Hải Vương xa
                Mặt Trời gấp khoảng 30 lần Trái Đất (30 AU), còn Sao Thủy chỉ khoảng 0,4 AU.
              </>
            )}
          </p>
        </div>

        <div className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
          <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-ds-accent" strokeWidth={1.75} />
          <p className="text-[13px] leading-relaxed text-ds-muted">
            Bấm tên một hành tinh trong cảnh hoặc trong danh sách để bay tới. Kéo để xoay, cuộn để thu phóng; thanh thời
            gian bên dưới cho các hành tinh chạy nhanh hơn. Nhấn phím <kbd className="rounded border border-white/20 px-1 font-mono text-[11px] text-ds-text">O</kbd> để quay lại toàn cảnh.
          </p>
        </div>
      </section>

      <footer className="flex shrink-0 items-center gap-2 border-t border-white/[0.06] px-5 py-2.5 text-[12px] text-ds-subtle">
        <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        Vị trí hành tinh tính theo ngày giờ của thanh thời gian.
      </footer>
    </aside>
  )
}
