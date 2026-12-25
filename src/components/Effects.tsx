'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** newsac.mn's effects layer: red flash between pages, glow behind the cursor, sections that rise as you scroll */
export function Effects() {
  const path = usePathname()
  const flash = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const last = useRef(path)
  const popped = useRef(false)
  const arrived = useRef(() => {})

  // A tap answers at once: a red line runs until the page is there, however slow the connection
  useEffect(() => {
    const root = document.documentElement
    let slow: ReturnType<typeof setTimeout> | undefined
    const click = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/"]:not([target])')
      if (!link || link.pathname === location.pathname || link.pathname.endsWith('.xml') || link.pathname === '/search') return
      if (link.pathname.startsWith('/news/')) root.dataset.push = ''
      clearTimeout(slow)
      slow = setTimeout(() => {
        root.dataset.going = ''
        slow = setTimeout(() => { delete root.dataset.going; delete root.dataset.push }, 20_000)
      }, 140)
    }
    const back = () => { popped.current = true }
    const stop = () => { clearTimeout(slow); delete root.dataset.going }
    document.addEventListener('click', click, true)
    addEventListener('popstate', back, true) // ahead of the router, which changes the page during this very event
    arrived.current = stop
    return () => { document.removeEventListener('click', click, true); removeEventListener('popstate', back, true); stop() }
  }, [])

  useEffect(() => {
    if (last.current === path) return
    last.current = path
    arrived.current()
    const root = document.documentElement
    const pop = 'pop' in root.dataset
    const slides = 'push' in root.dataset && 'startViewTransition' in document && matchMedia('(max-width: 760px)').matches
    // The phone's own swipe back has already moved the page
    const still = popped.current && !pop
    popped.current = false
    delete root.dataset.pop
    const t = setTimeout(() => delete root.dataset.push, 600)
    if (slides || still) return () => clearTimeout(t)
    for (const el of [flash.current, document.getElementById('main')]) {
      if (!el) continue
      el.classList.remove('run', 'pop')
      void el.offsetWidth // restarts the animation
      el.classList.add(pop ? 'pop' : 'run')
    }
    return () => clearTimeout(t)
  }, [path])

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') navigator.serviceWorker?.register('/sw.js').catch(() => {})
  }, [])

  useEffect(() => {
    const el = glow.current
    if (!el || calm() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const move = (e: PointerEvent) => {
      el.style.transform = `translate(${e.clientX - 160}px, ${e.clientY - 160}px)`
      el.classList.add('on')
    }
    const leave = () => el.classList.remove('on')
    addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  useEffect(() => {
    if (calm()) return
    // Only what is still below the screen is hidden: nothing already visible blinks, and no script means no hiding
    const below = [...document.querySelectorAll<HTMLElement>('#main .block, #main .cards > .card, #main .others > .row, .foot-in')].filter((el) => el.getBoundingClientRect().top > innerHeight)
    const timers: ReturnType<typeof setTimeout>[] = []
    const seen = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        const el = target as HTMLElement
        seen.unobserve(el)
        el.dataset.reveal = 'in'
        timers.push(setTimeout(() => delete el.dataset.reveal, 1500)) // hands hover effects back to the cards
      }
    }, { rootMargin: '0px 0px -40px 0px' })
    for (const el of below) {
      el.dataset.reveal = ''
      seen.observe(el)
    }
    return () => {
      seen.disconnect()
      timers.forEach(clearTimeout)
      for (const el of below) delete el.dataset.reveal
    }
  }, [path])

  // The header is clear while it lies over a cover, glass once the page has moved past it
  // (on phones already when the photo starts to dissolve, before the headline gets there)
  useEffect(() => {
    const root = document.documentElement
    const over = new Set<Element>()
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) over[e.isIntersecting ? 'add' : 'delete'](e.target)
      root.toggleAttribute('data-past', !over.size)
    }, { rootMargin: matchMedia('(max-width: 760px)').matches ? '-42% 0px 0px 0px' : '-80px 0px 0px 0px' })
    for (const el of document.querySelectorAll('.stage, .featured, .story[data-cover] header')) seen.observe(el)
    return () => { seen.disconnect(); root.removeAttribute('data-past') }
  }, [path])

  return (
    <>
      <div ref={flash} className="page-flash" aria-hidden="true" />
      <div className="going" aria-hidden="true" />
      <div ref={glow} className="cursor-glow" aria-hidden="true" />
    </>
  )
}
