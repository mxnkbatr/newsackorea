import Link from 'next/link'
import { categoryLabel } from '@/lib/config'
import { requireStaff } from '@/lib/staff'
import { stamp } from '@/lib/time'
import type { ArticleCard } from '@/lib/types'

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
      <div className="desk-head"><h1>Мэдээ</h1><div className="tools"><Link href="/admin/grok" className="btn main">Grok-оос оруулах</Link><Link href="/admin/edit/new" className="btn">Шинэ мэдээ</Link></div></div>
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
        <table>
          <thead><tr><th>Гарчиг</th><th>Ангилал</th><th>Төлөв</th><th>Огноо (Сөүл)</th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td lang="ko"><Link href={`/admin/edit/${a.id}`}>{a.title}</Link></td>
                <td lang="ko" className="nowrap">{categoryLabel(a.category)}</td>
                <td className="nowrap"><span className="state" data-s={state(a)}>{STATE[state(a)]}</span></td>
                <td className="nowrap">{stamp(a.published_at ?? a.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="note">{q ? 'Ийм гарчигтай мэдээ олдсонгүй.' : 'Мэдээ алга. «Шинэ мэдээ» товчоор эхлээрэй.'}</p>
      )}
      {rows.length === 100 && <p className="note">Сүүлийн 100 мэдээ. Хуучныг гарчгаар хайна уу.</p>}
    </>
  )
}
