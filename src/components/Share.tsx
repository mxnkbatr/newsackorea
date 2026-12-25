'use client'
import { useState } from 'react'
import { share } from '@/lib/share'

export function Share({ title }: { title: string }) {
  const [msg, setMsg] = useState('')
  async function press() {
    setMsg(await share(title))
    setTimeout(() => setMsg(''), 2500)
  }
  return (
    <span className="share">
      <button type="button" onClick={press}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="12" r="2.500" /><circle cx="17.500" cy="5.500" r="2.500" /><circle cx="17.500" cy="18.500" r="2.500" /><path d="m8.300 10.800 7-4M8.300 13.200l7 4" /></svg>
        공유하기
      </button>
      <span role="status">{msg}</span>
    </span>
  )
}
