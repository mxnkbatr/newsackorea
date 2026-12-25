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
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: 'default' },
}

/**
 * The Korean face is 360 KB in a dozen files, asked for ahead of the photos. A first visit starts in the device's own
 * Korean face; ours follows once the page is complete, and on a slow line it stays away.
 */
const FONT_SCRIPT = `(function(d){try{if(localStorage.getItem('font'))return}catch(e){}
d.setAttribute('data-plain','');addEventListener('load',function(){if(performance.now()>5000)return;d.removeAttribute('data-plain');
setTimeout(function(){document.fonts.ready.then(function(){try{localStorage.setItem('font','1')}catch(e){}})},500)})})(document.documentElement)`

/** Android offers the install before React is there: the menu shows it later (Install.tsx) */
const INSTALL_SCRIPT = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.nkInstall=e})`

export const viewport: Viewport = { themeColor: '#fff5f6', colorScheme: 'light', viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The intro script below marks <html> before React arrives
    <html lang="ko" className={brand.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: FONT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INSTALL_SCRIPT }} />
        {children}
      </body>
    </html>
  )
}
