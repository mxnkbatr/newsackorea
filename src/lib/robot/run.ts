import 'server-only'
import { randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { isSafeImage } from '../body'
import { categoryLabel } from '../config'
import { supabaseEnv } from '../env'
import { accountId, prepare, publish, renew, type Api } from './instagram'
import { download, findPhoto } from './photo'
import { drawSlides } from './slides'

export type Post = {
  id: number; article_id: number; hook: string; big: string; unit: string; facts: string[]; caption: string; person: string; source: string
  status: 'new' | 'making' | 'ready' | 'posting' | 'posted' | 'failed' | 'skipped'
  slides: string[]; credit: string; instagram_id: string; error: string; tries: number; created_at: string; touched_at: string; posted_at: string | null
}
type Article = { id: number; title: string; category: string; cover_url: string; cover_caption: string; status: string; published_at: string | null }

const TRIES = 3
const STUCK = 15 * 60_000
const FRESH = 48 * 3600_000
const GAP = 2 * 3600_000

/** The site's own server, with the database's secret key. Null until the owner has set it. */
export function serverDb(): SupabaseClient | null {
  const key = process.env.SUPABASE_SECRET_KEY
  return supabaseEnv && key ? createClient(supabaseEnv.url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}
function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(`database: ${r.error.message}`)
  return r.data as T
}
const now = () => new Date().toISOString()
const said = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300)

/** Moves a post on only if nobody else has: two runs at once can't both take it. */
async function take(db: SupabaseClient, id: number, from: Post['status'], to: Post['status'], before?: string): Promise<Post | null> {
  let q = db.from('posts').update({ status: to, touched_at: now() }).eq('id', id).eq('status', from)
  if (before) q = q.lt('touched_at', before)
  return ok(await q.select('*').maybeSingle<Post>())
}
const put = async (db: SupabaseClient, id: number, patch: Partial<Post>) => void ok(await db.from('posts').update({ ...patch, touched_at: now() }).eq('id', id).select('id').single())

async function save(db: SupabaseClient, name: string, bytes: Buffer) {
  ok(await db.storage.from('media').upload(name, bytes, { contentType: 'image/jpeg', cacheControl: '31536000' }))
  return db.storage.from('media').getPublicUrl(name).data.publicUrl
}

/** Finds the photo, gives it to the story too, and draws the slides. */
export async function make(db: SupabaseClient, id: number, from: Post['status'] = 'new', get: typeof fetch = fetch): Promise<boolean> {
  const p = await take(db, id, from, 'making', from === 'making' ? new Date(Date.now() - STUCK).toISOString() : undefined)
  if (!p) return false
  try {
    const a = ok(await db.from('articles').select('id,title,category,cover_url,cover_caption,status,published_at').eq('id', p.article_id).single<Article>())
    const month = now().slice(0, 7)
    let photo: Buffer | undefined
    let credit = a.cover_caption
    if (isSafeImage(a.cover_url) && a.cover_url.startsWith('https://')) photo = await download(a.cover_url, [new URL(supabaseEnv!.url).host], get)
    else if (p.person) {
      const found = await findPhoto(p.person, get)
      if (found) {
        photo = await sharp(await download(found.url, ['upload.wikimedia.org'], get)).rotate().resize(1920, 1920, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 86 }).toBuffer()
        credit = found.credit
        const cover_url = await save(db, `${month}/${randomUUID()}.jpeg`, photo)
        // Only while the story still has no photo: an editor's choice wins
        ok(await db.from('articles').update({ cover_url, cover_caption: `${p.person}. ${credit}`.slice(0, 300) }).eq('id', a.id).eq('cover_url', '').select('id'))
      }
    }
    const images = await drawSlides({ ...p, tag: categoryLabel(a.category), credit }, photo)
    const slides: string[] = []
    for (const [i, b] of images.entries()) slides.push(await save(db, `posts/${month}/${p.id}-${randomUUID().slice(0, 8)}-${i + 1}.jpg`, b))
    await put(db, p.id, { status: 'ready', slides, credit: photo ? credit : '', error: '' })
    return true
  } catch (e) {
    console.error('post', p.id, e)
    await put(db, p.id, { status: p.tries + 1 < TRIES ? 'new' : 'failed', tries: p.tries + 1, error: said(e) })
    return false
  }
}

export const captionOf = (p: Pick<Post, 'caption' | 'hook' | 'credit' | 'source'>) =>
  [p.caption.trim() || p.hook.replace(/\n/g, ' '), p.source && !p.caption.includes('출처') ? `출처: ${p.source}` : '', p.credit ? `사진: ${p.credit}` : ''].filter(Boolean).join('\n\n').slice(0, 2200)

async function key(db: SupabaseClient, get: typeof fetch): Promise<Api | null> {
  const row = ok(await db.from('robot_key').select('token,renewed_at').maybeSingle<{ token: string; renewed_at: string }>())
  const first = process.env.INSTAGRAM_TOKEN
  const token = row?.token ?? first
  if (!token) return null
  const api = { get, token }
  if (!row || Date.now() - Date.parse(row.renewed_at) > 7 * 86400_000) {
    const next = await renew(api)
    if (next) {
      ok(await db.from('robot_key').upsert({ id: 1, token: next, renewed_at: now() }).select('id'))
      return { get, token: next }
    }
    // The stored key ran out and the owner has put a new one in the settings
    if (row && first && first !== row.token && !(await accountId(api).then(() => true, () => false))) return { get, token: first }
  }
  return api
}

/** Posts one waiting carousel. Once Instagram has been told to publish, it is never sent again by itself. */
export async function send(db: SupabaseClient, id: number, get: typeof fetch = fetch): Promise<string> {
  const api = await key(db, get)
  if (!api) return 'Instagram түлхүүр тавиагүй байна.'
  const p = await take(db, id, 'ready', 'posting')
  if (!p) return 'Энэ постыг аль хэдийн илгээж байна.'
  let told = false
  try {
    const user = await accountId(api)
    const container = await prepare(api, user, p.slides, captionOf(p))
    told = true
    const instagram_id = await publish(api, user, container)
    await put(db, p.id, { status: 'posted', instagram_id, posted_at: now(), error: '' })
    return ''
  } catch (e) {
    const error = said(e)
    console.error('instagram', p.id, error)
    // After `told` it may be public although the answer was lost: leave it for a person to look
    if (told) await put(db, p.id, { error: `${error} Instagram дээр гарсан эсэхийг шалгана уу.` })
    else await put(db, p.id, { status: p.tries + 1 < TRIES ? 'ready' : 'failed', tries: p.tries + 1, error })
    return error
  }
}

/** Korean daytime only */
export const awake = (t: Date) => { const h = (t.getUTCHours() + 9) % 24; return h >= 8 && h < 23 }

/** One visit from the clock: draw what is new, then post at most one. */
export async function tick(db: SupabaseClient, get: typeof fetch = fetch, at = new Date()) {
  const done = { made: 0, posted: 0, note: '' }
  ok(await db.from('robot').update({ last_run: at.toISOString() }).eq('id', 1).select('id'))
  const waiting = ok(await db.from('posts').select('id,status,touched_at,articles!inner(status,published_at)').in('status', ['new', 'making']).eq('articles.status', 'published').lte('articles.published_at', at.toISOString()).order('id').limit(3).returns<Pick<Post, 'id' | 'status'>[]>())
  for (const w of waiting) if (await make(db, w.id, w.status, get)) done.made++

  const robot = ok(await db.from('robot').select('instagram_on,per_day').single<{ instagram_on: boolean; per_day: number }>())
  if (!robot.instagram_on) return { ...done, note: 'instagram off' }
  if (!awake(at)) return { ...done, note: 'night' }
  const day = ok(await db.from('posts').select('posted_at').gte('posted_at', new Date(+at - 86400_000).toISOString()).order('posted_at', { ascending: false }).returns<{ posted_at: string }[]>())
  if (day.length >= robot.per_day) return { ...done, note: 'daily limit' }
  if (day[0] && +at - Date.parse(day[0].posted_at) < GAP) return { ...done, note: 'too soon' }
  const next = ok(await db.from('posts').select('id,articles!inner(status,published_at)').eq('status', 'ready').eq('articles.status', 'published').lte('articles.published_at', at.toISOString()).order('id').returns<{ id: number; articles: { published_at: string } }[]>())
  for (const n of next) {
    // Yesterday's news is not worth a post
    if (+at - Date.parse(n.articles.published_at) > FRESH) { await take(db, n.id, 'ready', 'skipped'); continue }
    done.note = await send(db, n.id, get)
    if (!done.note) done.posted++
    break
  }
  return done
}
