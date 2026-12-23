'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { categoryLabel } from '@/lib/config'
import { parseGrok } from '@/lib/grok'
import { GROK_PROMPT } from '@/lib/grok-prompt'
import { saveGrok } from './actions'

export function Paste() {
  const router = useRouter()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const { story: s, stop, look } = parseGrok(text)
  const put = (t: string) => { setText(t); setError('') }

  async function paste() {
    try { put(await navigator.clipboard.readText()) } catch { setError('Browser зөвшөөрсөнгүй. Доорх талбарт гараараа буулгана уу.') }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(GROK_PROMPT); setCopied('Хууллаа. Grok-ийн group chat-даа буулгана уу.') } catch { setCopied('Хуулж чадсангүй. Доорх текстийг сонгоод хуулна уу.') }
  }
  async function save() {
    setBusy(true)
    setError('')
    const r = await saveGrok(text).catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Орсон эсэхийг «Мэдээ» хуудаснаас шалгаад дахин оролдоно уу.' }))
    if (r.ok) return router.push(`/admin/edit/${r.id}`)
    setError(r.error)
    setBusy(false)
  }

  return (
    <>
      <div className="desk-head"><h1>Grok-оос оруулах</h1></div>
      <div className="field">
        <label htmlFor="grok">Мэдээчийн хариуг бүтнээр нь буулгана</label>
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
          <article className="grok">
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
          <div className="savebar">
            <button type="button" className="btn main" disabled={busy || stop.length > 0} onClick={() => void save()}>{busy ? 'Оруулж байна…' : 'Ноорогт оруулах'}</button>
            <span role="status">{stop.length ? 'Дээрх алдааг текст дотор нь засаад үргэлжлүүлнэ.' : 'Дараагийн хуудсанд постер зураад нийтэлнэ.'}</span>
          </div>
        </>
      )}

      <details className="post">
        <summary>Grok-ийн заавар</summary>
        <p>Group chat-даа нэг удаа явуулна. Дараа нь «мэдээ» гэж бичээд, сонгосон сэдвийнхээ хариуг энд буулгана.</p>
        <div className="tools"><button type="button" className="btn" onClick={() => void copy()}>Заавар хуулах</button><span role="status">{copied}</span></div>
        <pre>{GROK_PROMPT}</pre>
      </details>
    </>
  )
}
