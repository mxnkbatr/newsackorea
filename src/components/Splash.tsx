import { Mark } from './Mark'

const NAME = 'newsackorea.com'

/**
 * newsac.mn's cinema intro in white: a red light runs across, the logo surfaces, the name types in,
 * the curtain opens on the page. Once per visit. Shown only while <html data-intro> is set, so without
 * JavaScript, in the Instagram/Kakao browsers and with reduced motion the page opens straight away.
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="curtain" /><div className="curtain" />
      <div className="splash-stage">
        <div className="splash-glow" />
        <div className="splash-sweep" />
        <div className="splash-mark">
          <span className="logo"><Mark className="mark" /></span>
          <strong>{[...NAME].map((c, i) => <span key={i} style={{ '--i': i } as React.CSSProperties}>{c}</span>)}</strong>
          <small>K-드라마, K-POP, 힙합</small>
        </div>
      </div>
    </div>
  )
}

/** Runs before the first paint, so the page never flashes ahead of the intro */
export const SPLASH_SCRIPT = `(function(){var d=document.documentElement;d.dataset.js='';var k='newsac_intro_seen',t=Date.now();
if(/^\\/admin/.test(location.pathname)||/FBAN|FBAV|Instagram|KAKAOTALK|NAVER\\(inapp|Line\\//i.test(navigator.userAgent)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){return}
function open(){if(d.dataset.intro!=='play')return;d.dataset.intro='open';setTimeout(function(){delete d.dataset.intro},800)}
d.dataset.intro='play';setTimeout(open,1900);
addEventListener('pointerdown',function(){if(Date.now()-t>350)open()});addEventListener('keydown',open)})()`
