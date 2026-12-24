import type { Metadata } from 'next'
import { SITE } from '@/lib/config'

export const metadata: Metadata = { title: '이용약관', alternates: { canonical: '/terms' } }

export default function Terms() {
  return (
    <>
      <div className="page-head"><div className="wrap"><h1>이용약관</h1></div></div>
      <div className="wrap info">
        <h2>콘텐츠 이용</h2>
        <p>기사와 디자인의 권리는 {SITE.name}에 있으며, 사진과 영상의 권리는 표시된 각 권리자에게 있습니다. 허락 없이 전재하거나 재배포할 수 없습니다. 링크 공유는 자유롭게 하셔도 됩니다.</p>
        <h2>외부 콘텐츠</h2>
        <p>YouTube 등 외부 서비스의 콘텐츠는 해당 서비스의 사정으로 표시되지 않을 수 있습니다.</p>
        <h2>정정과 삭제 요청</h2>
        <p>사실과 다른 내용이나 권리 침해를 발견하시면 <a href={`mailto:${SITE.email}`}>{SITE.email}</a>로 알려 주세요.</p>
      </div>
    </>
  )
}
