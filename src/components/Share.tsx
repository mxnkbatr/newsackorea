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
      <button type="button" onClick={share}>공유하기</button>
      <span role="status">{msg}</span>
    </span>
  )
}
