import Link from 'next/link'
import { Photo } from '@/components/Story'
import { categoryLabel } from '@/lib/config'
import { requireStaff } from '@/lib/staff'
import { stamp } from '@/lib/time'
import type { ArticleCard } from '@/lib/types'
import { publishDraft } from '../actions'
import { Act } from './posts/Act'

type Props = { searchParams: Promise<{ status?: string; q?: string | string[] }> }

const STATE = { live: 'Нийтэлсэн', scheduled: 'Товлосон', draft: 'Ноорог' }
const state = (a: ArticleCard) => (a.status === 'draft' ? 'draft' : Date.parse(a.published_at!) > Date.now() ? 'scheduled' : 'live')

export default async function Stories({ searchParams }: Props) {
  const me = await requireStaff()
  const sp = await searchParams
  const status = sp.status === 'draft' || sp.status === 'published' ? sp.status : undefined
  const q = (typeof sp.q === 'string' ? sp.q : '').trim().slice(0, 80)
  const rows = await me.store.list({ status, q, limit: 100 })
  return (
    <>
      <div className="desk-head"><h1>Мэдээ</h1><div className="tools"><Link href="/admin/grok" className="btn main">Хариу буулгах</Link><Link href="/admin/edit/new" className="btn">Шинэ мэдээ</Link></div></div>
      <div className="tabs">
        {([[undefined, 'Бүгд'], ['published', 'Нийтэлсэн'], ['draft', 'Ноорог']] as const).map(([s, label]) => (
          <Link key={label} href={s ? `/admin?status=${s}` : '/admin'} aria-current={status === s ? 'page' : undefined}>{label}</Link>
        ))}
        <form>
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" type="search" defaultValue={q} aria-label="Гарчгаар хайх" placeholder="Гарчгаар хайх" />
        </form>
      </div>
      {rows.length ? (
        <ul className="stories-list">
          {rows.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/edit/${a.id}`}>
                <Photo story={a} sizes="112px" />
                <span className="story-text">
                  <b lang="ko">{a.title}</b>
                  <span className="meta"><span className="state" data-s={state(a)}>{STATE[state(a)]}</span><span lang="ko">{categoryLabel(a.category)}</span><time>{stamp(a.published_at ?? a.created_at)}</time>{!a.cover_url && <span className="miss">Зураггүй</span>}</span>
                </span>
              </Link>
              {a.status === 'draft' && <span className="quick"><Act run={publishDraft.bind(null, a.id)} label="Нийтлэх" busy="Түр хүлээнэ үү" main ask={`«${a.title}» мэдээг нийтлэх үү?`} /></span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">{q ? 'Ийм гарчигтай мэдээ олдсонгүй.' : 'Мэдээ алга. «Хариу буулгах» товчоор эхлээрэй.'}</p>
      )}
      {rows.length === 100 && <p className="note">Сүүлийн 100 мэдээ. Хуучныг гарчгаар хайна уу.</p>}
    </>
  )
}
