import type { Config } from 'tailwindcss'

/**
 * Màu `ds-*` là CSS var (đổi theo surface), nên Tailwind không tự tính được
 * opacity modifier (`bg-ds-accent/20` trước đây KHÔNG sinh CSS). Hàm này dùng
 * color-mix để mọi `/<alpha>` hoạt động: `bg-ds-base/90`, `border-ds-accent/30`…
 */
type AlphaColor = (opts: { opacityValue?: string }) => string
const withAlpha =
  (cssVar: string): AlphaColor =>
  ({ opacityValue }) =>
    opacityValue === undefined
      ? `var(${cssVar})`
      : `color-mix(in srgb, var(${cssVar}) calc(${opacityValue} * 100%), transparent)`

/** Bọc mọi giá trị `var(--x)` của key `ds-*` bằng withAlpha. */
function alphaAware<T extends Record<string, unknown>>(colors: T): T {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(colors)) {
    const m = typeof value === 'string' ? /^var\((--[\w-]+)\)$/.exec(value) : null
    out[key] = key.startsWith('ds-') && m ? withAlpha(m[1]) : value
  }
  return out as T
}

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/design-system/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: alphaAware({
        // ── Cosmic landing palette (HSL-based; consumed only by the marketing
        //    surface). Do not extend or reuse from product surfaces — use the
        //    `ds-*` tokens below instead. ───────────────────────────────────
        background: 'hsl(var(--cosmic-background))',
        foreground: 'hsl(var(--cosmic-foreground))',
        card: 'hsl(var(--cosmic-card))',
        primary: 'hsl(var(--cosmic-primary))',
        'primary-foreground': 'hsl(var(--cosmic-primary-foreground))',
        secondary: 'hsl(var(--cosmic-secondary))',
        muted: 'hsl(var(--cosmic-muted))',
        'muted-foreground': 'hsl(var(--cosmic-muted-foreground))',
        border: 'hsl(var(--cosmic-border))',
        accent: 'hsl(var(--cosmic-accent))',
        destructive: 'hsl(var(--cosmic-destructive))',

        // ── Design system tokens (Edu / Course / Studio / Scene). All are
        //    backed by CSS variables in `design-system/tokens/semantic.css`,
        //    and overridden per surface in `design-system/tokens/surfaces/*`.
        //    Use `ds-*` utilities everywhere outside the marketing surface. ─
        'ds-base': 'var(--color-bg-base)',
        'ds-surface': 'var(--color-bg-surface)',
        'ds-elevated': 'var(--color-bg-elevated)',
        'ds-overlay': 'var(--color-bg-overlay)',

        'ds-border': 'var(--color-border)',
        'ds-border-strong': 'var(--color-border-strong)',

        'ds-text': 'var(--color-text-primary)',
        'ds-muted': 'var(--color-text-muted)',
        'ds-subtle': 'var(--color-text-subtle)',

        'ds-accent': 'var(--color-accent)',
        'ds-accent-soft': 'var(--color-accent-soft)',
        'ds-accent-strong': 'var(--color-accent-strong)',
        'ds-accent-fg': 'var(--color-accent-fg)',

        'ds-success': 'var(--color-success)',
        'ds-success-soft': 'var(--color-success-soft)',
        'ds-success-strong': 'var(--color-success-strong)',

        'ds-warning': 'var(--color-warning)',
        'ds-warning-soft': 'var(--color-warning-soft)',
        'ds-warning-strong': 'var(--color-warning-strong)',

        'ds-danger': 'var(--color-danger)',
        'ds-danger-soft': 'var(--color-danger-soft)',
        'ds-danger-strong': 'var(--color-danger-strong)',

        'ds-info': 'var(--color-info)',
        'ds-info-soft': 'var(--color-info-soft)',
        'ds-info-strong': 'var(--color-info-strong)',

        'ds-card': 'var(--color-bg-card)',
        'ds-card-elevated': 'var(--color-bg-card-elevated)',
        'ds-on-card': 'var(--color-text-on-card)',
        'ds-on-card-muted': 'var(--color-text-muted-on-card)',

        'ds-amber': 'var(--color-brand-amber)',
        'ds-highlight': 'var(--color-brand-highlight)',

        'ds-gem': 'var(--color-gem)',
        'ds-gem-soft': 'var(--color-gem-soft)',
        'ds-gem-fg': 'var(--color-gem-fg)',

        // ── v3 Deep Space accents (gradient/glow; xem semantic.css) ──
        'ds-solar': 'var(--color-solar)',
        'ds-violet': 'var(--color-nebula-violet)',
        'ds-magenta': 'var(--color-nebula-magenta)',

        // ── Domain palettes (referenced by 3D content; not theme tokens) ──
        'earth': {
          'hadean': '#8B4513',
          'archean': '#2F4F4F',
          'proterozoic': '#4682B4',
          'paleozoic': '#228B22',
          'mesozoic': '#32CD32',
          'cenozoic': '#1E90FF',
        },
        'fossil': {
          'arthropoda': '#ff6b6b',
          'mollusca': '#4ecdc4',
          'chordata': '#45b7d1',
          'brachiopoda': '#f9ca24',
          'cnidaria': '#ff9ff3',
          'echinodermata': '#a55eea',
        },
      }),
      // ── Type system v3 (fonts nạp bằng next/font trong app/layout.tsx) ──
      fontFamily: {
        sans: ['var(--font-body)'],
        display: ['var(--font-display)'],
        heading: ['var(--font-heading)'],
        mono: ['var(--font-mono)'],
        serif: ['var(--font-serif)'],
      },
      fontSize: {
        // Display — dùng với `font-display`. Fluid, tracking âm, line-height chặt.
        'display-2xl': ['clamp(2.5rem, 5.6vw, 4.75rem)', { lineHeight: '1.1', letterSpacing: '-0.035em' }],
        'display-xl': ['clamp(2.1rem, 4.2vw, 3.5rem)', { lineHeight: '1.14', letterSpacing: '-0.03em' }],
        'display-lg': ['clamp(1.75rem, 3vw, 2.6rem)', { lineHeight: '1.18', letterSpacing: '-0.025em' }],
        'display-md': ['clamp(1.4rem, 2.2vw, 1.875rem)', { lineHeight: '1.25', letterSpacing: '-0.02em' }],
        // Eyebrow / nhãn HUD
        eyebrow: ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.2em' }],
        // Body đọc dài
        'body-lg': ['1.0625rem', { lineHeight: '1.75rem' }],
      },
      borderRadius: {
        'ds-card': 'var(--radius-card)',
        'ds-control': 'var(--radius-control)',
        'ds-chip': 'var(--radius-chip)',
        'ds-panel': 'var(--radius-panel)',
        'ds-hero': 'var(--radius-hero)',
      },
      boxShadow: {
        'ds-panel': 'var(--shadow-panel)',
        'ds-float': 'var(--shadow-float)',
        'ds-glow': 'var(--glow-accent)',
        'ds-glow-solar': 'var(--glow-solar)',
      },
      backgroundImage: {
        'grad-aurora': 'var(--gradient-aurora)',
        'grad-solar': 'var(--gradient-solar)',
        'grad-plasma': 'var(--gradient-plasma)',
      },
      transitionDuration: {
        'ds-fast': '120ms',
        'ds-base': '200ms',
        'ds-slow': '420ms',
      },
      transitionTimingFunction: {
        'ds': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      // ── Density utilities. Map to per-surface CSS variables defined in
      //    `design-system/tokens/surfaces/*.css`. A primitive can opt into
      //    `px-ds-x py-ds-y gap-ds` and automatically compact when wrapped in
      //    `surface-studio` / `surface-scene`, or breathe in `surface-edu`.
      //    Per-instance overrides (e.g. `px-6` on a CTA) still win.
      padding: {
        'ds-x': 'var(--density-pad-x)',
        'ds-y': 'var(--density-pad-y)',
        'ds-content': 'var(--density-content)',
      },
      gap: {
        'ds': 'var(--density-gap)',
        'ds-content': 'var(--density-content)',
      },
      spacing: {
        'ds-content': 'var(--density-content)',
        'ds-gap': 'var(--density-gap)',
      },
      animation: {
        'spin-slow': 'spin 20s linear infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
export default config
