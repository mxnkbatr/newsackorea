import { SITE } from '@/lib/config'
import { store } from '@/lib/store'
import { xml, xmlResponse } from '@/lib/xml'

export const revalidate = 300

/** Google News reads only the last two days here. */
export async function GET() {
  const since = Date.now() - 48 * 3600_000
  const stories = (await store.list({ limit: 200 })).filter((a) => Date.parse(a.published_at!) > since)
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${stories.map((a) => `<url><loc>${SITE.url}/news/${a.id}</loc><news:news><news:publication><news:name>${xml(SITE.name)}</news:name><news:language>ko</news:language></news:publication><news:publication_date>${a.published_at}</news:publication_date><news:title>${xml(a.title)}</news:title></news:news></url>`).join('\n')}
</urlset>`)
}
