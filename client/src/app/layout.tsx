import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { Be_Vietnam_Pro, JetBrains_Mono, Source_Serif_4, Space_Grotesk, Unbounded } from 'next/font/google'
import './globals.css'
import { getStaticAssetUrl } from '@/lib/apiConfig'
import { AuthProvider } from '@/features/auth/AuthProviderEntry'
import { AppChrome } from '@/components/layout/AppChrome'
import { CosmoAssistantWidgetLazy, CosmoConceptQuizHostLazy } from '@/features/agent/rootWidgets'
import { ErrorBoundaryWrap } from '@/components/system/ErrorBoundaryWrap'
import { Analytics } from '@/components/system/Analytics'
import { ChunkLoadRecovery } from '@/components/system/ChunkLoadRecovery'
import { RuntimePublicConfigScript } from '@/components/system/RuntimePublicConfigScript'
import { LayoutChromeProvider } from '@/components/layout/LayoutChromeContext'
import { ShowcaseCatalogProvider } from '@/features/content3d/showcase/CatalogProviderEntry'
import { ToastProvider } from '@/design-system/primitives/Toast'
import { LocaleProvider } from '@/i18n/public'

/**
 * Type system (Cosmo v3) — mọi font đều có subset `vietnamese`.
 *  - Unbounded:     display (hero, tiêu đề trang, tên thiên thể) → `font-display`
 *  - Space Grotesk: heading UI (card, panel, HUD)                → `font-heading`
 *  - Be Vietnam Pro: body — thiết kế riêng cho dấu tiếng Việt      → `font-sans` (mặc định)
 *  - JetBrains Mono: số liệu / nhãn HUD                           → `font-mono`
 *  - Source Serif 4: thân bài viết học thuật (bài Lộ trình)       → `font-serif`
 */
const fontDisplay = Unbounded({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-display-face',
  display: 'swap',
})
const fontHeading = Space_Grotesk({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-heading-face',
  display: 'swap',
})
const fontBody = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-body-face',
  display: 'swap',
})
const fontMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-mono-face',
  display: 'swap',
  preload: false,
})
const fontSerif = Source_Serif_4({
  subsets: ['latin', 'vietnamese'],
  style: ['normal', 'italic'],
  variable: '--font-serif-face',
  display: 'swap',
  preload: false,
})
const fontVariables = `${fontDisplay.variable} ${fontHeading.variable} ${fontBody.variable} ${fontMono.variable} ${fontSerif.variable}`

export const metadata: Metadata = {
  title: { default: 'Cosmo Learn – Học thiên văn tương tác 3D', template: '%s | Cosmo Learn' },
  applicationName: 'CosmoLearn',
  description: 'Học thiên văn qua khóa học và mô phỏng 3D: Lịch sử Trái Đất, Hệ Mặt Trời và Ngân Hà. Có lộ trình, khóa học chuyên sâu và cộng đồng.',
  keywords: ['thiên văn', 'lịch sử trái đất', 'hệ mặt trời', 'ngân hà', 'khóa học', 'giáo dục', '3D'],
  openGraph: {
    title: 'Cosmo Learn – Học thiên văn với mô phỏng 3D',
    description: 'Khóa học, lộ trình và mô phỏng 3D: Lịch sử Trái Đất, Hệ Mặt Trời và Ngân Hà.',
    type: 'website',
  },
  robots: { index: true, follow: true },
  icons: {
    icon: getStaticAssetUrl('/images/web_icon.png'),
    shortcut: getStaticAssetUrl('/images/web_icon.png'),
    apple: getStaticAssetUrl('/images/web_icon.png'),
  },
}

export const viewport: Viewport = {
  themeColor: '#04060f',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="vi" className={fontVariables}>
      <body className="antialiased bg-ds-base text-ds-text font-sans">
        <RuntimePublicConfigScript />
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
        <ChunkLoadRecovery />
        <AuthProvider>
          <LocaleProvider>
          <ShowcaseCatalogProvider>
            <LayoutChromeProvider>
              <ToastProvider>
                <ErrorBoundaryWrap>
                  <AppChrome>{children}</AppChrome>
                  <Suspense fallback={null}>
                    <CosmoAssistantWidgetLazy />
                    <CosmoConceptQuizHostLazy />
                  </Suspense>
                </ErrorBoundaryWrap>
              </ToastProvider>
            </LayoutChromeProvider>
          </ShowcaseCatalogProvider>
          </LocaleProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
