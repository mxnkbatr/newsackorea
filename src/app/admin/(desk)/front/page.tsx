import { requireStaff } from '@/lib/staff'
import { FrontOrder } from './FrontOrder'

export default async function Front() {
  const me = await requireStaff()
  const rows = (await me.store.list({ status: 'published', limit: 100 })).filter((a) => Date.parse(a.published_at!) <= Date.now())
  const picked = rows.filter((a) => a.front_rank !== null).sort((a, b) => a.front_rank! - b.front_rank!)
  return <FrontOrder stories={rows.map(({ id, title }) => ({ id, title }))} start={picked.map((a) => a.id)} />
}
