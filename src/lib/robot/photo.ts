/**
 * Finds a photo we are allowed to use. Wikimedia Commons only, and only licences that let a news site
 * crop it and put words on it: public domain, CC0, CC BY, KOGL type 1. Never SA, NC or ND.
 */
const API = 'https://commons.wikimedia.org/w/api.php'
const AGENT = { 'User-Agent': 'NewsPhotoFinder/1.0' }
const FREE = /^(cc0( 1\.0)?|public domain|pd|cc[ -]by[ -]\d(\.\d)?( [a-z]{2,3})?|kogl type 1)$/i
const NOT_A_PORTRAIT = /logo|signature|autograph|wordmark|album|poster|drawing|fan ?art|cosplay|wax|mural|statue|banner|billboard/i

type Meta = Record<string, { value?: string } | undefined>
export type CommonsPage = {
  title: string
  imageinfo?: { width: number; height: number; mime: string; url: string; thumburl?: string; descriptionurl: string; extmetadata?: Meta }[]
}
export type Photo = { url: string; page: string; credit: string }

const plain = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&(#\d+|\w+);/g, ' ').replace(/\s+/g, ' ').trim()
/** "Ahn Yu-jin", "Ahn Yujin" and "ahn_yu jin" are the same person */
const flat = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\s_\-.'’]/g, '')

/** Newest usable photo that names the person, or null: no photo is better than somebody else's. */
export function choose(pages: CommonsPage[], person: string, category = person): Photo | null {
  const who = [flat(person), flat(category)]
  // People change; an old photo looks like a mistake beside today's news
  const oldest = new Date().getFullYear() - 4
  const found = pages.flatMap((p) => {
    const i = p.imageinfo?.[0]
    const m = i?.extmetadata
    if (!i || !m || who[0].length < 3) return []
    const licence = plain(m.LicenseShortName?.value)
    const about = `${p.title} ${plain(m.Categories?.value)}`
    const year = Number(/\b(20\d\d)\b/.exec(plain(m.DateTimeOriginal?.value))?.[1] ?? 0)
    const artist = plain(m.Artist?.value).slice(0, 60)
    if (!FREE.test(licence) || !/^image\/(jpeg|png)$/.test(i.mime) || Math.min(i.width, i.height) < 800) return []
    if (!who.some((n) => flat(about).includes(n)) || NOT_A_PORTRAIT.test(p.title) || year < oldest || (!artist && /by/i.test(licence))) return []
    return [{ year, area: i.width * i.height, photo: { url: i.thumburl ?? i.url, page: i.descriptionurl, credit: `${artist || '퍼블릭 도메인'} / Wikimedia Commons (${licence}), ${year}년 자료사진, 편집` } }]
  })
  found.sort((a, b) => b.year - a.year || b.area - a.area)
  return found[0]?.photo ?? null
}

const INFO = { prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1920' }
type Answer = { error?: { code: string }; query?: { pages?: CommonsPage[]; categorymembers?: { title: string }[] }; search?: { id: string }[]; claims?: { P373?: { mainsnak: { datavalue?: { value: string } } }[] } }

async function ask(api: string, params: Record<string, string>, get: typeof fetch): Promise<Answer> {
  for (let n = 0; ; n++) {
    const r = await get(`${api}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`, { headers: AGENT, signal: AbortSignal.timeout(20_000) })
    const j = (await r.json().catch(() => ({ error: { code: String(r.status) } }))) as Answer
    if (r.ok && !j.error) return j
    if (n === 2) throw new Error(`Wikimedia: ${j.error?.code ?? r.status}`)
    // Wikimedia says how long to stay away; not listening gets the site blocked
    const wait = Math.min(Number(r.headers.get('retry-after')) || 4 * (n + 1), 20)
    await new Promise((ok) => setTimeout(ok, wait * 1000))
  }
}

/** Wikidata knows which Commons category is this person's, however the name is spelled. */
async function fromCategory(person: string, get: typeof fetch): Promise<Photo | null> {
  const wd = 'https://www.wikidata.org/w/api.php'
  const id = (await ask(wd, { action: 'wbsearchentities', search: person, language: 'en', type: 'item', limit: '1' }, get)).search?.[0]?.id
  const name = id && (await ask(wd, { action: 'wbgetclaims', entity: id, property: 'P373' }, get)).claims?.P373?.[0]?.mainsnak.datavalue?.value
  if (!name) return null
  const files = async (category: string) =>
    (await ask(API, { action: 'query', generator: 'categorymembers', gcmtitle: category, gcmtype: 'file', gcmlimit: '50', gcmsort: 'timestamp', gcmdir: 'desc', ...INFO }, get)).query?.pages ?? []
  const subs = (await ask(API, { action: 'query', list: 'categorymembers', cmtitle: `Category:${name}`, cmtype: 'subcat', cmlimit: '100' }, get)).query?.categorymembers ?? []
  // "… in 2025", "2026 …": the newest years first
  const dated = subs.flatMap((c) => { const y = /\b20\d\d\b/.exec(c.title); return y ? [{ y: Number(y[0]), title: c.title }] : [] }).sort((a, b) => b.y - a.y).slice(0, 3)
  for (const c of dated) { const p = choose(await files(c.title), person, name); if (p) return p }
  return choose(await files(`Category:${name}`), person, name)
}

export async function findPhoto(person: string, get: typeof fetch = fetch): Promise<Photo | null> {
  const own = await fromCategory(person, get)
  if (own) return own
  const found = await ask(API, { action: 'query', generator: 'search', gsrnamespace: '6', gsrlimit: '50', gsrsearch: `"${person.replace(/["\\]/g, '')}" filetype:bitmap`, ...INFO }, get)
  return choose(found.query?.pages ?? [], person)
}

export async function download(url: string, hosts: string[], get: typeof fetch = fetch): Promise<Buffer> {
  if (!hosts.includes(new URL(url).host)) throw new Error('photo host not allowed')
  const r = await get(url, { headers: AGENT, redirect: 'error', signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`photo ${r.status}`)
  const b = Buffer.from(await r.arrayBuffer())
  if (b.length > 30_000_000) throw new Error('photo too big')
  return b
}
