import { isSafeImage } from '@/lib/body'
import { categoryLabel } from '@/lib/config'
import { store } from '@/lib/store'

/** Results while typing in the search box */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 80)
  const rows = q ? await store.search(q, 8, 0) : []
  return Response.json(
    rows.map((a) => ({ id: a.id, title: a.title, label: categoryLabel(a.category), cover: isSafeImage(a.cover_url) ? a.cover_url : '' })),
    { headers: { 'Cache-Control': 'public, s-maxage=60' } },
  )
}
