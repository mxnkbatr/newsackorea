'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, SITE } from '@/lib/config'
import { Mark } from './Mark'

/** newsac.mn's phone menu: opens as a circle from its button and fills the screen */
export function Menu() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDialogElement>(null)
  const close = () => setOpen(false)

  useEffect(close, [path])
  useEffect(() => {
    const el = box.current
    if (!open || !el) return
    el.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      el.close()
      document.documentElement.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button type="button" className="burger" aria-label="메뉴" aria-expanded={open} onClick={() => setOpen(true)}><span /><span /><span /></button>
      <dialog className="menu" ref={box} aria-label="메뉴" onClose={close}>
        <div className="menu-top">
          <Link href="/" className="brand" onClick={close}><span className="logo"><Mark className="mark" /></span><span>{SITE.name}</span></Link>
          <button type="button" className="menu-close" aria-label="닫기" onClick={close}>✕</button>
        </div>
        <Link href="/search" className="menu-search" onClick={close}>
          기사 검색
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
        </Link>
        <nav aria-label="전체 메뉴">
          {[{ slug: 'latest', label: '최신 뉴스' }, ...CATEGORIES].map((c, i) => (
            <Link key={c.slug} href={`/section/${c.slug}`} style={{ '--i': i } as React.CSSProperties} aria-current={path.startsWith(`/section/${c.slug}`) ? 'page' : undefined} onClick={close}>{c.label}</Link>
          ))}
        </nav>
      </dialog>
    </>
  )
}
