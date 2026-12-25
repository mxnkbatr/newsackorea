'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, DOCK, categoryLabel } from '@/lib/config'
import { haptic } from '@/lib/haptic'
import { Mark } from './Mark'

const ICONS: Record<string, React.ReactNode> = {
  // A television
  entertainment: <><rect x="3" y="7" width="18" height="13" rx="3" /><path d="m8 2.800 4 4.200 4-4.200M10.300 10.800v5.400l4.500-2.700Z" /></>,
  kpop: <><circle cx="7" cy="17.5" r="3" /><circle cx="17.5" cy="15.5" r="3" /><path d="M10 17.5V6l10.5-2v11.5" /></>,
  // A microphone, a T-shirt
  hiphop: <><rect x="9" y="2.5" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.500 0 0 0 13 0M12 17.5V21M8.500 21h7" /></>,
  style: <path d="M8.500 3.500 3 6.500l2 4.500 2.500-1v10.500h9V10l2.500 1 2-4.500-5.500-3a3.500 3.500 0 0 1-7 0Z" />,
  sports: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3v18M5.6 5.6c3.6 3.2 3.6 9.6 0 12.8M18.4 5.6c-3.6 3.2-3.6 9.6 0 12.8" /></>,
  // A ger
  mongolia: <><path d="M4 11.500V20h16v-8.500M2.500 12 9.500 6h5l7 6M9.500 6V3.800h5V6" /><path d="M9.700 20v-5.500h4.600V20" /></>,
}

const useHere = () => {
  const path = usePathname()
  return (slug: string) => (path === `/section/${slug}` || path.startsWith(`/section/${slug}/`) ? ('page' as const) : undefined)
}

/** The centred menu on desktop */
export function Bar() {
  const here = useHere()
  return (
    <nav className="bar" aria-label="섹션">
      {CATEGORIES.map((c) => <Link key={c.slug} href={`/section/${c.slug}`} aria-current={here(c.slug)}>{c.label}</Link>)}
    </nav>
  )
}

/** Phone section pages: all sections in one strip that stays under the header */
export function Tabs({ slug }: { slug: string }) {
  const strip = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = strip.current!
    const on = el.querySelector<HTMLElement>('[aria-current]')
    if (on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2
  }, [slug])
  return (
    <nav className="tabs" ref={strip} aria-label="섹션 이동" onClick={() => haptic()}>
      {[{ slug: 'latest', label: '최신' }, ...CATEGORIES].map((c) => <Link key={c.slug} href={`/section/${c.slug}`} aria-current={c.slug === slug ? 'page' : undefined}>{c.label}</Link>)}
    </nav>
  )
}

/** The phone's floating menu: home and four sections, the rest is in the menu. A soft pill slides to the open one. */
export function Dock() {
  const here = useHere()
  const path = usePathname()
  const home = path === '/'
  // While a story is being read the menu steps aside; scrolling back up brings it out
  const [away, setAway] = useState(false)
  useEffect(() => {
    if (!path.startsWith('/news/')) return
    let last = scrollY
    const scroll = () => {
      const y = scrollY
      if (Math.abs(y - last) < 8) return
      setAway(y > last && y > 160)
      last = y
    }
    addEventListener('scroll', scroll, { passive: true })
    return () => { removeEventListener('scroll', scroll); setAway(false) }
  }, [path])
  const at = home ? 0 : DOCK.findIndex((slug) => here(slug)) + 1
  return (
    <nav className="dock" aria-label="섹션 바로가기" data-off={!home && !at} data-away={away} style={{ '--at': at } as React.CSSProperties} onClickCapture={(e) => {
      haptic()
      // The open one again: back to the top, as in any app
      if (e.metaKey || e.ctrlKey || e.shiftKey || !(e.target as Element).closest('a[aria-current]')) return
      e.preventDefault()
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    }}>
      <Link href="/" aria-current={home ? 'page' : undefined}>
        <span className="dock-icon"><Mark className="mark" /></span>홈
      </Link>
      {DOCK.map((slug) => (
        <Link key={slug} href={`/section/${slug}`} aria-current={here(slug)}>
          <span className="dock-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[slug]}</svg>
          </span>
          {categoryLabel(slug)}
        </Link>
      ))}
    </nav>
  )
}
