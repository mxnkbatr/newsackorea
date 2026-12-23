import Link from 'next/link'
import { captionOf, type Post } from '@/lib/robot/run'
import { stamp } from '@/lib/time'
import { Act } from './Act'
import { drawPost, sendPost, skipPost } from './actions'

const STATE: Record<Post['status'], string> = { new: 'Хүлээж байна', making: 'Зурж байна', ready: 'Бэлэн', posting: 'Илгээж байна', posted: 'Instagram-д гарсан', failed: 'Алдаа гарсан', skipped: 'Алгассан' }

/** One poster with its buttons: in the poster list, and under its own story (without `title`) */
export function PostCard({ p, title, draft }: { p: Post; title?: string; draft: boolean }) {
  return (
    <article className="post">
      <h2>{title ? <Link href={`/admin/edit/${p.article_id}`} lang="ko">{title}</Link> : 'Постер'}</h2>
      <p><span className="state" data-s={p.status === 'posted' ? 'live' : p.status === 'ready' ? 'scheduled' : 'draft'}>{STATE[p.status]}</span>{draft && ', мэдээ нь ноорог'}{p.posted_at && `, ${stamp(p.posted_at)}`}</p>
      {p.error && <p className="bad">{p.error}</p>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.slides.length > 0 && <div className="strip" tabIndex={0} role="group" aria-label="Слайдууд">{p.slides.map((s, i) => <img key={s} src={s} alt={`Слайд ${i + 1}`} loading="lazy" />)}</div>}
      <details><summary>Instagram тайлбар</summary><pre lang="ko">{captionOf(p)}</pre></details>
      <div className="tools">
        {p.status !== 'posting' && p.status !== 'posted' && <Act run={drawPost.bind(null, p.id)} label={p.slides.length ? 'Дахин зурах' : 'Постер зурах'} busy="Зурж байна…" main={!p.slides.length} />}
        {p.status === 'ready' && <Act run={sendPost.bind(null, p.id)} label="Instagram-д тавих" busy="Илгээж байна…" main ask="Энэ постыг @newsackorea дээр одоо нийтлэх үү?" />}
        {(p.status === 'ready' || p.status === 'new' || p.status === 'failed') && <Act run={skipPost.bind(null, p.id)} label="Алгасах" busy="Түр хүлээнэ үү" />}
      </div>
    </article>
  )
}
