import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'

/** 1080×1080 Instagram slides: a hook cover, one fact per slide, then sources and the account. */
export type SlideWords = { hook: string; big: string; unit: string; facts: string[]; source: string; tag: string; credit: string }

const S = 1080
const RED = 'linear-gradient(100deg,#ff0718,#d90000)'
const svg = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`
const CORNER = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="222"><defs><linearGradient id="r"><stop stop-color="#ff0718"/><stop offset="1" stop-color="#d90000"/></linearGradient></defs><path d="M0 0H256L0 222Z" fill="url(#r)"/></svg>`)
const BADGE = svg('<svg xmlns="http://www.w3.org/2000/svg" width="450" height="58"><g fill="#e3101c"><path d="M14 0h8L8 58H0ZM30 0h8L24 58h-8ZM46 0h8L40 58h-8ZM62 0H450L436 58H48Z"/></g></svg>')

let fonts: Promise<{ name: string; data: Buffer; weight: 700 | 900; style: 'normal' }[]> | undefined
const load = () =>
  (fonts ??= Promise.all([
    readFile(path.join(process.cwd(), 'assets/fonts/Pretendard-Black.otf')).then((data) => ({ name: 'P', data, weight: 900 as const, style: 'normal' as const })),
    readFile(path.join(process.cwd(), 'assets/fonts/Pretendard-Bold.otf')).then((data) => ({ name: 'P', data, weight: 700 as const, style: 'normal' as const })),
    readFile(path.join(process.cwd(), 'assets/fonts/Unbounded-Black.ttf')).then((data) => ({ name: 'U', data, weight: 900 as const, style: 'normal' as const })),
  ]))

/** Width of a line in ems. Slightly generous, so words never touch the edge. */
export const ems = (s: string) =>
  [...s].reduce((w, c) => w + (/[ㄱ-힣一-龥]/.test(c) ? 0.87 : /[A-Z%&@]/.test(c) ? 0.7 : /[\s.,:;'’‘!·]/.test(c) ? 0.27 : 0.62), 0)

/** Splits words over `n` lines so that the longest line is as short as possible. Never breaks inside a word. */
export function balance(text: string, n: number): string[] {
  const words = text.trim().split(/\s+/)
  let best = [words.join(' ')]
  const widest = (ls: string[]) => Math.max(...ls.map(ems))
  const walk = (from: number, ls: string[]) => {
    if (from === words.length) { if (widest(ls) < widest(best)) best = ls; return }
    if (ls.length === n) return
    for (let to = from + 1; to <= words.length; to++) walk(to, [...ls, words.slice(from, to).join(' ')])
  }
  if (words.length > 1 && words.length < 14) walk(0, [])
  return best
}
const lines = (text: string, longest: number, max: number) => {
  const given = text.split('\n').map((s) => s.trim()).filter(Boolean)
  if (given.length > 1) return given.slice(0, max)
  for (let n = 1; n < max; n++) { const ls = balance(text, n); if (Math.max(...ls.map(ems)) <= longest) return ls }
  return balance(text, max)
}
const size = (ls: string[], width: number, max: number) => Math.floor(Math.min(max, width / Math.max(...ls.map(ems))))

const box = { display: 'flex', position: 'absolute' } as const
const Img = ({ src, w, h, ...at }: { src: string; w: number; h: number; left?: number; top?: number; right?: number; bottom?: number }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img alt="" src={src} width={w} height={h} style={{ position: 'absolute', ...at }} />
)
const Lines = ({ ls, px, gap = 1.2 }: { ls: string[]; px: number; gap?: number }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    {ls.map((l, i) => <div key={i} style={{ display: 'flex', whiteSpace: 'nowrap', fontSize: px, lineHeight: gap, fontWeight: 900, letterSpacing: '-0.035em' }}>{l}</div>)}
  </div>
)
const Corner = ({ mark }: { mark: string }) => (
  <div style={{ ...box, left: 0, top: 0, width: 256, height: 222 }}><Img src={CORNER} w={256} h={222} left={0} top={0} /><Img src={mark} w={90} h={106} left={22} top={18} /></div>
)
const Badge = ({ text }: { text: string }) => (
  <div style={{ display: 'flex', position: 'relative', width: 450, height: 58, marginTop: 30 }}>
    <Img src={BADGE} w={450} h={58} left={0} top={0} />
    <div style={{ ...box, left: 48, top: 0, width: 400, height: 58, alignItems: 'center', justifyContent: 'center', fontFamily: 'U', fontSize: 31, color: '#fff', letterSpacing: '-0.02em' }}>{text}</div>
  </div>
)

function Cover({ w, photo, mark }: { w: SlideWords; photo?: string; mark: string }) {
  const hook = lines(w.hook, 11, 3)
  const numSize = Math.min(330, 900 / ([...w.big].reduce((n, c) => n + (/[.,:]/.test(c) ? 0.38 : /[-–]/.test(c) ? 0.62 : 0.95), 0) || 1))
  return (
    <div style={{ display: 'flex', position: 'relative', width: S, height: S, background: '#0b0506', color: '#fff', fontFamily: 'P' }}>
      {photo ? <Img src={photo} w={S} h={S} left={0} top={0} /> : <div style={{ ...box, left: 0, top: 0, width: S, height: S, background: 'radial-gradient(ellipse 75% 62% at 62% 38%,#d20f1b,#7d0610 46%,#1d0406 78%,#0b0506)' }} />}
      {!photo && w.big && (
        <div style={{ ...box, left: 0, top: 120, width: S, height: 490, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', fontFamily: 'U', fontSize: numSize, lineHeight: 1, letterSpacing: '-0.045em' }}>{w.big}</div>
          {w.unit && <div style={{ display: 'flex', fontSize: 84, fontWeight: 900, marginTop: 6, letterSpacing: '-0.03em' }}>{w.unit}</div>}
        </div>
      )}
      <div style={{ ...box, left: 0, top: 0, width: S, height: S, background: photo ? 'linear-gradient(0deg,#050203 12%,rgba(5,2,3,0.88) 30%,rgba(5,2,3,0) 60%)' : 'linear-gradient(0deg,#050203 14%,rgba(5,2,3,0.8) 28%,rgba(5,2,3,0) 44%)' }} />
      <Corner mark={mark} />
      <div style={{ ...box, right: 52, top: 50, padding: '10px 30px', borderRadius: 99, background: '#fff', color: '#17161a', fontSize: 32, fontWeight: 900 }}>{w.tag}</div>
      <div style={{ ...box, left: 0, width: S, bottom: 84, flexDirection: 'column', alignItems: 'center' }}>
        <Lines ls={hook} px={size(hook, 960, 104)} gap={1.18} />
        <Badge text="NEWSAC KOREA" />
      </div>
      <div style={{ ...box, left: 0, width: S, bottom: 28, justifyContent: 'center', fontSize: 20, fontWeight: 700, color: 'rgba(255,255,255,0.72)' }}>{photo ? `사진: ${w.credit}` : ''}</div>
    </div>
  )
}

function Fact({ text, n, of, tag, mark }: { text: string; n: number; of: number; tag: string; mark: string }) {
  const ls = lines(text, 8, 5)
  return (
    <div style={{ display: 'flex', position: 'relative', width: S, height: S, background: '#fff', color: '#000', fontFamily: 'P' }}>
      <Corner mark={mark} />
      <div style={{ ...box, right: 56, top: 54, fontSize: 34, fontWeight: 900, color: '#e3101c' }}>{tag}</div>
      <div style={{ ...box, left: 0, top: 200, width: S, height: 700, alignItems: 'center', justifyContent: 'center' }}><Lines ls={ls} px={size(ls, 920, 116)} gap={1.34} /></div>
      <div style={{ ...box, left: 72, right: 72, bottom: 72, height: 12 }}>
        {Array.from({ length: of }, (_, i) => <div key={i} style={{ display: 'flex', flex: 1, height: 12, marginRight: i < of - 1 ? 12 : 0, background: i < n ? '#e3101c' : '#e6e6ea' }} />)}
      </div>
    </div>
  )
}

const End = ({ source, mark }: { source: string; mark: string }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: S, height: S, background: RED, color: '#fff', fontFamily: 'P' }}>
    <div style={{ display: 'flex', position: 'relative', width: 172, height: 206, marginBottom: 54 }}><Img src={mark} w={172} h={203} left={0} top={0} /></div>
    <Lines ls={['다음 소식도', '가장 먼저 보려면']} px={96} />
    <div style={{ display: 'flex', marginTop: 46, padding: '20px 44px', borderRadius: 99, background: '#fff', color: '#d90000', fontSize: 46, fontWeight: 900 }}>@newsackorea 팔로우</div>
    {source && <div style={{ display: 'flex', marginTop: 70, maxWidth: 900, textAlign: 'center', fontSize: 28, fontWeight: 700 }}>{`출처: ${source}`}</div>}
  </div>
)

/** Crops to the square around the face or the busiest part, and drops the camera's hidden data. */
export const square = (photo: Buffer) => sharp(photo).rotate().resize(S, S, { fit: 'cover', position: sharp.strategy.attention }).jpeg({ quality: 90 }).toBuffer()

export async function drawSlides(w: SlideWords, photo?: Buffer): Promise<Buffer[]> {
  const src = photo && `data:image/jpeg;base64,${(await square(photo)).toString('base64')}`
  const facts = w.facts.map((f) => f.trim()).filter(Boolean)
  const mark = `data:image/png;base64,${(await readFile(path.join(process.cwd(), 'assets/mark.png'))).toString('base64')}`
  const pages = [<Cover key="c" w={w} photo={src} mark={mark} />, ...facts.map((f, i) => <Fact key={i} text={f} n={i + 1} of={facts.length} tag={w.tag} mark={mark} />), <End key="e" source={w.source} mark={mark} />]
  const font = await load()
  const out: Buffer[] = []
  for (const page of pages) {
    const png = await new ImageResponse(page, { width: S, height: S, fonts: font }).arrayBuffer()
    out.push(await sharp(Buffer.from(png)).flatten({ background: '#fff' }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer())
  }
  return out
}
