'use client'
import { useState } from 'react'
import { FRONT_SIZE } from '@/lib/config'
import { saveFront } from '../../actions'

export function FrontOrder({ stories, start }: { stories: { id: number; title: string }[]; start: number[] }) {
  const [ids, setIds] = useState(start.slice(0, FRONT_SIZE))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const name = (id: number) => stories.find((s) => s.id === id)?.title ?? ''
  const change = (next: number[]) => { setIds(next); setMsg(null) }
  const up = (i: number) => { const n = [...ids]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; change(n) }

  async function save() {
    setBusy(true)
    const r = await saveFront(ids).catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Дахин оролдоно уу.' }))
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: 'Нүүр хуудсыг шинэчиллээ.' } : { ok: false, text: r.error })
  }

  return (
    <>
      <div className="desk-head"><h1>Нүүр хуудас</h1></div>
      <div className="panel">
      <p className="hint">Эхнийх нь том зурагтай гарна. Хоосон байрыг хамгийн сүүлийн мэдээ өөрөө дүүргэнэ.</p>
      <ol className="order">
        {ids.map((id, i) => (
          <li key={id}>
            <b>{i + 1}</b><span lang="ko">{name(id)}</span>
            <span className="tools">
              <button type="button" className="btn" disabled={i === 0} aria-label={`Дээшлүүлэх: ${name(id)}`} onClick={() => up(i)}>↑</button>
              <button type="button" className="btn danger" aria-label={`Хасах: ${name(id)}`} onClick={() => change(ids.filter((x) => x !== id))}>Хасах</button>
            </span>
          </li>
        ))}
      </ol>
      {ids.length < FRONT_SIZE && (
        <div className="field">
          <label htmlFor="add">Мэдээ нэмэх</label>
          <select id="add" value="" onChange={(e) => change([...ids, Number(e.target.value)])}>
            <option value="" disabled>Сонгох</option>
            {stories.filter((s) => !ids.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
      )}
      </div>
      <div className="savebar">
        <button type="button" className="btn main" disabled={busy} onClick={() => void save()}>Нүүр хуудсыг хадгалах</button>
        <span role={msg && !msg.ok ? 'alert' : 'status'} className={msg && !msg.ok ? 'bad' : undefined}>{msg?.text}</span>
      </div>
    </>
  )
}
