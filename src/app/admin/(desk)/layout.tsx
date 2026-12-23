import Link from 'next/link'
import { Mark } from '@/components/Mark'
import { requireStaff } from '@/lib/staff'
import { signOut } from '../actions'

export default async function Desk({ children }: { children: React.ReactNode }) {
  const me = await requireStaff()
  return (
    <>
      <header className="desk-top">
        <Link href="/admin"><Mark className="mark" />Мэдээ</Link>
        <Link href="/admin/grok">Grok</Link>
        <Link href="/admin/front">Нүүр хуудас</Link>
        <Link href="/admin/posts">Постер</Link>
        <a href="/" target="_blank">Сайт харах</a>
        {!me.local && <form action={signOut}><button>Гарах</button></form>}
      </header>
      <main className="desk">
        {me.local && <p className="warn">Туршилтын горим: мэдээлэл зөвхөн энэ компьютерт хадгалагдана.</p>}
        {children}
      </main>
    </>
  )
}
