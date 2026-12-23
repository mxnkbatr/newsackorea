'use client'
import { useEffect, useRef } from 'react'

/** newsac.mn's stage dust, in red on white: drifts behind the desktop opening, stops when nobody sees it */
export function Motes() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches) return
    let w = 0, h = 0, raf = 0, visible = false
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const spawn = (y = Math.random() * h) => ({ x: Math.random() * w, y, r: 0.8 + Math.random() * 2.2, vx: (Math.random() - 0.5) * 0.15, vy: -(0.1 + Math.random() * 0.25), a: 0.12 + Math.random() * 0.35, tw: Math.random() * 6.28 })
    const motes = Array.from({ length: 60 }, () => spawn())
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const m of motes) {
        m.x += m.vx
        m.y += m.vy
        m.tw += 0.02
        if (m.y < -10 || m.x < -10 || m.x > w + 10) Object.assign(m, spawn(h + 10))
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r, 0, 6.29)
        ctx.fillStyle = `rgba(227, 27, 35, ${m.a * (0.6 + 0.4 * Math.sin(m.tw))})`
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      if (visible) raf = requestAnimationFrame(draw)
    })
    io.observe(canvas)
    addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      removeEventListener('resize', resize)
    }
  }, [])
  return <canvas ref={ref} className="motes" aria-hidden="true" />
}
