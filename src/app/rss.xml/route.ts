import { SITE, categoryLabel } from '@/lib/config'
import { store } from '@/lib/store'
import { xml, xmlResponse } from '@/lib/xml'

export const revalidate = 300

export async function GET() {
  const stories = await store.list({ limit: 40 })
  return xmlResponse(`<rss version="2.0"><channel><title>${xml(SITE.name)}</title><link>${SITE.url}</link><description>${xml(SITE.description)}</description><language>ko</language>
${stories.map((a) => `<item><title>${xml(a.title)}</title><link>${SITE.url}/news/${a.id}</link><guid>${SITE.url}/news/${a.id}</guid><category>${xml(categoryLabel(a.category))}</category><pubDate>${new Date(a.published_at!).toUTCString()}</pubDate><description>${xml(a.summary)}</description></item>`).join('\n')}
</channel></rss>`, 'application/rss+xml')
}
