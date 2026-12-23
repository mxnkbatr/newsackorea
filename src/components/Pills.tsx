'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { CATEGORIES } from '@/lib/config'

/** Section switcher. On a phone the row scrolls, so bring the current section into view. */
export function Pills({ slug }: { slug: string }) {
  const row = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = row.current
    const now = el?.querySelector<HTMLElement>('[aria-current]')
    if (el && now) el.scrollLeft = now.offsetLeft - el.offsetLeft - (el.clientWidth - now.offsetWidth) / 2
  }, [slug])
  return (
    <nav className="pills" aria-label="기사 분류" ref={row}>
      {[{ slug: 'latest', label: '전체' }, ...CATEGORIES].map((c) => (
        <Link key={c.slug} href={`/section/${c.slug}`} aria-current={c.slug === slug ? 'page' : undefined}>{c.label}</Link>
      ))}
    </nav>
  )
}
