import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Pager } from '@/components/Pager'
import { Tabs } from '@/components/SectionNav'
import { Card } from '@/components/Story'
import { CATEGORIES, PAGE_SIZE, categoryLabel, isCategory } from '@/lib/config'
import { store } from '@/lib/store'

export const revalidate = 60
export const generateStaticParams = () => []

type Props = { params: Promise<{ slug: string; page?: string[] }> }

async function read(params: Props['params']) {
  const { slug, page } = await params
  const raw = page?.[0]
  // One address per page: /2 upward; page 1 is the bare section
  if ((slug !== 'latest' && !isCategory(slug)) || (page && (page.length > 1 || !/^[1-9]\d{0,3}$/.test(raw!) || raw === '1'))) notFound()
  return { slug, page: raw ? Number(raw) : 1, label: slug === 'latest' ? '최신 뉴스' : categoryLabel(slug) }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page, label } = await read(params)
  return { title: page > 1 ? `${label} ${page}페이지` : label, alternates: { canonical: `/section/${slug}${page > 1 ? `/${page}` : ''}` } }
}

export default async function Section({ params }: Props) {
  const { slug, page, label } = await read(params)
  const rows = await store.list({ category: slug === 'latest' ? undefined : slug, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE })
  if (page > 1 && !rows.length) notFound()
  const href = (n: number) => `/section/${slug}${n > 1 ? `/${n}` : ''}`
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>{label}</h1>
          <p>{slug === 'latest' ? 'K-드라마부터 몽골까지, 가장 새로운 소식' : CATEGORIES.find((c) => c.slug === slug)!.about}</p>
        </div>
      </div>
      <Tabs slug={slug} />
      <div className="wrap list">
        {rows.length ? (
          <div className="cards">{rows.slice(0, PAGE_SIZE).map((a, i) => <Card key={a.id} story={a} summary lead={i === 0} as="h2" />)}</div>
        ) : (
          <p className="note">아직 등록된 기사가 없습니다.</p>
        )}
        <Pager page={page} more={rows.length > PAGE_SIZE} href={href} />
      </div>
    </>
  )
}
