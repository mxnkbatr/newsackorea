import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Body } from '@/components/Body'
import { Seen } from '@/components/Seen'
import { Share } from '@/components/Share'
import { Row } from '@/components/Story'
import { SITE, categoryLabel } from '@/lib/config'
import { isSafeImage } from '@/lib/body'
import { store } from '@/lib/store'
import { stamp } from '@/lib/time'

export const revalidate = 60
export const generateStaticParams = () => []

type Props = { params: Promise<{ id: string }> }

const load = cache(async (id: string) => {
  const story = /^[1-9]\d{0,14}$/.test(id) ? await store.get(Number(id)) : null
  return story ?? notFound()
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await load((await params).id)
  const images = isSafeImage(a.cover_url) ? [a.cover_url] : ['/icon-512.png']
  return {
    title: a.title,
    description: a.summary || undefined,
    alternates: { canonical: `/news/${a.id}` },
    openGraph: { type: 'article', siteName: SITE.name, locale: 'ko_KR', title: a.title, description: a.summary, url: `/news/${a.id}`, images, publishedTime: a.published_at!, modifiedTime: a.updated_at, section: categoryLabel(a.category) },
  }
}

export default async function Story({ params }: Props) {
  const a = await load((await params).id)
  const cover = isSafeImage(a.cover_url) ? a.cover_url : ''
  const [same, latest] = await Promise.all([store.list({ category: a.category, limit: 5 }), store.list({ limit: 9 })])
  // Same section first, then the newest from the rest, so the list is never a lone card
  const near = same.filter((x) => x.id !== a.id)
  const others = [...near, ...latest.filter((x) => x.id !== a.id && !near.some((n) => n.id === x.id))].slice(0, 4)
  const edited = Date.parse(a.updated_at) - Date.parse(a.published_at!) > 60_000
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: a.title,
    description: a.summary || undefined,
    image: cover ? [new URL(cover, SITE.url).href] : undefined,
    datePublished: a.published_at,
    dateModified: edited ? a.updated_at : a.published_at,
    author: a.author ? { '@type': 'Person', name: a.author } : { '@type': 'Organization', name: SITE.name },
    publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: `${SITE.url}/icon-512.png` } },
    mainEntityOfPage: `${SITE.url}/news/${a.id}`,
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <Seen id={a.id} title={a.title} label={categoryLabel(a.category)} cover={cover} />
      <article className="story" data-cover={cover ? '' : undefined}>
        <header>
          {cover && <span className="photo"><Image src={cover} alt={a.cover_caption} fill sizes="(max-width: 760px) 150vw, 100vw" preload /></span>}
          <div className="col">
            <p className="kicker"><Link href={`/section/${a.category}`}>{categoryLabel(a.category)}</Link><time dateTime={a.published_at!}>{stamp(a.published_at!)}</time></p>
            <h1>{a.title}</h1>
          </div>
        </header>
        <div className="text">
          {a.summary && <p className="stand">{a.summary}</p>}
          <Body text={a.body} />
          <footer className="end">
            <p>
              {a.author && <b>{a.author}</b>}
              <span>입력 <time dateTime={a.published_at!}>{stamp(a.published_at!)}</time></span>
              {edited && <span>수정 <time dateTime={a.updated_at}>{stamp(a.updated_at)}</time></span>}
            </p>
            {cover && a.cover_caption && <p>사진: {a.cover_caption}</p>}
            <p>© {SITE.name}. 무단 전재 및 재배포를 금합니다.</p>
          </footer>
          <Share title={a.title} />
          {others.length > 0 && (
            <aside className="others" aria-labelledby="others-title">
              <div className="head"><h2 id="others-title">다른 뉴스</h2><Link href="/section/latest" aria-label="다른 뉴스 모두 보기">모두 보기</Link></div>
              {others.map((x) => <Row key={x.id} story={x} summary />)}
            </aside>
          )}
        </div>
      </article>
    </>
  )
}
