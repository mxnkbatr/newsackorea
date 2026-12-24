import Link from 'next/link'
import { Featured } from '@/components/Featured'
import { Mark } from '@/components/Mark'
import { Motes } from '@/components/Motes'
import { Pull } from '@/components/Pull'
import { Rings } from '@/components/Rings'
import { Card, Over, Row } from '@/components/Story'
import { isSafeImage } from '@/lib/body'
import { CATEGORIES, FRONT_SIZE, SITE, categoryLabel } from '@/lib/config'
import { store } from '@/lib/store'
import { date } from '@/lib/time'

export const revalidate = 60
const ROW = 4
/** Phones have no stage, so they get one empty pixel instead of the picture */
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
export const metadata = { alternates: { canonical: '/' } }

const Head = ({ title, href }: { title: string; href: string }) => (
  <div className="head">
    <h2>{title}</h2>
    <Link href={href} aria-label={`${title} 모두 보기`}>모두 보기</Link>
  </div>
)

export default async function Home() {
  const [picked, latest, ...bySection] = await Promise.all([
    store.front(),
    store.list({ limit: 36 }),
    ...CATEGORIES.map((c) => store.list({ category: c.slug, limit: ROW + FRONT_SIZE + 5 })),
  ])
  if (!latest.length) {
    return (
      <div className="wrap empty">
        <h1>{SITE.name}</h1>
        <p>곧 첫 기사로 찾아뵙겠습니다.</p>
      </div>
    )
  }

  // Editors' picks first; the newest stories fill any slots they left open, those with a photo before the rest
  const pictured = (a: { cover_url: string }) => isSafeImage(a.cover_url)
  const others = latest.filter((a) => !picked.some((p) => p.id === a.id))
  const hot = [...picked, ...others.filter(pictured), ...others.filter((a) => !pictured(a))].slice(0, FRONT_SIZE)
  const used = new Set(hot.map((a) => a.id))
  const unused = (rows: typeof latest, n: number) => {
    const next = rows.filter((a) => !used.has(a.id)).slice(0, n)
    for (const a of next) used.add(a.id)
    return next
  }
  const fresh = unused(latest, 5)
  // Every row is full and no story appears twice: a section gets its own row once it has four more stories to show
  const sections = CATEGORIES.map((c, i) => ({ ...c, stories: bySection[i].filter((a) => !used.has(a.id)).length >= ROW ? unused(bySection[i], ROW) : [] })).filter((s) => s.stories.length)
  const left = latest.filter((a) => !used.has(a.id))
  const more = left.slice(0, Math.min(2 * ROW, left.length - (left.length % ROW)))
  // Stories are full-screen photos, so only sections that have one get a ring
  const rings = CATEGORIES.map((c, i) => ({ slug: c.slug, label: c.label, slides: bySection[i].filter(pictured).slice(0, 5).map((a) => ({ id: a.id, title: a.title, cover: a.cover_url })) })).filter((g) => g.slides.length)

  return (
    <>
      <h1 className="sr">{SITE.name}</h1>

      <Pull />
      <div className="wrap phone-top">
        <Link href="/search" className="find">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></svg>
          기사 검색
        </Link>
        <Featured slides={hot.map((a) => ({ id: a.id, title: a.title, cover: isSafeImage(a.cover_url) ? a.cover_url : '', label: categoryLabel(a.category), time: date(a.published_at!) }))} />
        {rings.length > 0 && <Rings groups={rings} />}
      </div>

      {/* newsac.mn's stage, desktop only */}
      <section className="stage" aria-label="Newsac Korea">
        <picture>
          <source media="(max-width: 760px)" srcSet={NOTHING} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/stage.webp" alt="" width={1400} height={933} fetchPriority="high" />
        </picture>
        <Motes />
        <div className="wrap">
          <p>연예.<br />K-POP.<br />힙합.</p>
          <Link href="/section/latest">뉴스 보기</Link>
        </div>
      </section>

      <section className="wrap block hot">
        <Head title="주요 뉴스" href="/section/latest" />
        <div className="hot-grid" data-n={hot.length}>
          {hot.map((a, i) => <Over key={a.id} story={a} summary={i === 0} sizes={i ? '(min-width: 1600px) 580px, 500px' : '(min-width: 1600px) 930px, 820px'} />)}
        </div>
      </section>

      {fresh.length > 0 && (
        <section className="wrap block">
          <Head title="최신 뉴스" href="/section/latest" />
          <div className="fresh" data-n={fresh.length}>
            {/* Big on desktop, the first of five even rows on a phone */}
            <Over story={fresh[0]} sizes="500px" />
            {fresh.map((a) => <Row key={a.id} story={a} />)}
          </div>
        </section>
      )}

      {sections.map((s) => (
        <section key={s.slug} className="wrap block">
          <Head title={s.label} href={`/section/${s.slug}`} />
          <div className="rail">{s.stories.map((a) => <Card key={a.id} story={a} />)}</div>
        </section>
      ))}
      {more.length > 0 && (
        <section className="wrap block">
          <Head title="더 많은 뉴스" href="/section/latest" />
          <div className="rail">{more.map((a) => <Card key={a.id} story={a} />)}</div>
        </section>
      )}

      <section className="wrap block">
        <Link href="/contact" className="partner">
          <span className="logo"><Mark className="mark" /></span>
          <span><b>함께 만들어요</b><small>행사, 콘텐츠, 브랜드 협업을 제안해 주세요.</small></span>
          <em>문의하기</em>
        </Link>
      </section>
    </>
  )
}
