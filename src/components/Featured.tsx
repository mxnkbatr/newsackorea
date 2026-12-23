'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

type Slide = { id: number; title: string; cover: string; label: string; time: string }

/** Phone home: the hot stories as one swipeable card that moves on by itself until touched. */
export function Featured({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [auto, setAuto] = useState(true)
  const go = (i: number) => {
    const el = track.current
    el?.scrollTo({ left: i * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  useEffect(() => {
    if (!auto || slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => {
      // Hidden on desktop: width 0, nothing to move
      if (track.current?.clientWidth) go((at + 1) % slides.length)
    }, 5000)
    return () => clearTimeout(t)
  }, [at, auto, slides.length])

  return (
    <section className="featured" aria-label="주요 뉴스" onTouchStart={() => setAuto(false)} onFocus={() => setAuto(false)}>
      <div className="featured-track" ref={track} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
        {slides.map((s, i) => (
          <Link key={s.id} href={`/news/${s.id}`} aria-hidden={i !== at} tabIndex={i === at ? 0 : -1}>
            <span className="photo">
              {s.cover && <Image src={s.cover} alt="" fill sizes="100vw" fetchPriority={i === 0 ? 'high' : undefined} />}
              <span className="chip">{s.label}</span>
              <time>{s.time}</time>
            </span>
            <span className="tag">주요 뉴스</span>
            <h2>{s.title}</h2>
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="bars" data-auto={auto}>
          {slides.map((s, i) => (
            <button key={s.id} type="button" aria-label={`${i + 1}번째 주요 뉴스`} aria-current={i === at} data-done={i < at} onClick={() => { setAuto(false); go(i) }}><i /></button>
          ))}
        </div>
      )}
    </section>
  )
}
