'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * newsac.mn's story opening on desktop: the photo of the clicked story grows to fill the screen,
 * the page changes under it, then it dissolves into the story's own cover.
 */
export function StoryOpen() {
  const router = useRouter()
  useEffect(() => {
    let running = false
    const click = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('#main a:is(.over, .card, .row)')
      const img = link?.querySelector('img')
      if (!link || !img?.complete || !img.naturalWidth || running) return
      if (!matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return
      e.preventDefault()
      e.stopPropagation()
      running = true
      const href = link.getAttribute('href')!
      router.prefetch(href)
      const from = img.parentElement!.getBoundingClientRect()
      const frame = document.createElement('div')
      frame.className = 'story-frame'
      const copy = new Image()
      copy.src = img.currentSrc
      copy.alt = ''
      frame.append(copy)
      document.body.append(frame)
      const grow = frame.animate([
        { top: `${from.top}px`, left: `${from.left}px`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: getComputedStyle(link).borderRadius },
        { top: '0px', left: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`, borderRadius: '0px' },
      ], { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' })
      let went = false
      const go = () => {
        if (went) return
        went = true
        router.push(href)
        // Leaves once the story is on screen, or after 1.5 s at the latest
        const t = Date.now()
        const leave = () => {
          if (location.pathname !== href && Date.now() - t < 1500) return void setTimeout(leave, 40)
          frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550, easing: 'ease-out', fill: 'forwards' })
          setTimeout(() => { frame.remove(); running = false }, 560)
        }
        setTimeout(leave, 120)
      }
      grow.onfinish = go
      setTimeout(go, 900) // a background tab may hold the animation
    }
    document.addEventListener('click', click, true)
    return () => document.removeEventListener('click', click, true)
  }, [router])
  return null
}
