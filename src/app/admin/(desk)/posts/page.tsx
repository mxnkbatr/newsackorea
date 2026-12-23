import Link from 'next/link'
import { captionOf, type Post } from '@/lib/robot/run'
import { requireStaff } from '@/lib/staff'
import { stamp } from '@/lib/time'
import { Act } from './Act'
import { drawPost, sendPost, skipPost, switchInstagram } from './actions'

export const maxDuration = 120
type Row = Post & { articles: { title: string; status: string } }
const STATE: Record<Post['status'], string> = { new: 'Хүлээж байна', making: 'Зурж байна', ready: 'Бэлэн', posting: 'Илгээж байна', posted: 'Instagram-д гарсан', failed: 'Алдаа гарсан', skipped: 'Алгассан' }

export default async function Posts() {
  const { db, role } = await requireStaff()
  if (!db) return <><div className="desk-head"><h1>Постер</h1></div><p className="note">Туршилтын горимд постер ажиллахгүй.</p></>
  const [posts, robot] = await Promise.all([
    db.from('posts').select('*,articles!inner(title,status)').order('id', { ascending: false }).limit(30).returns<Row[]>(),
    db.from('robot').select('instagram_on,per_day,last_run').maybeSingle<{ instagram_on: boolean; per_day: number; last_run: string | null }>(),
  ])
  if (posts.error || !robot.data) return <><div className="desk-head"><h1>Постер</h1></div><p className="warn">Постерын хүснэгт алга. Supabase дээр supabase/posts.sql-ийг ажиллуулна уу.</p></>
  const on = robot.data.instagram_on
  return (
    <>
      <div className="desk-head"><h1>Постер</h1></div>
      <section className="robot">
        <p><b>Instagram автомат: {on ? 'асаалттай' : 'унтраалттай'}</b><br />{on ? `Өдөрт хамгийн ихдээ ${robot.data.per_day} пост, 2 цаг тутам нэг.` : 'Постер зурна, гэхдээ өөрөө илгээхгүй.'} {robot.data.last_run ? `Сүүлд ажилласан: ${stamp(robot.data.last_run)} (Сөүл)` : 'Автомат цаг хараахан ажиллаагүй.'}</p>
        {role === 'owner' && <Act run={switchInstagram.bind(null, !on)} label={on ? 'Зогсоох' : 'Асаах'} busy="Түр хүлээнэ үү" main={!on} ask={on ? undefined : 'Асаавал бэлэн постерууд @newsackorea дээр асуулгүй гарна. Асаах уу?'} />}
      </section>
      {posts.data.length === 0 && <p className="note">Постер алга. Мэдээтэй хамт hook үгсийг нь оруулахад энд гарна.</p>}
      {posts.data.map((p) => (
        <article key={p.id} className="post">
          <h2 lang="ko"><Link href={`/admin/edit/${p.article_id}`}>{p.articles.title}</Link></h2>
          <p><span className="state" data-s={p.status === 'posted' ? 'live' : p.status === 'ready' ? 'scheduled' : 'draft'}>{STATE[p.status]}</span>{p.articles.status === 'draft' && ', мэдээ нь ноорог'}{p.posted_at && `, ${stamp(p.posted_at)}`}</p>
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
      ))}
    </>
  )
}
