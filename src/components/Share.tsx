'use client'
import { useState } from 'react'

export function Share({ title }: { title: string }) {
  const [msg, setMsg] = useState('')
  async function share() {
    const url = location.href
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {})
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setMsg('주소를 복사했습니다')
    } catch {
      setMsg('주소창의 링크를 복사해 주세요')
    }
    setTimeout(() => setMsg(''), 2500)
  }
  return (
    <span className="share">
      <button type="button" onClick={share}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="12" r="2.500" /><circle cx="17.500" cy="5.500" r="2.500" /><circle cx="17.500" cy="18.500" r="2.500" /><path d="m8.300 10.800 7-4M8.300 13.200l7 4" /></svg>
        공유하기
      </button>
      <span role="status">{msg}</span>
    </span>
  )
}
