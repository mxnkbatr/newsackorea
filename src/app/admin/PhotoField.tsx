'use client'
import Image from 'next/image'
import { useState } from 'react'
import { shrink } from '@/lib/shrink'
import { photoFromUrl, uploadPhoto, type Result } from './actions'

/** Sends a picked or pasted photo. Never throws. */
export async function sendPhoto(file: File): Promise<Result<{ url: string }>> {
  try {
    const form = new FormData()
    form.set('photo', await shrink(file))
    return await uploadPhoto(form)
  } catch {
    return { ok: false, error: 'Энэ зургийг илгээж чадсангүй. JPG эсвэл PNG зураг сонгоод дахин оролдоно уу.' }
  }
}
export const ACCEPT = 'image/jpeg,image/png,image/webp'

/** A story's photo three ways: a link, a file, or Ctrl+V of a copied picture */
export function PhotoField({ url, onChange, disabled, onBusy }: { url: string; onChange: (url: string, from?: string) => void; disabled?: boolean; onBusy?: (busy: boolean) => void }) {
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const off = disabled || busy

  async function run(job: Promise<Result<{ url: string }>>, from?: string) {
    setBusy(true)
    onBusy?.(true)
    setError('')
    const r = await job.catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Дахин оролдоно уу.' }))
    setBusy(false)
    onBusy?.(false)
    if (!r.ok) return setError(r.error)
    setLink('')
    onChange(r.url, from)
  }
  const pull = (v: string) => { if (v.trim() && !off) void run(photoFromUrl(v), v.trim()) }

  return (
    <div className="photo-field" onPaste={(e) => {
      const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
      const text = e.clipboardData.getData('text').trim()
      if (off) return
      if (file) { e.preventDefault(); void run(sendPhoto(file)) }
      else if (/^https:\/\/\S+$/.test(text)) { e.preventDefault(); setLink(text); pull(text) }
    }}>
      <span className="photo-frame" data-busy={busy}>
        {url ? <Image src={url} alt="" fill sizes="(max-width: 960px) 100vw, 360px" /> : <span>{busy ? 'Зураг татаж байна…' : 'Зураггүй'}</span>}
      </span>
      <input type="url" inputMode="url" value={link} disabled={off} aria-label="Зургийн URL" placeholder="Зургийн URL буулгах" onChange={(e) => setLink(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); pull(link) } }} />
      <div className="tools">
        {link && <button type="button" className="btn main" disabled={off} onClick={() => pull(link)}>{busy ? 'Татаж байна…' : 'URL-аас татах'}</button>}
        <label className="btn pick">
          {busy ? 'Түр хүлээнэ үү…' : url ? 'Файлаар солих' : 'Файл сонгох'}
          <input type="file" accept={ACCEPT} aria-label="Нүүр зураг сонгох" disabled={off} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void run(sendPhoto(f)) }} />
        </label>
        {url && <button type="button" className="btn danger" disabled={off} onClick={() => onChange('')}>Авах</button>}
      </div>
      {error && <p role="alert" className="bad">{error}</p>}
    </div>
  )
}
