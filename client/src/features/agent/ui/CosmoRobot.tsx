'use client'

import { useId, type CSSProperties } from 'react'
import clsx from 'clsx'
import type { CosmoRobotState } from '../lib/cosmoRobotMood'
import styles from './CosmoRobot.module.css'

export type { CosmoRobotState }

/** Kích thước robot theo chế độ hiển thị của CosmoAssistantWidget (chiều rộng, px). */
export const COSMO_ROBOT_SIZE = {
  /** Nút mở góc màn hình khi chat đóng */
  peek: 112,
  /** Trung tâm khung chat khi chưa có tin nhắn */
  hero: 176,
  /** Cột trái khi đang chat */
  dock: 112,
} as const

/** Chiều rộng cột mascot (cột trái panel chat) */
export const COSMO_DOCK_RAIL_WIDTH = 140

export const COSMO_ROBOT_LABEL = 'Cosmo — robot trợ lý'

const VIEW_W = 120
const VIEW_H = 140

/** Hướng nhìn khi `listening`: về phía khung chat. */
export type CosmoRobotGaze = 'center' | 'right' | 'down'

const GAZE_OFFSET: Record<CosmoRobotGaze, { x: number; y: number; tilt: number }> = {
  center: { x: 0, y: 2, tilt: 0 },
  right: { x: 5, y: 2.5, tilt: 4 },
  down: { x: 0, y: 4.5, tilt: 0 },
}

type Props = {
  state?: CosmoRobotState
  /** Chiều rộng (px); chiều cao theo tỉ lệ 120:140. */
  size?: number
  gaze?: CosmoRobotGaze
  /** Có thể bấm (nút mở trợ lý). Khi `false`, robot chỉ để trang trí. */
  interactive?: boolean
  onClick?: () => void
  /** Mô tả hành động khi bấm (tooltip + aria-label cùng tên robot). */
  title?: string
  /**
   * Khi không tương tác: `true` (mặc định) ẩn khỏi trình đọc màn hình;
   * `false` để lộ ra dưới dạng hình ảnh có nhãn "Cosmo — robot trợ lý".
   */
  decorative?: boolean
  className?: string
}

/**
 * Cosmo — robot thám hiểm nhỏ phát sáng (SVG + CSS, không phụ thuộc thư viện).
 * Biểu cảm theo `state`; tôn trọng `prefers-reduced-motion` (không nhún/nhảy,
 * trạng thái vẫn đọc được qua mắt và màu).
 */
export function CosmoRobot({
  state = 'idle',
  size = COSMO_ROBOT_SIZE.peek,
  gaze = 'center',
  interactive = false,
  onClick,
  title,
  decorative = true,
  className,
}: Props) {
  const rawId = useId()
  const uid = `cosmo${rawId.replace(/[^a-zA-Z0-9]/g, '')}`
  const id = (name: string) => `${uid}-${name}`
  const url = (name: string) => `url(#${id(name)})`

  const width = size
  const height = Math.round((size * VIEW_H) / VIEW_W)

  const look = state === 'listening' ? GAZE_OFFSET[gaze] : { x: 0, y: 0, tilt: 0 }
  const headTilt = state === 'confused' ? -7 : look.tilt

  const svg = (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={width}
      height={height}
      className={styles.svg}
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient id={id('halo')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--cr-eye)" stopOpacity="0.32" />
          <stop offset="55%" stopColor="var(--cr-eye)" stopOpacity="0.1" />
          <stop offset="100%" stopColor="var(--cr-eye)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('shell')} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor="#f2fbff" />
          <stop offset="55%" stopColor="#c3dcea" />
          <stop offset="100%" stopColor="#86a9c0" />
        </linearGradient>
        <linearGradient id={id('shellDark')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b9d3e3" />
          <stop offset="100%" stopColor="#6e90a8" />
        </linearGradient>
        <linearGradient id={id('visor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d3149" />
          <stop offset="100%" stopColor="#030e1a" />
        </linearGradient>
        <linearGradient id={id('flame')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e9fbff" stopOpacity="0.95" />
          <stop offset="35%" stopColor="var(--cr-eye)" stopOpacity="0.8" />
          <stop offset="100%" stopColor="var(--cr-eye)" stopOpacity="0" />
        </linearGradient>
        <filter id={id('glow')} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id={id('visorClip')}>
          <rect x="29" y="32" width="62" height="42" rx="18" />
        </clipPath>
      </defs>

      {/* Bóng đổ dưới chân — co giãn theo nhịp bay */}
      <ellipse className={styles.shadow} cx="60" cy="134" rx="22" ry="3.5" fill="var(--cr-eye)" opacity="0.18" />

      <g className={styles.float}>
        <circle className={styles.halo} cx="60" cy="62" r="54" fill={url('halo')} />

        {/* Động cơ đẩy chính */}
        <path className={styles.flame} d="M51 108 Q60 136 69 108 Z" fill={url('flame')} />

        {/* Tay / động cơ phụ hai bên */}
        <g className={styles.armL}>
          <rect x="22" y="86" width="13" height="20" rx="6.5" fill={url('shellDark')} transform="rotate(14 28.5 96)" />
          <rect x="23.5" y="101" width="9" height="3.2" rx="1.6" fill="var(--cr-core)" transform="rotate(14 28.5 96)" />
          <path className={styles.flameSmall} d="M25 106 Q27 116 30 106 Z" fill={url('flame')} />
        </g>
        <g className={styles.armR}>
          <rect x="85" y="86" width="13" height="20" rx="6.5" fill={url('shellDark')} transform="rotate(-14 91.5 96)" />
          <rect x="87.5" y="101" width="9" height="3.2" rx="1.6" fill="var(--cr-core)" transform="rotate(-14 91.5 96)" />
          <path className={styles.flameSmall} d="M90 106 Q93 116 95 106 Z" fill={url('flame')} />
        </g>

        {/* Thân dưới + lõi năng lượng */}
        <rect x="38" y="83" width="44" height="27" rx="13" fill={url('shellDark')} />
        <rect x="38" y="83" width="44" height="27" rx="13" fill="none" stroke="var(--cr-eye)" strokeOpacity="0.35" strokeWidth="1" />
        <circle className={styles.coreGlow} cx="60" cy="97" r="7.5" fill="var(--cr-core)" opacity="0.35" filter={url('soft')} />
        <circle className={styles.core} cx="60" cy="97" r="4.2" fill="var(--cr-core)" />
        <circle cx="58.6" cy="95.6" r="1.2" fill="#fff" opacity="0.8" />

        {/* Khớp cổ */}
        <rect x="50" y="78" width="20" height="8" rx="3" fill="#56778e" />

        <g className={styles.head} style={{ transform: `rotate(${headTilt}deg)` }}>
          {/* Ăng-ten */}
          <g className={styles.antenna}>
            <line x1="60" y1="22" x2="60" y2="9" stroke="#a9c6d8" strokeWidth="2.4" strokeLinecap="round" />
            <circle className={styles.tipGlow} cx="60" cy="7" r="8" fill="var(--cr-tip)" opacity="0.35" filter={url('soft')} />
            <circle className={styles.tip} cx="60" cy="7" r="4.4" fill="var(--cr-tip)" />
            <circle cx="58.8" cy="5.8" r="1.2" fill="#fff" opacity="0.85" />
          </g>
          <rect x="54" y="17" width="12" height="7" rx="3" fill="#56778e" />

          {/* Tai (đĩa cảm biến) */}
          <circle cx="19.5" cy="53" r="7.5" fill="#56778e" />
          <circle className={styles.ear} cx="19.5" cy="53" r="3.4" fill="var(--cr-eye)" />
          <circle cx="100.5" cy="53" r="7.5" fill="#56778e" />
          <circle className={styles.ear} cx="100.5" cy="53" r="3.4" fill="var(--cr-eye)" />

          {/* Vỏ đầu */}
          <rect x="20" y="20" width="80" height="64" rx="28" fill={url('shell')} />
          <rect x="20" y="20" width="80" height="64" rx="28" fill="none" stroke="var(--cr-eye)" strokeOpacity="0.5" strokeWidth="1.2" />
          <path d="M32 34 Q38 25 52 24" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.6" strokeLinecap="round" fill="none" />

          {/* Kính / màn hình mặt */}
          <rect x="29" y="32" width="62" height="42" rx="18" fill={url('visor')} />
          <rect
            className={styles.visorGlow}
            x="29"
            y="32"
            width="62"
            height="42"
            rx="18"
            fill="var(--cr-eye)"
            fillOpacity="0.1"
            stroke="var(--cr-eye)"
            strokeWidth="1.6"
            filter={url('glow')}
          />

          <g clipPath={url('visorClip')}>
            <g
              className={styles.face}
              style={{ transform: `translate(${look.x}px, ${look.y}px)` }}
              filter={url('glow')}
            >
              <Face state={state} />
            </g>
            {state === 'thinking' && (
              <rect className={styles.scan} x="29" y="32" width="5" height="42" fill="var(--cr-eye)" opacity="0.35" />
            )}
          </g>
          <ellipse cx="44" cy="38" rx="9" ry="3" fill="#fff" opacity="0.1" />
        </g>

        {state === 'confused' && (
          <text className={styles.question} x="99" y="22" fontSize="17" fontWeight="700" fill="var(--cr-tip)">
            ?
          </text>
        )}
        {state === 'happy' && (
          <g className={styles.sparkles} fill="var(--cr-core)">
            <path d="M14 26 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" />
            <path d="M104 30 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2 Z" />
          </g>
        )}
      </g>
    </svg>
  )

  const rootClass = clsx(styles.root, className)
  const rootStyle = { width, height } as CSSProperties
  const label = title ? `${COSMO_ROBOT_LABEL}. ${title}` : COSMO_ROBOT_LABEL

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title ?? COSMO_ROBOT_LABEL}
        aria-label={label}
        data-state={state}
        className={clsx(rootClass, styles.button)}
        style={rootStyle}
      >
        {svg}
      </button>
    )
  }

  return (
    <div
      data-state={state}
      className={rootClass}
      style={rootStyle}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': COSMO_ROBOT_LABEL })}
    >
      {svg}
    </div>
  )
}

/** Mắt + miệng LED trên màn hình mặt, đổi theo trạng thái. */
function Face({ state }: { state: CosmoRobotState }) {
  switch (state) {
    case 'thinking':
      return (
        <g key="thinking" className={styles.faceIn} fill="var(--cr-eye)">
          <circle className={styles.dot1} cx="47" cy="53" r="3.4" />
          <circle className={styles.dot2} cx="60" cy="53" r="3.4" />
          <circle className={styles.dot3} cx="73" cy="53" r="3.4" />
        </g>
      )
    case 'happy':
      return (
        <g key="happy" className={styles.faceIn}>
          <g stroke="var(--cr-eye)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M41.5 55.5 L47.5 49 L53.5 55.5" />
            <path d="M66.5 55.5 L72.5 49 L78.5 55.5" />
            <path d="M54 63 Q60 68.5 66 63" strokeWidth="2.6" />
          </g>
          <circle cx="40" cy="63" r="3" fill="var(--cr-core)" opacity="0.6" />
          <circle cx="80" cy="63" r="3" fill="var(--cr-core)" opacity="0.6" />
        </g>
      )
    case 'confused':
      return (
        <g key="confused" className={styles.faceIn}>
          <circle cx="47.5" cy="52" r="4.6" fill="var(--cr-eye)" />
          <path
            d="M66 53 q3 -4.5 6 0 t6 0"
            stroke="var(--cr-eye)"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M54.5 65 q2.75 -2 5.5 0 t5.5 0" stroke="var(--cr-eye)" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.85" />
        </g>
      )
    case 'speaking':
      return (
        <g key="speaking" className={styles.faceIn}>
          <Eyes />
          <g fill="var(--cr-eye)">
            <rect className={styles.bar1} x="51.5" y="61" width="2.4" height="7" rx="1.2" />
            <rect className={styles.bar2} x="55.5" y="59.5" width="2.4" height="10" rx="1.2" />
            <rect className={styles.bar3} x="59.5" y="60.5" width="2.4" height="8" rx="1.2" />
            <rect className={styles.bar4} x="63.5" y="59" width="2.4" height="11" rx="1.2" />
            <rect className={styles.bar5} x="67.5" y="61.5" width="2.4" height="6" rx="1.2" />
          </g>
        </g>
      )
    case 'listening':
    case 'idle':
    default:
      return (
        <g key="neutral" className={styles.faceIn}>
          <Eyes />
          <path
            d="M55.5 64 Q60 67.5 64.5 64"
            stroke="var(--cr-eye)"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
        </g>
      )
  }
}

function Eyes() {
  return (
    <g className={styles.eyes}>
      <rect x="42.5" y="45.5" width="10" height="14" rx="5" fill="var(--cr-eye)" />
      <rect x="67.5" y="45.5" width="10" height="14" rx="5" fill="var(--cr-eye)" />
      <circle cx="45.6" cy="49" r="1.7" fill="#fff" opacity="0.9" />
      <circle cx="70.6" cy="49" r="1.7" fill="#fff" opacity="0.9" />
    </g>
  )
}
