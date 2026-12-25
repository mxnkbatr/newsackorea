import type { MetadataRoute } from 'next'
import { CATEGORIES, SITE } from '@/lib/config'

/** Lets a phone keep the site as an app: own icon, no address bar */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait', lang: 'ko',
    name: SITE.name, short_name: SITE.name, description: SITE.description,
    background_color: '#fff5f6', theme_color: '#fff5f6', categories: ['news', 'entertainment'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-full.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ slug: 'latest', label: '최신 뉴스' }, ...CATEGORIES.slice(0, 2)].map((c) => ({ name: c.label, url: `/section/${c.slug}` })),
  }
}
