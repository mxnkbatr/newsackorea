'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { haptic } from '@/lib/haptic'

export type RingGroup = { slug: string; label: string; slides: { id: number; title: string; cover: string }[] }
const SLIDE_MS = 5500
const KEY = 'nk-rings'

const readSeen = (): Record<string, number> => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} }
}

/** newsac.mn's stories: rings under the hot card, full screen when tapped. Without scripts a ring leads to its section. */
export function Rings({ groups }: { groups: RingGroup[] }) {
  const [seen, setSeen] = useState<Record<string, number>>({})
  const [open, setOpen] = useState<number | null>(null)
  // After the first paint: the server cannot know what this phone has watched
  useEffect(() => {
    const t = setTimeout(() => setSeen(readSeen()))
    return () => clearTimeout(t)
  }, [])
  const mark = useCallback((slug: string, id: number) => {
    const next = { ...readSeen(), [slug]: id }
    setSeen(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* rings stay new */ }
  }, [])
  const close = useCallback(() => setOpen(null), [])

  return (
    <>
      <nav className="rings" aria-label="섹션별 스토리">
        {groups.map((g, i) => (
          <Link key={g.slug} href={`/section/${g.slug}`} data-seen={seen[g.slug] === g.slides[0].id} onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return
            e.preventDefault()
            haptic()
            setOpen(i)
          }}>
            <span className="ring"><span className="photo"><Image src={g.slides[0].cover} alt="" fill sizes="72px" /></span></span>{g.label}
          </Link>
        ))}
      </nav>
      {open !== null && <Viewer groups={groups} start={open} onSeen={mark} onClose={close} />}
    </>
  )
}

function Viewer({ groups, start, onSeen, onClose }: { groups: RingGroup[]; start: number; onSeen: (slug: string, id: number) => void; onClose: () => void }) {
  const router = useRouter()
  const box = useRef<HTMLDialogElement>(null)
  const touch = useRef<{ x: number; y: number; t: number } | null>(null)
  /** Letting go after a long press (pause) must not count as a tap */
  const held = useRef(false)
  const [at, setAt] = useState({ g: start, s: 0 })
  const [paused, setPaused] = useState(false)
  const [drag, setDrag] = useState(0)
  const group = groups[at.g]
  const slide = group.slides[at.s]

  useEffect(() => {
    box.current!.showModal()
    document.documentElement.style.overflow = 'hidden'
    // Not closed by hand here: its late "close" event would shut a viewer that has just opened again
    return () => { document.documentElement.style.overflow = '' }
  }, [])
  useEffect(() => onSeen(group.slug, group.slides[0].id), [group, onSeen])

  const step = (dir: 1 | -1) => {
    if (dir > 0) {
      if (at.s < group.slides.length - 1) setAt({ g: at.g, s: at.s + 1 })
      else if (at.g < groups.length - 1) setAt({ g: at.g + 1, s: 0 })
      else onClose()
    } else if (at.s > 0) setAt({ g: at.g, s: at.s - 1 })
    else if (at.g > 0) setAt({ g: at.g - 1, s: groups[at.g - 1].slides.length - 1 })
  }
  const tap = (dir: 1 | -1) => {
    if (held.current) held.current = false
    else step(dir)
  }

  return (
    <dialog
      className="stories" ref={box} aria-label={`${group.label} 스토리`} data-paused={paused}
      style={drag ? { transform: `translateY(${drag}px)`, opacity: 1 - drag / 600 } : undefined}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }
        held.current = false
        setPaused(true)
      }}
      onTouchMove={(e) => touch.current && setDrag(Math.max(0, e.touches[0].clientY - touch.current.y))}
      onTouchCancel={() => { touch.current = null; setPaused(false); setDrag(0) }}
      onTouchEnd={(e) => {
        const from = touch.current
        touch.current = null
        setPaused(false)
        setDrag(0)
        if (!from) return
        held.current = Date.now() - from.t > 280
        const dx = e.changedTouches[0].clientX - from.x
        const dy = e.changedTouches[0].clientY - from.y
        if (dy > 110) return onClose()
        // A sideways swipe jumps a whole section
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
          const g = at.g + (dx < 0 ? 1 : -1)
          if (g >= groups.length) return onClose()
          if (g < 0) return
          haptic()
          setAt({ g, s: 0 })
        }
      }}
    >
      <Image key={`b${slide.id}`} className="stories-back" src={slide.cover} alt="" fill sizes="72px" />
      <Image key={`f${slide.id}`} className="stories-photo" src={slide.cover} alt="" fill sizes="(max-width: 760px) 100vw, 560px" loading="eager" />
      <div className="stories-bars" key={at.g}>
        {group.slides.map((s, i) => <span key={s.id}><i data-state={i < at.s ? 'done' : i === at.s ? 'now' : undefined} style={{ animationDuration: `${SLIDE_MS}ms` }} onAnimationEnd={() => step(1)} /></span>)}
      </div>
      <div className="stories-top"><strong>{group.label}</strong><button type="button" onClick={onClose} aria-label="닫기">✕</button></div>
      <button type="button" className="stories-prev" aria-label="이전" onClick={() => tap(-1)} />
      <button type="button" className="stories-next" aria-label="다음" onClick={() => tap(1)} />
      <div className="stories-text">
        <h2>{slide.title}</h2>
        <Link href={`/news/${slide.id}`} onClick={(e) => { e.preventDefault(); haptic(16); onClose(); router.push(`/news/${slide.id}`, { transitionTypes: ['push'] }) }}>기사 보기</Link>
      </div>
    </dialog>
  )
}
