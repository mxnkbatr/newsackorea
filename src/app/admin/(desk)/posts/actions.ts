'use server'
import { revalidatePath } from 'next/cache'
import { make, send, serverDb, type Post } from '@/lib/robot/run'
import { requireStaff } from '@/lib/staff'
import type { Result } from '../../actions'

const NO_DB = { ok: false as const, error: 'Туршилтын горимд постер ажиллахгүй.' }
const done = () => (revalidatePath('/', 'layout'), { ok: true as const })

export async function drawPost(id: number): Promise<Result> {
  const { db } = await requireStaff()
  if (!db) return NO_DB
  const p = await db.from('posts').select('status').eq('id', Number(id)).maybeSingle<{ status: Post['status'] }>()
  if (!p.data || !['new', 'making', 'ready', 'failed', 'skipped'].includes(p.data.status)) return { ok: false, error: 'Энэ постыг дахин зурах боломжгүй.' }
  if (await make(db, Number(id), p.data.status)) return done()
  const e = await db.from('posts').select('error').eq('id', Number(id)).maybeSingle<{ error: string }>()
  revalidatePath('/admin/posts')
  return { ok: false, error: e.data?.error || 'Зурж чадсангүй. Аль хэдийн зурж байж магадгүй.' }
}

export async function sendPost(id: number): Promise<Result> {
  await requireStaff()
  const db = serverDb()
  if (!db) return { ok: false, error: 'Instagram хараахан холбогдоогүй байна (README → Автомат постер).' }
  const story = await db.from('posts').select('articles!inner(status)').eq('id', Number(id)).maybeSingle<{ articles: { status: string } }>()
  if (story.data?.articles.status !== 'published') return { ok: false, error: 'Эхлээд мэдээгээ нийтэлнэ үү.' }
  const error = await send(db, Number(id)).catch((e) => (console.error(e), 'Илгээж чадсангүй.'))
  revalidatePath('/admin/posts')
  return error ? { ok: false, error } : { ok: true }
}

/** Takes a post out of the queue without touching the story. */
export async function skipPost(id: number): Promise<Result> {
  const { db } = await requireStaff()
  if (!db) return NO_DB
  const r = await db.from('posts').update({ status: 'skipped', error: '' }).eq('id', Number(id)).in('status', ['new', 'ready', 'failed']).select('id').maybeSingle()
  return r.data ? done() : { ok: false, error: 'Болсонгүй. Хуудсаа дахин ачаална уу.' }
}

export async function switchInstagram(on: boolean): Promise<Result> {
  const { db, role } = await requireStaff()
  if (!db) return NO_DB
  if (role !== 'owner') return { ok: false, error: 'Зөвхөн сайтын эзэн асааж, зогсооно.' }
  const r = await db.from('robot').update({ instagram_on: on === true }).eq('id', 1).select('id').maybeSingle()
  return r.data ? done() : { ok: false, error: 'Хадгалж чадсангүй.' }
}
