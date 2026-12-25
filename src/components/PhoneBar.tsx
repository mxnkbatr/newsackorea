'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { haptic } from '@/lib/haptic'
import { share } from '@/lib/share'

/** Pages opened from another page. Home and the sections are reached from the menus instead. */
const inner = (path: string) => path !== '/' && !path.startsWith('/section/')

/** An installed app has no browser buttons, so inner pages bring their own way back */
export function Back() {
  const path = usePathname()
  const router = useRouter()
  const first = useRef(path)
  const moved = useRef(false)
  useEffect(() => { if (path !== first.current) moved.current = true }, [path])
  if (!inner(path)) return null
  return (
    <button type="button" className="back" aria-label="뒤로" onClick={() => {
      haptic()
      const nav = (window as { navigation?: { canGoBack: boolean } }).navigation
      document.documentElement.dataset.pop = ''
      if (nav ? nav.canGoBack : moved.current) router.back()
      else router.push('/')
    }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14.500 5-7 7 7 7" /></svg>
    </button>
  )
}

/** Stories: share from the header, in the place of the search button */
export function HeadShare() {
  const path = usePathname()
  const [msg, setMsg] = useState('')
  if (!path.startsWith('/news/')) return null
  return (
    <>
      <button type="button" className="top-share" aria-label="공유하기" onClick={async () => {
        haptic()
        const said = await share(document.querySelector('#main h1')?.textContent ?? document.title)
        if (!said) return
        setMsg(said)
        setTimeout(() => setMsg(''), 2500)
      }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 14.500V3.500M8 7l4-4 4 4M6.500 11H5v9.500h14V11h-1.500" /></svg>
      </button>
      <span className="toast" role="status" data-on={!!msg}>{msg}</span>
    </>
  )
}
