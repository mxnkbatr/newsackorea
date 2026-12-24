import type { Metadata } from 'next'
import { SITE } from '@/lib/config'

export const metadata: Metadata = { title: '문의와 제휴', alternates: { canonical: '/contact' } }

export default function Contact() {
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>문의와 제휴</h1>
          <p>기사 제보, 정정 요청, 광고와 협업 제안을 기다립니다.</p>
        </div>
      </div>
      <div className="wrap info">
        <div className="tiles">
          <a href={`mailto:${SITE.email}`}><span>기사 제보, 정정, 일반 문의</span><b>{SITE.email}</b></a>
          <a href={`mailto:${SITE.partners}`}><span>광고, 제휴</span><b>{SITE.partners}</b></a>
          <a href={SITE.instagram} target="_blank" rel="noreferrer"><span>Instagram</span><b>@newsackorea</b></a>
        </div>
        <h2>함께할 수 있는 일</h2>
        <ul>
          <li>아티스트, 소속사와의 협업</li>
          <li>공연과 행사 소개</li>
          <li>영상, 시리즈 등 콘텐츠 제작</li>
          <li>브랜드 캠페인</li>
        </ul>
      </div>
    </>
  )
}
