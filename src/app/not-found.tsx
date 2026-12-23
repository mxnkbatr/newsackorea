import Link from 'next/link'
import { Mark } from '@/components/Mark'

export default function NotFound() {
  return (
    <main className="wrap empty">
      <Mark className="mark" />
      <h1>페이지를 찾을 수 없습니다</h1>
      <p>주소가 바뀌었거나 삭제된 기사일 수 있습니다.</p>
      <p><Link href="/">홈으로 가기</Link></p>
    </main>
  )
}
