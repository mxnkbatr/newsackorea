'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIES } from '@/lib/config'
import { shrink } from '@/lib/shrink'
import type { Article, ArticleInput, Status } from '@/lib/types'
import { removeArticle, saveArticle, uploadPhoto } from '../../../actions'

const blank = (author: string): ArticleInput => ({
  title: '', summary: '', body: '', category: CATEGORIES[0].slug, cover_url: '', cover_caption: '', author, status: 'draft', published_at: null,
})
const pick = (a: Article): ArticleInput => ({
  title: a.title, summary: a.summary, body: a.body, category: a.category, cover_url: a.cover_url, cover_caption: a.cover_caption, author: a.author, status: a.status, published_at: a.published_at,
})

/** The date box works in Seoul time (always UTC+9), whatever the editor's own clock says. */
const toSeoul = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 16) : '')
const fromSeoul = (v: string) => (v ? new Date(`${v}:00+09:00`).toISOString() : null)

export function Editor({ article, canDelete, author }: { article: Article | null; canDelete: boolean; author: string }) {
  const router = useRouter()
  const saved = article ? pick(article) : blank(author)
  const key = `newsackorea-draft-${article?.id ?? 'new'}`
  const [v, setV] = useState(saved)
  const [cover, setCover] = useState(saved.cover_url)
  const [ready, setReady] = useState(false)
  const [restored, setRestored] = useState(false)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  /** A new story that is saved (or a deleted one) must not leave a copy behind while the page changes */
  const leaving = useRef(false)
  // Drawing the poster can give the story its photo: take it over, or the next save would wipe it
  if (cover !== saved.cover_url) {
    setCover(saved.cover_url)
    if (v.cover_url === cover) setV({ ...v, cover_url: saved.cover_url, cover_caption: saved.cover_caption })
  }
  const dirty = JSON.stringify(v) !== JSON.stringify(saved)

  // Unsaved words are kept on this device: phones often drop the page while the photo picker is open
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(key) ?? 'null') as { base: string; v: ArticleInput } | null
      if (d && d.base === (article?.updated_at ?? '')) {
        setV({ ...saved, ...d.v })
        setRestored(true)
      }
    } catch { /* unreadable copy: start from the saved story */ }
    setReady(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => {
    if (!ready || leaving.current) return
    try {
      if (dirty) localStorage.setItem(key, JSON.stringify({ base: article?.updated_at ?? '', v }))
      else localStorage.removeItem(key)
    } catch { /* storage full or blocked */ }
  }, [ready, dirty, v, key, article?.updated_at])

  const set = (patch: Partial<ArticleInput>) => {
    setV((old) => ({ ...old, ...patch }))
    setMsg(null)
  }

  async function save(status: Status) {
    setBusy('save')
    setMsg(null)
    const next = { ...v, status }
    const r = await saveArticle(next, article?.id).catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Текст энэ төхөөрөмж дээр үлдсэн, дахин оролдоно уу.' }))
    setBusy('')
    if (!r.ok) return setMsg({ ok: false, text: r.error })
    leaving.current = !article
    try { localStorage.removeItem(key) } catch { /* ignore */ }
    setRestored(false)
    setV(next)
    setMsg({ ok: true, text: status === 'published' ? 'Нийтэллээ.' : 'Ноорог хадгаллаа.' })
    if (article) router.refresh()
    else router.replace(`/admin/edit/${r.id}`)
  }

  async function photo(file: File | undefined, use: (url: string) => void) {
    if (!file) return
    setBusy('photo')
    setMsg(null)
    try {
      const form = new FormData()
      form.set('photo', await shrink(file))
      const r = await uploadPhoto(form)
      if (r.ok) use(r.url)
      else setMsg({ ok: false, text: r.error })
    } catch {
      setMsg({ ok: false, text: 'Энэ зургийг уншиж чадсангүй. JPG эсвэл PNG зураг сонгоно уу.' })
    }
    setBusy('')
  }

  /** Puts a block on its own lines where the cursor is */
  function insert(block: string) {
    const el = area.current
    setV((old) => {
      const at = el?.selectionStart ?? old.body.length
      const before = old.body.slice(0, at).replace(/\s+$/, '')
      const after = old.body.slice(el?.selectionEnd ?? at).replace(/^\s+/, '')
      return { ...old, body: [before, block, after].filter(Boolean).join('\n\n') }
    })
  }

  async function remove() {
    if (!article || !confirm(`«${article.title}» мэдээг бүр мөсөн устгах уу? Буцаах боломжгүй.`)) return
    setBusy('save')
    const r = await removeArticle(article.id).catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Дахин оролдоно уу.' }))
    if (r.ok) {
      leaving.current = true
      try { localStorage.removeItem(key) } catch { /* ignore */ }
      router.replace('/admin')
    } else {
      setBusy('')
      setMsg({ ok: false, text: r.error })
    }
  }

  const live = article?.status === 'published'
  const accept = 'image/jpeg,image/png,image/webp'
  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(live ? 'published' : 'draft') }}>
      <div className="desk-head">
        <h1>{article ? 'Мэдээ засах' : 'Шинэ мэдээ'}</h1>
        {live && Date.parse(article.published_at!) <= Date.now() && <a className="btn" href={`/news/${article.id}`} target="_blank">Сайт дээр харах</a>}
      </div>
      {restored && dirty && (
        <p className="warn">
          Хадгалаагүй байсан текстийг сэргээлээ.{' '}
          <button type="button" onClick={() => { setV(saved); setRestored(false) }}>Хаяад хадгалсан хувилбар руу буцах</button>
        </p>
      )}
      <div className="field">
        <label htmlFor="title">Гарчиг</label>
        <input id="title" className="title-in" lang="ko" value={v.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="summary">Товч агуулга</label>
        <textarea id="summary" lang="ko" rows={2} value={v.summary} maxLength={600} onChange={(e) => set({ summary: e.target.value })} />
        <small>Нүүр хуудас, хайлт болон хуваалцахад гарчгийн доор харагдана.</small>
      </div>
      <div className="field">
        <span>Нүүр зураг</span>
        <div className="cover-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {v.cover_url && <img src={v.cover_url} alt="" />}
          <div className="tools">
            <label className="btn pick">
              {busy === 'photo' ? 'Илгээж байна…' : v.cover_url ? 'Зураг солих' : 'Зураг сонгох'}
              <input type="file" accept={accept} aria-label="Нүүр зураг сонгох" disabled={!!busy} onChange={(e) => { void photo(e.target.files?.[0], (cover_url) => set({ cover_url })); e.target.value = '' }} />
            </label>
            {v.cover_url && <button type="button" className="btn danger" onClick={() => set({ cover_url: '' })}>Зургийг авах</button>}
          </div>
        </div>
      </div>
      {v.cover_url && (
        <div className="field">
          <label htmlFor="caption">Зургийн тайлбар, эх сурвалж</label>
          <input id="caption" lang="ko" value={v.cover_caption} maxLength={300} onChange={(e) => set({ cover_caption: e.target.value })} />
        </div>
      )}
      <div className="field">
        <label htmlFor="body">Текст</label>
        <div className="tools">
          <button type="button" className="btn" onClick={() => insert('## 소제목')}>Дэд гарчиг</button>
          <button type="button" className="btn" onClick={() => insert('> 인용문')}>Ишлэл</button>
          <label className="btn pick">
            {busy === 'photo' ? 'Илгээж байна…' : 'Зураг нэмэх'}
            <input type="file" accept={accept} aria-label="Текст дотор зураг нэмэх" disabled={!!busy} onChange={(e) => { void photo(e.target.files?.[0], (url) => insert(`![](${url})`)); e.target.value = '' }} />
          </label>
        </div>
        <textarea id="body" ref={area} lang="ko" rows={18} value={v.body} onChange={(e) => set({ body: e.target.value })} />
        <small>Хоосон мөр шинэ догол мөр эхлүүлнэ. Зургийн тайлбарыг [ ] дотор бичнэ. YouTube холбоосыг тусдаа мөрөнд тавихад бичлэг болж гарна.</small>
      </div>
      <div className="two">
        <div className="field">
          <label htmlFor="category">Ангилал</label>
          <select id="category" value={v.category} onChange={(e) => set({ category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="author">Сэтгүүлчийн нэр</label>
          <input id="author" lang="ko" value={v.author} maxLength={80} onChange={(e) => set({ author: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="when">Нийтлэх цаг (Сөүлийн цагаар)</label>
          <input id="when" type="datetime-local" value={toSeoul(v.published_at)} onChange={(e) => set({ published_at: fromSeoul(e.target.value) })} />
          <small>Хоосон бол нийтэлсэн мөчийг авна. Ирээдүйн цаг тавьбал тэр үед өөрөө гарна.</small>
        </div>
      </div>
      <div className="savebar">
        <button type="button" className="btn main" disabled={!!busy} onClick={() => void save('published')}>{live ? 'Өөрчлөлтийг нийтлэх' : 'Нийтлэх'}</button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => void save('draft')}>{live ? 'Сайтаас нуух' : 'Ноорог хадгалах'}</button>
        <span role={msg && !msg.ok ? 'alert' : 'status'} className={msg && !msg.ok ? 'bad' : undefined}>
          {busy === 'save' ? 'Хадгалж байна…' : msg ? msg.text : dirty ? 'Хадгалаагүй өөрчлөлттэй.' : ''}
        </span>
        {canDelete && <button type="button" className="btn danger" disabled={!!busy} onClick={() => void remove()}>Устгах</button>}
      </div>
    </form>
  )
}
