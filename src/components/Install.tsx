'use client'
import { useState } from 'react'
import { haptic } from '@/lib/haptic'

type Offer = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const offer = () => (window as { nkInstall?: Offer }).nkInstall

/** What this phone can do: ask by itself (Android), be shown how (iPhone), or nothing (already an app, or inside another app) */
const way = () => {
  if (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) return null
  if (offer()) return 'ask'
  return /iPhone|iPad/.test(navigator.userAgent) && !/FBAN|FBAV|Instagram|KAKAOTALK|NAVER|Line\//i.test(navigator.userAgent) ? 'show' : null
}

/** In the phone menu. Mounted only once the menu opens, so it can ask the browser right away. */
export function Install() {
  const [can, setCan] = useState(way)
  const [how, setHow] = useState(false)
  if (!can) return null
  return (
    <div className="install">
      <button type="button" aria-expanded={can === 'show' ? how : undefined} onClick={async () => {
        haptic()
        if (can === 'show') return setHow(!how)
        const it = offer()!
        await it.prompt()
        await it.userChoice
        delete (window as { nkInstall?: Offer }).nkInstall // an offer works once
        setCan(null)
      }}>
        <span><b>앱으로 설치</b><small>홈 화면에서 바로 열기</small></span>
        <em>설치</em>
      </button>
      {how && <p role="status">브라우저의 공유 버튼을 누른 뒤 ‘홈 화면에 추가’를 선택하세요.</p>}
    </div>
  )
}
