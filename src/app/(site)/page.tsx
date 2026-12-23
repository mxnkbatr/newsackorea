import Link from 'next/link'
import { Featured } from '@/components/Featured'
import { Motes } from '@/components/Motes'
import { Card, Over, Photo, Row } from '@/components/Story'
import { isSafeImage } from '@/lib/body'
import { CATEGORIES, FRONT_SIZE, SITE, categoryLabel } from '@/lib/config'
import { store } from '@/lib/store'
import { date } from '@/lib/time'

export const revalidate = 60
const DAY = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long' })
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
    store.list({ limit: 12 }),
    ...CATEGORIES.map((c) => store.list({ category: c.slug, limit: 4 + FRONT_SIZE })),
  ])
  if (!latest.length) {
    return (
      <div className="wrap empty">
        <h1>{SITE.name}</h1>
        <p>곧 첫 기사로 찾아뵙겠습니다.</p>
      </div>
    )
  }

  const today = new Date()
  // Editors' picks first; the newest stories fill any slots they left open
  const hot = [...picked, ...latest.filter((a) => !picked.some((p) => p.id === a.id))].slice(0, FRONT_SIZE)
  const fresh = latest.filter((a) => !hot.some((h) => h.id === a.id)).slice(0, 5)
  // Desktop: two sections side by side, then one across the page, and so on; never half a row
  // Stories already at the top go to the back of their section, so the page does not repeat itself
  const isHot = (a: { id: number }) => hot.some((h) => h.id === a.id)
  const sections = CATEGORIES.map((c, i) => ({ ...c, stories: [...bySection[i].filter((a) => !isHot(a)), ...bySection[i].filter(isHot)].slice(0, 4) })).filter((s) => s.stories.length)
  const wide = (i: number) => i % 3 === 2 || (i % 3 === 0 && i === sections.length - 1)

  return (
    <>
      <h1 className="sr">{SITE.name}</h1>

      <div className="wrap phone-top">
        <Link href="/search" className="find">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></svg>
          기사 검색
        </Link>
        <Featured slides={hot.map((a) => ({ id: a.id, title: a.title, cover: isSafeImage(a.cover_url) ? a.cover_url : '', label: categoryLabel(a.category), time: date(a.published_at!) }))} />
        <nav className="rings" aria-label="섹션별 최신">
          {sections.map((s) => (
            <Link key={s.slug} href={`/section/${s.slug}`}><span className="ring"><Photo story={s.stories[0]} sizes="72px" /></span>{s.label}</Link>
          ))}
        </nav>
      </div>

      {/* Desktop: the name of the beat in one line, then straight into the news */}
      <section className="wrap hot" aria-label="주요 뉴스">
        <Motes />
        <div className="masthead">
          <p>연예. K-POP. 힙합.</p>
          <time dateTime={new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(today)}>{DAY.format(today)}</time>
        </div>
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

      <div className="wrap sections">
        {sections.map((s, i) => (
          <section key={s.slug} className={wide(i) ? 'block wide' : 'block'}>
            <Head title={s.label} href={`/section/${s.slug}`} />
            <div className="rail">{s.stories.map((a) => <Card key={a.id} story={a} />)}</div>
          </section>
        ))}
      </div>
    </>
  )
}
