'use client'

import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { LessonSection } from '@/features/courses/public'
import { formatSciVi } from './lessonArticleModel'

/** Bảng màu dịu cho nền tối — một màu chính cho chuỗi đơn, nhiều màu cho biểu đồ tròn. */
const SERIES = '#9cc3ff'
const PIE = ['#9cc3ff', '#c4b5fd', '#f5d48a', '#8fe0c0', '#f6a6a6', '#f0b3d8', '#a9b8ff', '#7fd6d0']
const AXIS = '#8b97ad'
const GRID = 'rgba(148,163,184,0.14)'

type Pt = { x: string | number; y: number }

function toPoints(raw: unknown): Pt[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((d) => {
      if (!d || typeof d !== 'object') return null
      const o = d as Record<string, unknown>
      if ('x' in o && 'y' in o) return { x: o.x as string | number, y: Number(o.y) }
      if ('name' in o && 'value' in o) return { x: String(o.name), y: Number(o.value) }
      return null
    })
    .filter((p): p is Pt => !!p && Number.isFinite(p.y))
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name?: string }>; label?: string | number }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-white/10 bg-[#0d1424] px-3 py-2 font-sans text-[12.5px] shadow-xl">
      <p className="text-slate-400">{label ?? payload[0].name}</p>
      <p className="font-mono text-slate-100 tabular-nums">{formatSciVi(Number(payload[0].value))}</p>
    </div>
  )
}

export default function LessonChart({ section }: { section: LessonSection }) {
  const data = useMemo(() => toPoints(section.chartData), [section.chartData])
  const type = section.chartType || 'line'
  if (!data.length) return null

  const tick = { fill: AXIS, fontSize: 12, fontFamily: 'var(--font-body)' }
  const longLabels = data.length > 5 && data.some((d) => String(d.x).length > 7)
  const xAxis = (
    <XAxis
      dataKey="x"
      tick={tick}
      tickLine={false}
      axisLine={{ stroke: 'rgba(148,163,184,0.3)' }}
      interval={0}
      angle={longLabels ? -32 : 0}
      textAnchor={longLabels ? 'end' : 'middle'}
      height={longLabels ? 64 : 30}
    />
  )
  const yAxis = (
    <YAxis tick={tick} tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => formatSciVi(v, 3)} />
  )
  const grid = <CartesianGrid vertical={false} stroke={GRID} />
  const tooltip = <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
  const margin = { top: 8, right: 12, left: 0, bottom: 4 }

  if (type === 'pie') {
    return (
      <div className="h-[320px] w-full">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="y" nameKey="x" cx="50%" cy="46%" innerRadius="42%" outerRadius="72%" paddingAngle={1.5} stroke="none">
              {data.map((_, i) => (
                <Cell key={i} fill={PIE[i % PIE.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5, color: AXIS, fontFamily: 'var(--font-body)' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    )
  }

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer>
        {type === 'bar' ? (
          <BarChart data={data} margin={margin}>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            <Bar dataKey="y" fill={SERIES} fillOpacity={0.85} radius={[2, 2, 0, 0]} maxBarSize={56} />
          </BarChart>
        ) : type === 'area' ? (
          <AreaChart data={data} margin={margin}>
            <defs>
              <linearGradient id="lpArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SERIES} stopOpacity={0.35} />
                <stop offset="100%" stopColor={SERIES} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            <Area type="monotone" dataKey="y" stroke={SERIES} strokeWidth={2} fill="url(#lpArea)" />
          </AreaChart>
        ) : (
          <LineChart data={data} margin={margin}>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            <Line type="monotone" dataKey="y" stroke={SERIES} strokeWidth={2} dot={{ r: 3, fill: SERIES, strokeWidth: 0 }} activeDot={{ r: 5 }} />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
