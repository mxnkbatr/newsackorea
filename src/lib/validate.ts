import { isSafeImage } from './body'
import { isCategory } from './config'
import type { ArticleInput } from './types'

/** Everything the browser sends is checked again here before it reaches the database. */
export function checkArticle(raw: unknown): { ok: true; value: ArticleInput } | { ok: false; error: string } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const text = (k: string) => (typeof r[k] === 'string' ? (r[k] as string).trim() : '')
  const bad = (error: string) => ({ ok: false as const, error })

  const title = text('title').replace(/\s+/g, ' ')
  const summary = text('summary')
  const body = text('body')
  const cover_url = text('cover_url')
  const status = r.status === 'published' ? 'published' : 'draft'
  if (!title) return bad('Гарчиг бичнэ үү.')
  if (title.length > 200) return bad('Гарчиг 200 тэмдэгтээс урт байна.')
  if (summary.length > 600) return bad('Товч агуулга 600 тэмдэгтээс урт байна.')
  if (body.length > 100_000) return bad('Текст хэт урт байна.')
  if (!isCategory(text('category'))) return bad('Ангилал сонгоно уу.')
  if (cover_url && !isSafeImage(cover_url)) return bad('Нүүр зургийг "Зураг сонгох" товчоор оруулна уу.')
  if (status === 'published' && !body) return bad('Нийтлэхийн өмнө текстээ бичнэ үү.')

  const when = text('published_at')
  if (when && Number.isNaN(Date.parse(when))) return bad('Нийтлэх огноо буруу байна.')
  const published_at = when ? new Date(when).toISOString() : status === 'published' ? new Date().toISOString() : null

  return {
    ok: true,
    value: { title, summary, body, category: text('category'), cover_url, cover_caption: text('cover_caption').slice(0, 300), author: text('author').slice(0, 80), status, published_at },
  }
}
