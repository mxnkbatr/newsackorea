import type { Metadata, Viewport } from 'next'
import { Unbounded } from 'next/font/google'
import { SPLASH_SCRIPT } from '@/components/Splash'
import { SITE } from '@/lib/config'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './globals.css'
import './motion.css'

/** The newsac.mn wordmark face */
const brand = Unbounded({ subsets: ['latin'], weight: '800', variable: '--brand' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'application/rss+xml': '/rss.xml' } },
}

export const viewport: Viewport = { themeColor: '#fff5f6', colorScheme: 'light' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The intro script below marks <html> before React arrives
    <html lang="ko" className={brand.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
        {children}
      </body>
    </html>
  )
}
