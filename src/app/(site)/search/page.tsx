import type { Metadata } from 'next'
import { Pager } from '@/components/Pager'
import { Card } from '@/components/Story'
import { PAGE_SIZE } from '@/lib/config'
import { store } from '@/lib/store'

export const metadata: Metadata = { title: '검색', robots: { index: false } }

type Props = { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }

export default async function Search({ searchParams }: Props) {
  const sp = await searchParams
  const q = (typeof sp.q === 'string' ? sp.q : '').trim().slice(0, 80)
  const page = Math.min(Math.max(Math.trunc(Number(sp.page)) || 1, 1), 500)
  const rows = q ? await store.search(q, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE) : []
  // Nothing searched or nothing found: offer the newest stories instead of an empty page
  const latest = rows.length || page > 1 ? [] : await store.list({ limit: 6 })
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>검색</h1>
          <form className="search" action="/search" role="search">
            <label className="sr" htmlFor="q">검색어</label>
            <input id="q" name="q" type="search" defaultValue={q} maxLength={80} required placeholder="제목이나 내용으로 찾기" />
            <button>검색</button>
          </form>
        </div>
      </div>
      <div className="wrap list">
        {q && !rows.length && <p className="note">‘{q}’에 대한 기사를 찾지 못했습니다. 더 짧은 단어로 검색해 보세요.</p>}
        {rows.length > 0 && <div className="cards">{rows.slice(0, PAGE_SIZE).map((a) => <Card key={a.id} story={a} summary as="h2" />)}</div>}
        {latest.length > 0 && (
          <section aria-labelledby="latest">
            <div className="head"><h2 id="latest">최신 뉴스</h2></div>
            <div className="cards">{latest.map((a) => <Card key={a.id} story={a} summary />)}</div>
          </section>
        )}
        <Pager page={page} more={rows.length > PAGE_SIZE} href={(n) => `/search?q=${encodeURIComponent(q)}&page=${n}`} />
      </div>
    </>
  )
}
