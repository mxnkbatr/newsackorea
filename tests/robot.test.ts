import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
vi.mock('@/lib/env', () => ({ supabaseEnv: { url: 'https://db.example', key: 'k' }, isLocalMode: false }))
import { accountId, prepare } from '@/lib/robot/instagram'
import { choose, download, type CommonsPage } from '@/lib/robot/photo'
import { awake, captionOf, make, send, tick } from '@/lib/robot/run'
import { balance, drawSlides, ems } from '@/lib/robot/slides'
import sharp from 'sharp'

const page = (title: string, licence: string, year = '2025', extra: Partial<NonNullable<CommonsPage['imageinfo']>[0]> = {}): CommonsPage => ({
  title, imageinfo: [{ width: 1500, height: 1800, mime: 'image/jpeg', url: `https://upload.wikimedia.org/${title}`, descriptionurl: 'https://commons.wikimedia.org/x', extmetadata: { LicenseShortName: { value: licence }, Artist: { value: '<a href="x">Kim</a>' }, DateTimeOriginal: { value: `${year}-01-02` } }, ...extra }],
})

describe('photos', () => {
  it('takes the newest photo with a licence that allows posters', () => {
    const p = choose([page('Ahn Yujin 1.jpg', 'CC BY 3.0', '2023'), page('Ahn Yujin 2.jpg', 'CC BY 4.0', '2025'), page('Ahn Yujin 3.jpg', 'CC BY-SA 4.0', '2026')], 'Ahn Yu-jin')
    expect(p?.url).toContain('Ahn Yujin 2.jpg')
    expect(p?.credit).toBe('Kim / Wikimedia Commons (CC BY 4.0), 2025년 자료사진, 편집')
  })
  it.each(['CC BY-SA 4.0', 'CC BY-NC 2.0', 'CC BY-ND 4.0', 'Fair use', '', 'KOGL Type 2'])('refuses licence %j', (l) => expect(choose([page('Jisoo.jpg', l)], 'Jisoo')).toBe(null))
  it('refuses other people, small, undated and unsigned photos', () => {
    expect(choose([page('Jennie.jpg', 'CC BY 4.0')], 'Jisoo')).toBe(null)
    expect(choose([page('Jisoo.jpg', 'CC BY 4.0', '2025', { width: 500 })], 'Jisoo')).toBe(null)
    expect(choose([page('Jisoo.jpg', 'CC BY 4.0', '')], 'Jisoo')).toBe(null)
    expect(choose([page('Jisoo.jpg', 'CC BY 4.0', '2019')], 'Jisoo')).toBe(null)
    expect(choose([page('Jisoo.jpg', 'CC BY 4.0', '2025', { extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, DateTimeOriginal: { value: '2025' } } })], 'Jisoo')).toBe(null)
  })
  it('downloads from the named host only', async () => {
    await expect(download('https://evil.example/a.jpg', ['upload.wikimedia.org'])).rejects.toThrow('not allowed')
  })
})

describe('slides', () => {
  it('splits lines evenly and never inside a word', () => {
    expect(balance('일산 킨텍스에서 총 44팀이 무대에 오른다', 2).join(' ')).toBe('일산 킨텍스에서 총 44팀이 무대에 오른다')
    const [a, b] = balance('가나 다라 마바 사아', 2)
    expect(ems(a)).toBeCloseTo(ems(b))
  })
  it('draws square jpegs, with and without a photo', async () => {
    const w = { hook: '이강인', big: '2', unit: '년 연속', facts: ['하나', ' '], source: 'KFA', tag: '스포츠', credit: 'Kim' }
    const photo = await sharp({ create: { width: 900, height: 1400, channels: 3, background: '#357' } }).jpeg().toBuffer()
    for (const slides of [await drawSlides(w), await drawSlides(w, photo)]) {
      expect(slides).toHaveLength(3)
      for (const s of slides) expect(await sharp(s).metadata()).toMatchObject({ width: 1080, height: 1080, format: 'jpeg' })
    }
  })
})

/** A tiny stand-in for the database: enough of the query language for these paths. */
function fakeDb(tables: Record<string, Record<string, unknown>[]>) {
  const from = (t: string) => {
    let rows = tables[t], patch: Record<string, unknown> | null = null, one = false
    const val = (r: Record<string, unknown>, k: string) => k.split('.').reduce<unknown>((v, x) => (v as Record<string, unknown>)?.[x], r)
    const q: Record<string, unknown> = {}
    const keep = (f: (r: Record<string, unknown>) => boolean) => ((rows = rows.filter(f)), q)
    Object.assign(q, {
      select: () => q, order: () => q, returns: () => q, limit: (n: number) => ((rows = rows.slice(0, n)), q),
      update: (p: Record<string, unknown>) => ((patch = p), q), upsert: (p: Record<string, unknown>) => ((tables[t] = [p]), (rows = [p]), q),
      eq: (k: string, v: unknown) => keep((r) => val(r, k) === v), in: (k: string, v: unknown[]) => keep((r) => v.includes(val(r, k))),
      lt: (k: string, v: string) => keep((r) => String(val(r, k)) < v), lte: (k: string, v: string) => keep((r) => String(val(r, k)) <= v),
      gte: (k: string, v: string) => keep((r) => val(r, k) != null && String(val(r, k)) >= v),
      single: () => ((one = true), q), maybeSingle: () => ((one = true), q),
      then: (ok: (v: unknown) => void) => { if (patch) for (const r of rows) Object.assign(r, patch); ok({ data: one ? (rows[0] ?? null) : rows, error: null }) },
    })
    return q
  }
  const saved: string[] = []
  const storage = { from: () => ({ upload: async (name: string) => (saved.push(name), { data: {}, error: null }), getPublicUrl: (name: string) => ({ data: { publicUrl: `https://db.example/${name}` } }) }) }
  return { from, storage, saved } as never
}
const NOW = new Date('2026-12-23T03:00:00Z')
const post = (id: number, extra = {}) => ({ id, status: 'ready', hook: 'h', caption: 'c', source: 's', credit: '', slides: ['https://db/1.jpg', 'https://db/2.jpg'], tries: 0, posted_at: null, articles: { status: 'published', published_at: '2026-12-23T01:00:00Z' }, ...extra })
const state = (posts: Record<string, unknown>[], on = true) => ({ posts, robot: [{ id: 1, instagram_on: on, per_day: 4 }], robot_key: [{ id: 1, token: 'T', renewed_at: new Date().toISOString() }] })

/** Instagram that records what it was told */
function fakeInstagram(opts: { username?: string; publish?: () => Response } = {}) {
  const calls: { url: string; body?: Record<string, string> }[] = []
  const get = (async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined })
    if (url.includes('/me?')) return Response.json({ user_id: 'U', username: opts.username ?? 'newsackorea' })
    if (url.includes('status_code')) return Response.json({ status_code: 'FINISHED' })
    if (url.endsWith('/media_publish')) return opts.publish?.() ?? Response.json({ id: 'M' })
    return Response.json({ id: `C${calls.length}` })
  }) as typeof fetch
  return { get, calls, published: () => calls.filter((c) => c.url.endsWith('/media_publish')).length }
}

describe('Instagram', () => {
  it('sends a carousel in order, with the caption on the whole', async () => {
    const ig = fakeInstagram()
    await prepare({ get: ig.get, token: 'T' }, 'U', ['a', 'b'], 'words')
    const sent = ig.calls.filter((c) => c.body).map((c) => c.body!)
    expect(sent[0]).toEqual({ image_url: 'a', is_carousel_item: 'true' })
    expect(sent[2]).toEqual({ media_type: 'CAROUSEL', children: 'C1,C2', caption: 'words' })
  })
  it('refuses a key for any other account, newsac.mn included', async () => {
    await expect(accountId({ get: fakeInstagram({ username: 'newsac.mn' }).get, token: 'T' })).rejects.toThrow('newsackorea')
    const s = state([post(1)]), ig = fakeInstagram({ username: 'newsac.mn' })
    await send(fakeDb(s), 1, ig.get)
    expect(ig.published()).toBe(0)
  })
  it('does nothing while switched off, at night, after a recent post or at the daily limit', async () => {
    const recent = post(9, { status: 'posted', posted_at: '2026-12-23T02:00:00Z' })
    const older = [1, 2, 3, 4].map((n) => post(10 + n, { status: 'posted', posted_at: '2026-12-22T20:00:00Z' }))
    for (const [s, at, note] of [[state([post(1)], false), NOW, 'instagram off'], [state([post(1)]), new Date('2026-12-23T17:00:00Z'), 'night'], [state([recent, post(1)]), NOW, 'too soon'], [state([...older, post(1)]), NOW, 'daily limit']] as const) {
      const ig = fakeInstagram()
      expect((await tick(fakeDb(s), ig.get, at)).note).toBe(note)
      expect(ig.calls).toHaveLength(0)
    }
  })
  it('posts one, skips stale news, leaves drafts alone', async () => {
    const s = state([post(1, { articles: { status: 'published', published_at: '2026-12-20T00:00:00Z' } }), post(2, { articles: { status: 'draft', published_at: null } }), post(3), post(4)])
    const ig = fakeInstagram()
    expect(await tick(fakeDb(s), ig.get, NOW)).toMatchObject({ posted: 1 })
    expect(s.posts.map((p) => p.status)).toEqual(['skipped', 'ready', 'posted', 'ready'])
    expect(ig.published()).toBe(1)
  })
  it('never publishes twice when the answer to publishing is lost', async () => {
    const s = state([post(1)]), ig = fakeInstagram({ publish: () => { throw new Error('timeout') } })
    await tick(fakeDb(s), ig.get, NOW)
    await tick(fakeDb(s), ig.get, NOW)
    expect(ig.published()).toBe(1)
    expect(s.posts[0]).toMatchObject({ status: 'posting' })
  })
})

it('keeps sources and photo credit in the caption', () => {
  expect(captionOf({ caption: '글', hook: 'h', source: 'SBS', credit: 'Kim' })).toBe('글\n\n출처: SBS\n\n사진: Kim')
  expect([awake(new Date('2026-12-22T22:59:00Z')), awake(new Date('2026-12-22T23:00:00Z')), awake(new Date('2026-12-23T14:00:00Z'))]).toEqual([false, true, false])
})

describe('making a post', () => {
  const setup = (cover_url = '') => ({ posts: [post(1, { status: 'new', article_id: 7, big: '2', unit: '년', facts: ['하나'], person: 'Jisoo', slides: [] })], articles: [{ id: 7, title: 't', category: 'kpop', cover_url, cover_caption: '', status: 'published', published_at: '2026-12-23T01:00:00Z' }] }) as Record<string, Record<string, unknown>[]>
  const wiki = (found: boolean) => (async (url: string) => {
    if (url.includes('upload.wikimedia.org')) return new Response(new Uint8Array(await sharp({ create: { width: 1000, height: 1300, channels: 3, background: '#357' } }).jpeg().toBuffer()))
    if (url.includes('generator=search') && found) return Response.json({ query: { pages: [page('Jisoo.jpg', 'CC BY 4.0')] } })
    return Response.json({})
  }) as typeof fetch
  it('finds the photo, gives it to the story with its credit, and stores the slides', async () => {
    const s = setup()
    expect(await make(fakeDb(s), 1, 'new', wiki(true))).toBe(true)
    expect(s.posts[0]).toMatchObject({ status: 'ready', credit: expect.stringContaining('CC BY 4.0') })
    expect(s.posts[0].slides).toHaveLength(3)
    expect(s.articles[0].cover_caption).toContain('Kim / Wikimedia Commons')
  })
  it('makes a number poster when there is no photo we may use', async () => {
    const s = setup()
    expect(await make(fakeDb(s), 1, 'new', wiki(false))).toBe(true)
    expect(s.posts[0]).toMatchObject({ status: 'ready', credit: '' })
    expect(s.articles[0].cover_url).toBe('')
  })
  it('tries again after a fault, then gives up and says why', async () => {
    const s = setup(), db = fakeDb(s)
    const broken = (async (url: string) => { if (url.includes('upload')) throw new Error('offline'); return wiki(true)(url) }) as typeof fetch
    for (const status of ['new', 'new', 'failed']) { await make(db, 1, 'new', broken); expect(s.posts[0]).toMatchObject({ status, error: 'offline' }) }
  })
})
