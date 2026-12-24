import Link from 'next/link'
import { Mark } from '@/components/Mark'
import { requireStaff } from '@/lib/staff'
import { signOut } from '../actions'
import { DeskNav } from '../DeskNav'

export default async function Desk({ children }: { children: React.ReactNode }) {
  const me = await requireStaff()
  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <Link href="/admin" className="brand"><span className="logo"><Mark className="mark" /></span><span>Newsac Korea</span></Link>
          <DeskNav />
          <div className="desk-out">
            <a href="/" target="_blank">Сайт</a>
            {!me.local && <form action={signOut}><button>Гарах</button></form>}
          </div>
        </div>
      </header>
      <main className="desk">
        {me.local && <p className="warn">Туршилтын горим: мэдээлэл зөвхөн энэ компьютерт хадгалагдана.</p>}
        {children}
      </main>
      <DeskNav dock />
    </>
  )
}
