import type { Post } from '@/lib/robot/run'
import { requireStaff } from '@/lib/staff'
import { stamp } from '@/lib/time'
import { Act } from './Act'
import { switchInstagram } from './actions'
import { PostCard } from './PostCard'

export const maxDuration = 120
type Row = Post & { articles: { title: string; status: string } }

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
      <section className="robot panel">
        <p><b>Instagram автомат: {on ? 'асаалттай' : 'унтраалттай'}</b><br />{on ? `Өдөрт хамгийн ихдээ ${robot.data.per_day} пост, 2 цаг тутам нэг.` : 'Постер зурна, гэхдээ өөрөө илгээхгүй.'} {robot.data.last_run ? `Сүүлд ажилласан: ${stamp(robot.data.last_run)} (Сөүл)` : 'Автомат цаг хараахан ажиллаагүй.'}</p>
        {role === 'owner' && <Act run={switchInstagram.bind(null, !on)} label={on ? 'Зогсоох' : 'Асаах'} busy="Түр хүлээнэ үү" main={!on} ask={on ? undefined : 'Асаавал бэлэн постерууд @newsackorea дээр асуулгүй гарна. Асаах уу?'} />}
      </section>
      {posts.data.length === 0 && <p className="note">Постер алга. Мэдээтэй хамт hook үгсийг нь оруулахад энд гарна.</p>}
      {posts.data.map((p) => (
        <PostCard key={p.id} p={p} title={p.articles.title} draft={p.articles.status === 'draft'} />
      ))}
    </>
  )
}
