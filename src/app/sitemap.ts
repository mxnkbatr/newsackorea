import type { MetadataRoute } from 'next'
import { CATEGORIES, SITE } from '@/lib/config'
import { store } from '@/lib/store'

export const revalidate = 600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stories = await store.list({ limit: 1000 })
  return [
    { url: SITE.url },
    ...CATEGORIES.map((c) => ({ url: `${SITE.url}/section/${c.slug}` })),
    ...stories.map((a) => ({ url: `${SITE.url}/news/${a.id}`, lastModified: a.updated_at })),
  ]
}
