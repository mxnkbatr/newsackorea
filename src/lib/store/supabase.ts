import 'server-only'
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Article, ArticleCard } from '../types'
import type { PublicStore, StaffStore } from './contract'

const CARD =
  'id,title,summary,category,cover_url,cover_caption,author,status,published_at,front_rank,created_at,updated_at'

function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(`database: ${r.error.message}`)
  return r.data as T
}

const live = () => new Date().toISOString()

/** Row security already hides drafts; the filters keep a signed-in editor's view the same as a reader's. */
export const supabasePublic = (db: SupabaseClient): PublicStore => ({
  async list({ category, limit, offset = 0 }) {
    let q = db.from('articles').select(CARD).eq('status', 'published').lte('published_at', live())
    if (category) q = q.eq('category', category)
    return ok(await q.order('published_at', { ascending: false }).range(offset, offset + limit - 1).returns<ArticleCard[]>())
  },
  async front() {
    const q = db.from('articles').select(CARD).eq('status', 'published').lte('published_at', live())
    return ok(await q.not('front_rank', 'is', null).order('front_rank').returns<ArticleCard[]>())
  },
  async get(id) {
    const q = db.from('articles').select('*').eq('id', id).eq('status', 'published').lte('published_at', live())
    return ok<Article | null>(await q.maybeSingle<Article>())
  },
  async search(q, limit, offset) {
    return ok(await db.rpc('search_articles', { q, lim: limit, off: offset }).select(CARD).returns<ArticleCard[]>()) as ArticleCard[]
  },
})

export const supabaseStaff = (db: SupabaseClient): StaffStore => ({
  async list({ status, q, limit }) {
    let r = db.from('articles').select(CARD)
    if (status) r = r.eq('status', status)
    if (q) r = r.ilike('title', `%${q.replace(/[\\%_]/g, '\\$&')}%`)
    return ok(await r.order('published_at', { ascending: false, nullsFirst: true }).order('id', { ascending: false }).limit(limit).returns<ArticleCard[]>())
  },
  async get(id) {
    return ok<Article | null>(await db.from('articles').select('*').eq('id', id).maybeSingle<Article>())
  },
  async save(input, id) {
    const t = db.from('articles')
    const r = id ? t.update(input).eq('id', id) : t.insert(input)
    // .single() turns "no row changed" (deleted meanwhile, or no permission) into an error
    return ok(await r.select('id').single<{ id: number }>()).id
  },
  async remove(id) {
    ok(await db.from('articles').delete().eq('id', id).select('id').single())
  },
  async setFront(ids) {
    ok(await db.rpc('set_front', { ids }))
  },
  async upload(bytes, type) {
    const name = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${type.split('/')[1]}`
    ok(await db.storage.from('media').upload(name, bytes, { contentType: type, cacheControl: '31536000' }))
    return db.storage.from('media').getPublicUrl(name).data.publicUrl
  },
})
