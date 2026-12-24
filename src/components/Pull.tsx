'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { haptic } from '@/lib/haptic'

/** Pull to refresh on the phone home page: the cover stretches with the finger */
export function Pull() {
  const router = useRouter()
  const [px, setPx] = useState(0)
  const [busy, load] = useTransition()
  const now = useRef(0)

  useEffect(() => {
    if (!matchMedia('(max-width: 760px)').matches) return
    let from: { x: number; y: number } | null = null
    const set = (n: number) => { now.current = n; setPx(n) }
    const start = (e: TouchEvent) => {
      from = scrollY <= 2 && e.touches.length === 1 && !document.querySelector('dialog[open]') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    }
    const move = (e: TouchEvent) => {
      if (!from) return
      const dy = e.touches[0].clientY - from.y
      // A sideways swipe belongs to the hot card or the rings
      if (!now.current && Math.abs(e.touches[0].clientX - from.x) > Math.abs(dy)) { from = null; return }
      if (scrollY > 2 || dy < 0) { from = null; set(0); return }
      if (dy < 12) return
      const next = Math.min(110, dy * 0.5)
      if (next >= 64 && now.current < 64) haptic()
      set(next)
      if (e.cancelable) e.preventDefault()
    }
    const end = () => {
      if (from && now.current >= 64) { haptic(16); load(() => router.refresh()) }
      from = null
      set(0)
    }
    document.addEventListener('touchstart', start, { passive: true })
    document.addEventListener('touchmove', move, { passive: false })
    document.addEventListener('touchend', end)
    document.addEventListener('touchcancel', end)
    return () => {
      document.removeEventListener('touchstart', start)
      document.removeEventListener('touchmove', move)
      document.removeEventListener('touchend', end)
      document.removeEventListener('touchcancel', end)
    }
  }, [router])

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--pull', `${px}px`)
    root.toggleAttribute('data-held', px > 0)
    return () => { root.style.removeProperty('--pull'); root.removeAttribute('data-held') }
  }, [px])

  return <div className="pull" data-on={px > 12 || busy} role="status">{busy ? '새로고침 중' : px >= 64 ? '놓으면 새로고침' : px > 0 ? '당겨서 새로고침' : ''}</div>
}
