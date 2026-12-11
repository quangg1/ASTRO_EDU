import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge phải biết các token tùy biến trong tailwind.config.ts; nếu không,
 * `text-display-lg` (cỡ chữ) bị coi là màu chữ và bị `text-ds-text` ghi đè.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display-2xl', 'display-xl', 'display-lg', 'display-md', 'eyebrow', 'body-lg'] }],
      'font-family': [{ font: ['display', 'heading', 'mono', 'sans'] }],
      shadow: [{ shadow: ['ds-panel', 'ds-float', 'ds-glow', 'ds-glow-solar'] }],
      rounded: [{ rounded: ['ds-card', 'ds-control', 'ds-chip', 'ds-panel', 'ds-hero'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
