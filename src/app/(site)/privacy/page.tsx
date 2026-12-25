import type { Metadata } from 'next'
import { SITE } from '@/lib/config'

export const metadata: Metadata = { title: '개인정보 처리방침', alternates: { canonical: '/privacy' } }

export default function Privacy() {
  return (
    <>
      <div className="page-head"><div className="wrap"><h1>개인정보 처리방침</h1></div></div>
      <div className="wrap info">
        <h2>수집하는 정보</h2>
        <p>독자는 회원가입 없이 사이트를 이용합니다. 이름이나 연락처를 입력받지 않습니다. 이메일로 문의하시면 답변을 위해 보내신 내용과 주소를 확인합니다.</p>
        <h2>브라우저에 저장되는 정보</h2>
        <p>최근 본 기사 목록은 이용 중인 브라우저에만 저장되며 저희에게 전송되지 않습니다. 브라우저의 사이트 데이터를 지우면 함께 삭제됩니다.</p>
        <h2>방문 통계와 쿠키</h2>
        <p>어떤 기사가 읽히는지 알기 위해 Google 태그 관리자와 Google 애널리틱스를 이용합니다. 이 과정에서 쿠키가 저장되고 방문한 페이지, 기기와 브라우저 종류, 대략적인 위치 같은 이용 기록이 Google에 전송됩니다. 브라우저 설정에서 쿠키를 차단하거나 <a href="https://tools.google.com/dlpage/gaoptout?hl=ko" target="_blank" rel="noreferrer">Google 애널리틱스 차단 기능</a>을 설치하면 수집을 막을 수 있습니다.</p>
        <h2>외부 서비스</h2>
        <p>사이트 운영에 Vercel과 Supabase를 이용합니다. 이 과정에서 IP 주소 같은 접속 기록이 처리될 수 있습니다. 기사에 포함된 YouTube 영상에는 YouTube의 개인정보 처리방침이 적용됩니다.</p>
        <h2>문의</h2>
        <p><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
      </div>
    </>
  )
}
