'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { recent, type Hit } from '@/lib/recent'
import { Mark } from './Mark'

/** newsac.mn's search panel. Every link to /search opens it; without scripts they still lead to the search page. */
export function SearchBox() {
  const router = useRouter()
  const box = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  const [seen, setSeen] = useState<Hit[]>([])
  const [found, setFound] = useState<{ q: string; rows: Hit[] } | null>(null)
  const word = q.trim()

  useEffect(() => {
    const open = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (!(e.target as Element).closest?.('a[href="/search"]')) return
      e.preventDefault()
      e.stopPropagation()
      setQ('')
      setSeen(recent())
      box.current?.showModal()
    }
    document.addEventListener('click', open, true)
    return () => document.removeEventListener('click', open, true)
  }, [])

  useEffect(() => {
    if (!word) return
    const stop = new AbortController()
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(word)}`, { signal: stop.signal })
        if (res.ok) setFound({ q: word, rows: await res.json() })
      } catch {
        // A newer word replaced this one, or offline: Enter still opens the search page
      }
    }, 220)
    return () => {
      clearTimeout(t)
      stop.abort()
    }
  }, [word])

  const close = () => box.current?.close()
  const rows = word ? (found?.rows ?? []) : seen
  return (
    <dialog className="finder" ref={box} aria-label="검색" onClick={(e) => e.target === e.currentTarget && close()}>
      <div>
        <form action="/search" role="search" onSubmit={(e) => {
          e.preventDefault()
          if (!word) return
          close()
          router.push(`/search?q=${encodeURIComponent(word)}`)
        }}>
          <label>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></svg>
            <input name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} placeholder="기사 검색" aria-label="검색어" enterKeyHint="search" autoComplete="off" autoFocus />
          </label>
          <button type="button" onClick={close}>닫기</button>
        </form>
        <div className="hits" aria-live="polite">
          {!word && <p>{seen.length ? '최근 본 기사' : '제목이나 내용으로 찾아보세요.'}</p>}
          {word && found?.q === word && !rows.length && <p>‘{word}’에 대한 기사가 없습니다.</p>}
          {rows.map((h) => (
            <Link key={h.id} href={`/news/${h.id}`} onClick={close}>
              <span className={h.cover ? 'photo' : 'photo is-plain'}>{h.cover ? <Image src={h.cover} alt="" fill sizes="48px" /> : <Mark className="photo-none" />}</span>
              <span><b>{h.title}</b><small>{h.label}</small></span>
            </Link>
          ))}
        </div>
      </div>
    </dialog>
  )
}
