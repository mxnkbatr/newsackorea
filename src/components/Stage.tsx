'use client'
import { useEffect, useRef } from 'react'

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`

/**
 * One shot, drawn from nothing: a white studio, lamps through fog, red smoke, and a microphone close to the camera.
 * y runs 0-1 from the top, x in the same unit, so the picture is sharp and well framed at any size.
 */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform vec2 look; uniform float t; uniform float push;
out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float beam(vec2 p, vec2 from, float angle, float wide, float reach){
  vec2 d=p-from; float r=length(d); float off=atan(d.y,d.x)-angle;
  return exp(-off*off/(wide*wide))*exp(-r/reach);
}
float soft, red;
// A lit metal rod between two points: white key light from the left, red smoke light on the right
void rod(inout vec3 g, vec2 p, vec2 a, vec2 b, float ra, float rb, float shine){
  vec2 d=b-a; float h=clamp(dot(p-a,d)/dot(d,d),0.,1.); float r=mix(ra,rb,h); vec2 e=p-a-d*h; float l=length(e);
  float m=1.-smoothstep(r-soft,r+soft,l); if(m<=0.) return;
  vec3 n=vec3(e/r,sqrt(max(0.,1.-l*l/(r*r))));
  float key=pow(max(dot(n,normalize(vec3(-.75,-.4,.5))),0.),5.), rim=pow(max(dot(n,normalize(vec3(.9,.1,.25))),0.),3.);
  vec3 k=vec3(.07,.055,.062)+vec3(1.,.96,.95)*key*shine+vec3(.93,.07,.11)*rim*.8*red;
  g=mix(g,k,m);
}
void main(){
  vec2 st=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size; float wide=size.x/size.y;
  vec2 mic=vec2(wide*.745+.03,.3);
  // The camera: a slow push in, a breath of hand-held sway, and scrolling walks up to the microphone
  float zoom=1.+.05*(1.-exp(-t*.1))+.35*push;
  vec2 p=mic+(st*vec2(wide,1.)-mic)/zoom;
  vec2 sway=vec2(sin(t*.23)+.5*sin(t*.41),cos(t*.19))*.003+look*vec2(.016,.009);
  vec2 far=p+sway*.35, mid=p-sway*.5, near=p-sway*1.9;
  red=smoothstep(.5,2.6,t);

  // The studio
  float fog=fbm(far*vec2(1.7,2.6)+vec2(-t*.05,t*.015)+fbm(far*2.-t*.03));
  vec3 g=mix(vec3(.972,.885,.90),vec3(1.,.965,.968),smoothstep(.25,.75,fog));
  g=mix(g,vec3(1.,.972,.974),smoothstep(.55,.95,st.y)*.8);

  // White lamps, upper left
  float on1=smoothstep(.1,.9,t), on2=smoothstep(.4,1.2,t), on3=smoothstep(.7,1.5,t), w=sin(t*.21)*.07;
  vec2 L1=vec2(wide*.10,-.05), L2=vec2(wide*.27,-.03), L3=vec2(wide*.47,.07);
  float white=on1*beam(far,L1,.86+w,.10,1.5)+on2*beam(far,L2,.92-w*.8,.085,1.4)+on3*beam(far,L3,.62+w*.9,.075,1.1);
  g=mix(g,vec3(1.),clamp(white*(.45+.9*fog),0.,1.));

  // Red beams crossing behind the microphone
  float b1=beam(far,vec2(wide*.93,-.12),2.12+sin(t*.31)*.12,.045,1.3), b2=beam(far,vec2(wide*1.02,-.1),2.42-sin(t*.27+1.)*.1,.034,1.2), b3=beam(far,vec2(wide*.60,-.12),1.02+sin(t*.24+2.)*.12,.032,1.1);
  float dye=(b1+b2*.8+b3*.7)*(.2+.95*fog)*red;

  // Red smoke rolling out from behind it
  vec2 k=mid-mic-vec2(.10,.24); 
  vec2 warp=vec2(fbm(k*1.9+vec2(0.,t*.07)),fbm(k*1.9+vec2(5.2,1.3-t*.05)));
  vec2 flow=k*2.1+warp*2.3+vec2(-t*.045,t*.08);
  float n=fbm(flow), lit=clamp((n-fbm(flow+vec2(.16,.2)))*2.6+.5,0.,1.);
  float room=1.-smoothstep(.0,.35+.5*red,length(k*vec2(.78,1.05)));
  float body=smoothstep(.36,.8,n*.8+room*.5)*smoothstep(0.,.55,room)*red;
  vec3 smoke=mix(vec3(.70,.015,.05),vec3(1.,.22,.26),lit);
  smoke=mix(smoke,vec3(1.,.62,.64),smoothstep(.72,1.,lit)*.7);
  g*=exp(-dye*vec3(.05,1.5,1.3));
  g=mix(g,smoke,1.-exp(-body*2.7));
  g=mix(g,vec3(1.,.80,.81),clamp((b1+b2)*red*body*.55*fog,0.,1.)); // light through the smoke

  // The lamps themselves, with a long streak
  g=mix(g,vec3(1.),on3*clamp(exp(-abs(far.y-L3.y)*190.)*exp(-abs(far.x-L3.x)*2.6)*.9+exp(-dot(far-L3,far-L3)*1500.)*1.4+exp(-dot(far-L3,far-L3)*90.)*.6,0.,1.));

  // Specks drifting, nearer ones larger and softer
  for(int i=0;i<3;i++){ float f=float(i); vec2 c=(p-sway*(f*1.1-.3))*(13.-f*4.)+vec2(t*(.05+.02*f),-t*(.07+.02*f)); vec2 id=floor(c);
    float big=.02+.05*hash(id+3.)*(.6+.4*f); vec2 at=fract(c)-.5-(vec2(hash(id),hash(id+9.))-.5)*.7;
    float speck=smoothstep(big,big*(.75-.25*f),length(at))*step(.74,hash(id+5.))*(.55+.45*sin(t*(.5+hash(id+7.))+f));
    g=mix(g,mix(vec3(.90,.12,.18),vec3(1.,.72,.73),clamp(body*2.,0.,1.)),speck*red*(.38-.07*f)); }

  // The microphone comes into focus out of the fog
  float focus=smoothstep(.2,1.9,t); soft=1.1/(size.y*zoom)+.03*(1.-focus)*(1.-focus);
  vec3 m=g; vec2 u=normalize(vec2(-.80,.60)), v=vec2(-u.y,u.x), tail=mic+u*.235, grip=mic+u*.150;
  float hang=near.y-tail.y, cx=tail.x-.012-.034*max(hang,0.)*5.5*exp(1.-max(hang,0.)*5.5)+.03*smoothstep(.1,.9,hang)+.0025*sin(t*.7+near.y*5.);
  if(hang>-.005) m=mix(m,vec3(.09,.05,.06)+vec3(.5,.04,.07)*red*.35,1.-smoothstep(.0032-soft*.5,.0032+soft,abs(near.x-cx)));
  rod(m,near,vec2(grip.x,grip.y+.02),vec2(grip.x,1.2),.0085,.0085,.95);
  rod(m,near,vec2(grip.x,.735),vec2(grip.x,.80),.0145,.0145,.7);
  rod(m,near,tail+u*.012,tail-u*.01,.011,.013,.8);
  rod(m,near,tail,mic+u*.045,.0165,.034,.42);
  rod(m,near,grip+vec2(0.,.028),grip-u*.022,.017,.031,.3);
  rod(m,near,mic+u*.046-v*.022,mic+u*.046+v*.022,.0165,.0165,.9);
  vec2 e=near-mic; float r=.052, l=length(e);
  float ball=1.-smoothstep(r-soft,r+soft,l);
  if(ball>0.){ vec3 nn=vec3(e/r,sqrt(max(0.,1.-l*l/(r*r)))); vec2 mesh=vec2(asin(clamp(dot(nn.xy,u),-1.,1.)),asin(clamp(dot(nn.xy,v),-1.,1.)))*15.;
    vec2 wire=abs(fract(vec2(mesh.x+mesh.y,mesh.x-mesh.y))-.5); float net=mix(.55,smoothstep(.20,.40,max(wire.x,wire.y)),smoothstep(500.,900.,size.y*zoom));
    float key=pow(max(dot(nn,normalize(vec3(-.6,-.55,.6))),0.),4.), rim=pow(max(dot(nn,normalize(vec3(.9,.15,.2))),0.),2.6);
    vec3 grille=mix(vec3(.035,.02,.026),vec3(.20,.165,.175)+vec3(.92,.9,.9)*key+vec3(.95,.08,.12)*rim*red,net);
    m=mix(m,grille,ball); }
  g=mix(g,m,focus);
  // Smoke passes in front too
  g=mix(g,mix(smoke,vec3(1.,.5,.53),.35),smoothstep(.45,.95,fbm(near*2.4+warp*1.4+vec2(-t*.09,t*.05)))*smoothstep(.45,.85,near.y)*smoothstep(.55,.0,abs(near.x-mic.x-.02))*.75*red);

  g=mix(g,vec3(1.,.965,.97),.75*push);
  g+=(hash(gl_FragCoord.xy+fract(t*7.)*91.)-.5)*.018;
  o=vec4(clamp(g,0.,1.),1.);
}`

/** newsac.mn's stage as a living shot. The <picture> inside stays for no script, no WebGL, slow machines and reduced motion. */
export function Stage({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLElement>(null)
  const film = useRef<HTMLCanvasElement>(null)

  // The bar lies over the picture until the page moves on
  useEffect(() => {
    const el = box.current!
    const root = document.documentElement
    const seen = new IntersectionObserver(([e]) => { root.toggleAttribute('data-past', !e.isIntersecting) }, { rootMargin: '-80px 0px 0px 0px' })
    seen.observe(el)
    return () => { seen.disconnect(); root.removeAttribute('data-past') }
  }, [])

  useEffect(() => {
    const el = box.current!
    const canvas = film.current!
    if (!matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)').matches) return
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
    if (!gl) return
    let raf = 0
    let over = false
    let visible = true
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    const still = () => { over = true; stop(); delete canvas.dataset.on; el.style.removeProperty('--push') }

    const begin = () => {
      if (over) return
      const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
      const prog = gl.createProgram()!
      gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.warn('stage', gl.getProgramInfoLog(prog))
      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const a = gl.getAttribLocation(prog, 'a')
      gl.enableVertexAttribArray(a)
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
      const u = Object.fromEntries(['size', 'look', 't', 'push'].map((n) => [n, gl.getUniformLocation(prog, n)]))

      // Pixels drawn, lowered when the machine cannot keep up
      let most = 1_500_000
      let t = 0
      let last = 0
      let slow = 0
      let frames = 0
      const at = { x: 0, y: 0 }
      const eye = { x: 0, y: 0 }
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const gap = last ? now - last : 16
        last = now
        // The lights wait for the curtain
        if (document.documentElement.dataset.intro !== 'play') t += Math.min(gap, 50) / 1000
        if (gap < 400 && ++frames > 20) {
          slow = slow * 0.95 + gap * 0.05
          if (slow > 30 && frames > 80) {
            if (most < 400_000) return still()
            most *= 0.5
            frames = 0
            slow = 0
          }
        }
        const { clientWidth: w, clientHeight: h } = canvas
        const k = Math.min(devicePixelRatio, Math.sqrt(most / (w * h)))
        const W = Math.round(w * k)
        const H = Math.round(h * k)
        if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H) }
        eye.x += (at.x - eye.x) * 0.045
        eye.y += (at.y - eye.y) * 0.045
        const push = Math.min(1, Math.max(0, scrollY / h))
        el.style.setProperty('--push', push.toFixed(3))
        gl.uniform2f(u.size, W, H)
        gl.uniform2f(u.look, eye.x, eye.y)
        gl.uniform1f(u.t, t)
        gl.uniform1f(u.push, push)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        canvas.dataset.on = ''
      }
      const run = () => {
        stop()
        last = 0
        if (visible && !document.hidden && !over) raf = requestAnimationFrame(frame)
      }
      const move = (e: PointerEvent) => { at.x = (e.clientX / innerWidth) * 2 - 1; at.y = (e.clientY / innerHeight) * 2 - 1 }
      const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run() })
      seen.observe(el)
      addEventListener('pointermove', move, { passive: true })
      document.addEventListener('visibilitychange', run)
      clean = () => {
        seen.disconnect()
        removeEventListener('pointermove', move)
        document.removeEventListener('visibilitychange', run)
      }
    }
    let clean = () => {}
    canvas.addEventListener('webglcontextlost', still)
    begin()
    return () => {
      still()
      clean()
      canvas.removeEventListener('webglcontextlost', still)
    }
  }, [])

  return (
    <section ref={box} className="stage" aria-label="Newsac Korea">
      {children}
      <canvas ref={film} aria-hidden="true" />
    </section>
  )
}
