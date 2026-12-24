'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { categoryLabel } from '@/lib/config'
import { parseGrok } from '@/lib/grok'
import { GROK_PROMPT } from '@/lib/grok-prompt'
import { photoFromUrl } from '../../actions'
import { PhotoField } from '../../PhotoField'
import { saveGrok } from './actions'

export function Paste() {
  const router = useRouter()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const { story: s, stop, look } = parseGrok(text)
  const [cover, setCover] = useState('')
  const [by, setBy] = useState('')
  const [pulling, setPulling] = useState(false)
  /** The link last asked for: a slow photo must not land on the next story */
  const asked = useRef('')
  const put = (t: string) => {
    setText(t)
    setError('')
    const next = parseGrok(t).story
    if (next.photo === asked.current) return
    // The answer names its own photo: fetch it straight away
    asked.current = next.photo
    setCover('')
    setBy(next.photoBy)
    if (!next.photo) return setPulling(false)
    setPulling(true)
    void photoFromUrl(next.photo).catch(() => ({ ok: false as const, error: 'Зураг татаж чадсангүй. Доор өөр зураг оруулна уу.' })).then((r) => {
      if (asked.current !== next.photo) return
      setPulling(false)
      if (r.ok) setCover(r.url)
      else setError(r.error)
    })
  }

  async function paste() {
    try { put(await navigator.clipboard.readText()) } catch { setError('Browser зөвшөөрсөнгүй. Доорх талбарт гараараа буулгана уу.') }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(GROK_PROMPT); setCopied('Хууллаа. Grok эсвэл Duet-ийн чатдаа буулгана уу.') } catch { setCopied('Хуулж чадсангүй. Доорх текстийг сонгоод хуулна уу.') }
  }
  async function save(publish: boolean) {
    if (publish && look.length && !confirm(`${look.join('\n')}\n\nТэгсэн ч нийтлэх үү?`)) return
    setBusy(true)
    setError('')
    const r = await saveGrok(text, { cover_url: cover, cover_caption: cover ? by : '', publish }).catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Орсон эсэхийг «Мэдээ» хуудаснаас шалгаад дахин оролдоно уу.' }))
    if (r.ok) return router.push(`/admin/edit/${r.id}`)
    setError(r.error)
    setBusy(false)
  }

  return (
    <>
      <div className="desk-head"><h1>Хариу буулгах</h1></div>
      <div className="field panel">
        <label htmlFor="grok">Grok эсвэл Claude Duet-ийн хариуг бүтнээр нь буулгана</label>
        <div className="tools">
          <button type="button" className="btn main" disabled={busy} onClick={() => void paste()}>Хуулснаа буулгах</button>
          {text && <button type="button" className="btn" disabled={busy} onClick={() => put('')}>Цэвэрлэх</button>}
        </div>
        <textarea id="grok" rows={text ? 8 : 5} value={text} disabled={busy} onChange={(e) => put(e.target.value)} placeholder="ГАРЧИГ: ..." />
      </div>
      {error && <p role="alert" className="bad">{error}</p>}

      {text.trim() && (
        <>
          {stop.length > 0 && <div className="warn" role="status"><b>Засах зүйл</b><ul>{stop.map((m) => <li key={m}>{m}</li>)}</ul></div>}
          {look.length > 0 && <div className="robot"><div><b>Анхаарах зүйл</b><ul>{look.map((m) => <li key={m}>{m}</li>)}</ul></div></div>}
          <div className="compose">
          <article className="grok panel">
            <h2 lang="ko">{s.title || 'Гарчиг алга'}</h2>
            <p><b lang="ko">{categoryLabel(s.category) || 'Ангилал алга'}</b></p>
            <p lang="ko">{s.summary}</p>
            <details><summary>Текст, {s.body.length} тэмдэгт</summary><pre lang="ko">{s.body}</pre></details>
            {s.hook && (
              <dl>
                <dt>Постерын hook</dt><dd lang="ko">{s.hook}</dd>
                {s.big && <><dt>Том тоо</dt><dd lang="ko">{s.big} {s.unit}</dd></>}
                {s.facts.length > 0 && <><dt>Баримт</dt><dd lang="ko">{s.facts.join('\n')}</dd></>}
                {s.person && <><dt>Зураг хайх хүн</dt><dd>{s.person}</dd></>}
                {s.caption && <><dt>Instagram тайлбар</dt><dd lang="ko">{s.caption}</dd></>}
              </dl>
            )}
            {s.links.length > 0 && <><b>Эх сурвалж, нээж тулгана уу</b><ul>{s.links.map((l) => <li key={l}><a href={l} target="_blank" rel="noreferrer nofollow">{l}</a></li>)}</ul></>}
          </article>
          <aside className="panel">
            <div className="field">
              <span>Нүүр зураг</span>
              {pulling ? <p role="status">Хариуд байгаа зургийг татаж байна…</p> : <PhotoField url={cover} disabled={busy} onBusy={setBusy} onChange={(u, from) => { setCover(u); if (from && !by) setBy(`출처: ${new URL(from).hostname.replace(/^www\./, '')}`) }} />}
            </div>
            {cover && <div className="field"><label htmlFor="by">Зургийн эх сурвалж</label><input id="by" lang="ko" value={by} maxLength={300} disabled={busy} onChange={(e) => setBy(e.target.value)} /></div>}
          </aside>
          </div>
          <div className="savebar">
            <button type="button" className="btn main" disabled={busy || pulling || stop.length > 0} onClick={() => void save(true)}>{busy ? 'Түр хүлээнэ үү…' : 'Шууд нийтлэх'}</button>
            <button type="button" className="btn" disabled={busy || pulling || stop.length > 0} onClick={() => void save(false)}>Ноорогт</button>
            <span role="status">{stop.length ? 'Дээрх алдааг текст дотор нь засаад үргэлжлүүлнэ.' : cover ? '' : 'Зураггүй бол улаан логотой карт гарна.'}</span>
          </div>
        </>
      )}

      <details className="post panel">
        <summary>Grok, Duet-д өгөх заавар</summary>
        <p>Чатдаа нэг удаа явуулна. Дараа нь «мэдээ» гэж бичээд, сонгосон сэдвийнхээ хариуг энд буулгана.</p>
        <div className="tools"><button type="button" className="btn" onClick={() => void copy()}>Заавар хуулах</button><span role="status">{copied}</span></div>
        <pre>{GROK_PROMPT}</pre>
      </details>
    </>
  )
}
