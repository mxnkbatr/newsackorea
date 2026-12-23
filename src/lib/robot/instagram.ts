import 'server-only'

const HOST = 'https://graph.instagram.com'
/** Posts can only ever go to this account, whatever key is configured: newsac.mn has its own. */
export const ACCOUNT = 'newsackorea'

export type Api = { get: typeof fetch; token: string; wait?: (ms: number) => Promise<void> }

async function call<T>(api: Api, path: string, body?: Record<string, string>): Promise<T> {
  const r = await api.get(`${HOST}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${api.token}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
  const j = (await r.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number } }
  // Only the message: the request itself carries the key
  if (!r.ok || j.error) throw new Error(`Instagram ${j.error?.code ?? r.status}: ${j.error?.message ?? 'no answer'}`.slice(0, 300))
  return j
}

export async function accountId(api: Api): Promise<string> {
  const me = await call<{ user_id?: string; username?: string }>(api, 'me?fields=user_id,username')
  if (me.username !== ACCOUNT || !me.user_id) throw new Error(`Instagram түлхүүр @${ACCOUNT} аккаунтынх биш байна.`)
  return me.user_id
}

async function ready(api: Api, id: string) {
  const wait = api.wait ?? ((ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)))
  for (let n = 0; n < 20; n++) {
    const { status_code } = await call<{ status_code: string }>(api, `${id}?fields=status_code`)
    if (status_code === 'FINISHED') return
    if (status_code !== 'IN_PROGRESS') throw new Error(`Instagram зургийг хүлээж авсангүй (${status_code}).`)
    await wait(3000)
  }
  throw new Error('Instagram зургийг хэт удаан боловсруулж байна.')
}

/** Everything up to, not including, the moment it becomes public. Safe to repeat. */
export async function prepare(api: Api, user: string, slides: string[], caption: string): Promise<string> {
  const one = slides.length === 1
  const items: string[] = []
  for (const image_url of slides) {
    const { id } = await call<{ id: string }>(api, `${user}/media`, one ? { image_url, caption } : { image_url, is_carousel_item: 'true' })
    items.push(id)
  }
  for (const id of items) await ready(api, id)
  if (one) return items[0]
  const { id } = await call<{ id: string }>(api, `${user}/media`, { media_type: 'CAROUSEL', children: items.join(','), caption })
  await ready(api, id)
  return id
}

export const publish = async (api: Api, user: string, creation_id: string) => (await call<{ id: string }>(api, `${user}/media_publish`, { creation_id })).id

/** Keys last 60 days; a renewed one starts over. Null when it can't be renewed yet. */
export async function renew(api: Api): Promise<string | null> {
  const r = await api.get(`${HOST}/refresh_access_token?${new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: api.token })}`, { signal: AbortSignal.timeout(20_000) }).catch(() => null)
  if (!r?.ok) return null
  return ((await r.json().catch(() => ({}))) as { access_token?: string }).access_token ?? null
}
