'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, SITE } from '@/lib/config'
import { openFilm } from '@/lib/film'
import { haptic } from '@/lib/haptic'
import { Install } from './Install'
import { Mark } from './Mark'

/** Red smoke bursts from the button, rolls over the screen and leaves the menu's paper behind it */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform vec2 from; uniform float t; uniform float gone; uniform float rows;
out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size.x; float tall=size.y/size.x;
  vec2 k=p-from; float away=length(k); vec2 out1=k/max(away,.001);
  // Smoke streams outward while it spreads, then only drifts
  float burst=1.-exp(-t*3.2);
  vec2 q=p*1.7-out1*burst*.5+vec2(-t*.05,t*.06);
  vec2 warp=vec2(fbm(q*1.3+t*.08),fbm(q*1.3+vec2(5.2,1.3)-t*.07));
  vec2 flow=q*1.4+warp*2.1;
  float n=fbm(flow), lit=clamp((n-fbm(flow+vec2(.16,.2)))*2.6+.5,0.,1.);

  float reach=length(vec2(1.,tall))+1.;
  float r=reach*(1.-pow(1.-min(t/.95,1.),2.6))*(1.-gone);
  float d=away+(n-.5)*.75*smoothstep(0.,.25,away);
  float seen=1.-smoothstep(r-.10,r+.02,d);
  // How far behind the front this point lies: smoke first, then clear paper
  float behind=smoothstep(.12,.85,(r-d)*(1.-gone));
  float bed=smoothstep(rows-.02,rows+.5,p.y+(n-.5)*.4)*smoothstep(.25,.7,n+.18); // below the last row, so the words stay readable
  float corner=(1.-smoothstep(.0,.62,length((p-vec2(1.,0.))*vec2(1.,1.5))+(.5-n)*.6))*.3;
  float body=max((1.-behind)*(.55+.9*n),max(bed*.95,corner)*behind);

  vec3 paper=mix(vec3(1.,.972,.975),vec3(1.,.925,.935),smoothstep(tall*.3,tall,p.y));
  vec3 smoke=mix(vec3(.72,.015,.05),vec3(1.,.22,.26),lit); smoke=mix(smoke,vec3(1.,.62,.64),smoothstep(.72,1.,lit)*.7);
  vec3 c=mix(paper,smoke,1.-exp(-body*2.4));
  c+=(hash(gl_FragCoord.xy+fract(t*7.)*91.)-.5)*.014;
  o=vec4(clamp(c,0.,1.)*seen,seen);
}`

const LEAVE = 380

/** The phone menu. Without the smoke (no WebGL, reduced motion) it opens as a circle from its button, as on newsac.mn. */
export function Menu() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDialogElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const screen = useRef<HTMLCanvasElement>(null)
  const film = useRef<ReturnType<typeof openFilm<'size' | 'from' | 't' | 'gone' | 'rows'>>>(undefined)
  const leaving = useRef(0)

  const close = () => {
    const el = box.current
    if (!el?.open || leaving.current) return
    if (!('film' in el.dataset)) return setOpen(false)
    leaving.current = performance.now()
    el.dataset.leaving = ''
    setTimeout(() => setOpen(false), LEAVE)
  }

  useEffect(close, [path])
  useEffect(() => {
    const el = box.current
    const canvas = screen.current
    if (!open || !el || !canvas) return
    let raf = 0
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (film.current === undefined && !calm) film.current = openFilm(canvas, FRAG, ['size', 'from', 't', 'gone', 'rows'], {})
    const f = calm || film.current?.gl.isContextLost() ? null : film.current
    if (f) el.dataset.film = ''
    el.showModal()
    el.focus() // not the logo: a phone would draw a ring around it
    document.documentElement.style.overflow = 'hidden'
    if (f) {
      const { gl, u } = f
      const at = button.current!.getBoundingClientRect()
      const list = el.querySelector('nav')!
      let t = 0
      let last = 0
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        t += last ? Math.min(now - last, 50) / 1000 : 0
        last = now
        const { clientWidth: w, clientHeight: h } = canvas
        // Smoke is soft: more pixels than this would only cost battery
        const s = Math.min(devicePixelRatio, 1, Math.sqrt(420_000 / (w * h)))
        const W = Math.round(w * s)
        const H = Math.round(h * s)
        if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H) }
        const x = leaving.current ? Math.min(1, (now - leaving.current) / (LEAVE - 40)) : 0
        gl.uniform2f(u.size, W, H)
        gl.uniform2f(u.from, (at.x + at.width / 2) / w, (at.y + at.height / 2) / w)
        gl.uniform1f(u.t, t)
        gl.uniform1f(u.rows, (list.offsetTop + list.offsetHeight - el.scrollTop) / w)
        gl.uniform1f(u.gone, x * x * (3 - 2 * x))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      raf = requestAnimationFrame(frame)
    }
    return () => {
      cancelAnimationFrame(raf)
      leaving.current = 0
      delete el.dataset.film
      delete el.dataset.leaving
      if (f) { f.gl.clearColor(0, 0, 0, 0); f.gl.clear(f.gl.COLOR_BUFFER_BIT) } // no old smoke on the next opening
      el.close()
      document.documentElement.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button type="button" ref={button} className="burger" aria-label="메뉴" aria-expanded={open} onClick={() => { haptic(); setOpen(true) }}><span /><span /><span /></button>
      <dialog className="menu" ref={box} tabIndex={-1} aria-label="메뉴" onCancel={(e) => { e.preventDefault(); close() }} onClose={() => setOpen(false)}>
        <canvas ref={screen} aria-hidden="true" />
        <div className="menu-top">
          <Link href="/" className="brand" onClick={close}><span className="logo"><Mark className="mark" /></span><span>{SITE.name}</span></Link>
          <button type="button" className="menu-close" aria-label="닫기" onClick={close}><span /><span /></button>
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
        {open && <Install />}
      </dialog>
    </>
  )
}
