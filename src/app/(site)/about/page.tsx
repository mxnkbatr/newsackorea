import type { Metadata } from 'next'
import Link from 'next/link'
import { CATEGORIES } from '@/lib/config'

export const metadata: Metadata = { title: '회사 소개', alternates: { canonical: '/about' } }

export default function About() {
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>회사 소개</h1>
          <p>음악, 스포츠, 문화를 한곳에서 만나는 Newsac의 한국어 뉴스입니다.</p>
        </div>
      </div>
      <div className="wrap info">
        <h2>Newsac의 시작</h2>
        <p>Newsac은 2019년 몽골에서 시작했습니다. 창립자 첸딘 바트바타르가 몽골 힙합과 음악계 소식, 아티스트의 이야기와 신작, 인터뷰를 전하며 성장했고, 지금은 newsac.mn에서 음악과 스포츠, 문화 소식을 다룹니다.</p>
        <h2>Newsac Korea</h2>
        <p>Newsac Korea는 한국어 독자를 위한 사이트입니다. 한국의 연예 소식과 함께, 다른 곳에서 보기 어려운 몽골 현지 이야기를 전합니다.</p>
        <h2>다루는 분야</h2>
        <div className="tiles">{CATEGORIES.map((c) => <Link key={c.slug} href={`/section/${c.slug}`}><b>{c.label}</b><span>{c.about}</span></Link>)}</div>
      </div>
    </>
  )
}
