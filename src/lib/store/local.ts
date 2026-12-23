import 'server-only'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Article, ArticleCard } from '../types'
import type { PublicStore, StaffStore } from './contract'

const DIR = path.join(process.cwd(), '.data')
const FILE = path.join(DIR, 'articles.json')
export const UPLOAD_DIR = path.join(DIR, 'uploads')

async function read(): Promise<Article[]> {
  try {
    return JSON.parse(await readFile(FILE, 'utf8')) as Article[]
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw e
  }
}

let queue: Promise<unknown> = Promise.resolve()
function change<T>(fn: (rows: Article[]) => T): Promise<T> {
  const next = queue.then(async () => {
    const rows = await read()
    const out = fn(rows)
    await mkdir(DIR, { recursive: true })
    await writeFile(`${FILE}.tmp`, JSON.stringify(rows, null, 2))
    await rename(`${FILE}.tmp`, FILE)
    return out
  })
  queue = next.catch(() => {})
  return next
}

const card = ({ body: _body, ...rest }: Article): ArticleCard => rest
const isLive = (a: Article) =>
  a.status === 'published' && !!a.published_at && Date.parse(a.published_at) <= Date.now()
const newest = (a: Article, b: Article) =>
  Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at)
const has = (a: Article, q: string) =>
  `${a.title} ${a.summary} ${a.body}`.toLowerCase().includes(q.toLowerCase())

export const localPublic: PublicStore = {
  async list({ category, limit, offset = 0 }) {
    const rows = (await read()).filter((a) => isLive(a) && (!category || a.category === category))
    return rows.sort(newest).slice(offset, offset + limit).map(card)
  },
  async front() {
    const rows = (await read()).filter((a) => isLive(a) && a.front_rank !== null)
    return rows.sort((a, b) => a.front_rank! - b.front_rank!).map(card)
  },
  async get(id) {
    return (await read()).find((a) => a.id === id && isLive(a)) ?? null
  },
  async search(q, limit, offset) {
    const rows = (await read()).filter((a) => isLive(a) && has(a, q))
    return rows.sort(newest).slice(offset, offset + limit).map(card)
  },
}

export const localStaff: StaffStore = {
  async list({ status, q, limit }) {
    const rows = (await read()).filter((a) => (!status || a.status === status) && (!q || a.title.toLowerCase().includes(q.toLowerCase())))
    return rows.sort(newest).slice(0, limit).map(card)
  },
  async get(id) {
    return (await read()).find((a) => a.id === id) ?? null
  },
  save(input, id) {
    return change((rows) => {
      const now = new Date().toISOString()
      const old = id ? rows.find((a) => a.id === id) : undefined
      if (id && !old) throw new Error('not_found')
      if (old) {
        const edited = old.title !== input.title || old.summary !== input.summary || old.body !== input.body
        Object.assign(old, input, edited ? { updated_at: now } : {})
        return old.id
      }
      const nextId = Math.max(1000, ...rows.map((a) => a.id)) + 1
      rows.push({ ...input, id: nextId, front_rank: null, created_at: now, updated_at: now })
      return nextId
    })
  },
  remove(id) {
    return change((rows) => {
      const i = rows.findIndex((a) => a.id === id)
      if (i >= 0) rows.splice(i, 1)
    })
  },
  setFront(ids) {
    return change((rows) => {
      for (const a of rows) a.front_rank = ids.includes(a.id) ? ids.indexOf(a.id) + 1 : null
    })
  },
  async upload(bytes, type) {
    const name = `${randomUUID()}.${type.split('/')[1]}`
    await mkdir(UPLOAD_DIR, { recursive: true })
    await writeFile(path.join(UPLOAD_DIR, name), bytes)
    return `/local-media/${name}`
  },
}
