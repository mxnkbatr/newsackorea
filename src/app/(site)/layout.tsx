import Link from 'next/link'
import { Effects } from '@/components/Effects'
import { Mark } from '@/components/Mark'
import { Menu } from '@/components/Menu'
import { Page } from '@/components/Page'
import { Back, HeadShare } from '@/components/PhoneBar'
import { Bar, Dock } from '@/components/SectionNav'
import { SearchBox } from '@/components/SearchBox'
import { Splash } from '@/components/Splash'
import { StoryOpen } from '@/components/StoryOpen'
import { Tags } from '@/components/Tags'
import { CATEGORIES, SITE } from '@/lib/config'

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" />
  </svg>
)

const Brand = () => (
  <Link href="/" className="brand" aria-label={`${SITE.name} 홈`}>
    <span className="logo"><Mark className="mark" /></span>
    <span>{SITE.name}</span>
  </Link>
)

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Splash />
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="top">
        <div className="wrap top-in">
          <div className="top-left"><Back /><Brand /></div>
          <Bar />
          <div className="tools">
            <Link href="/search" className="top-search" aria-label="검색"><SearchIcon /></Link>
            <HeadShare />
            <Menu />
          </div>
        </div>
      </header>
      <Page>{children}</Page>
      <footer className="foot">
        <div className="wrap foot-in">
          <div>
            <Brand />
            <p>{SITE.description}</p>
          </div>
          <nav aria-label="뉴스">
            <b>뉴스</b>
            {CATEGORIES.map((c) => <Link key={c.slug} href={`/section/${c.slug}`}>{c.label}</Link>)}
          </nav>
          <nav aria-label="회사">
            <b>회사</b>
            <Link href="/about">회사 소개</Link>
            <Link href="/contact">문의와 제휴</Link>
          </nav>
          <nav aria-label="연락처">
            <b>연락처</b>
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            <a href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a>
            <a href="/rss.xml">RSS</a>
          </nav>
          <div className="foot-end">
            <small>© {new Date().getFullYear()} {SITE.name}. 무단 전재 및 재배포를 금합니다.</small>
            <nav aria-label="약관"><Link href="/privacy">개인정보 처리방침</Link><Link href="/terms">이용약관</Link></nav>
          </div>
        </div>
      </footer>
      <Dock />
      <SearchBox />
      <Effects />
      <StoryOpen />
      <Tags />
    </>
  )
}
