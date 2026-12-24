'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const PLACES = [
  { href: '/admin', label: 'Мэдээ', icon: <path d="M4 5h12v14H6a2 2 0 0 1-2-2ZM16 9h4v8a2 2 0 0 1-2 2h-2M7.500 9h5M7.500 13h5" /> },
  { href: '/admin/grok', label: 'Буулгах', icon: <path d="M9 4h6v3H9ZM9 5.500H6V20h12V5.500h-3M12 10.500v6M9.500 14l2.500 2.500 2.500-2.500" /> },
  { href: '/admin/edit/new', label: 'Бичих', icon: <path d="M4 20h4L19 9l-4-4L4 16ZM13 7l4 4" /> },
  { href: '/admin/front', label: 'Нүүр', icon: <path d="M4 11.500 12 4l8 7.500V20h-5.500v-5h-5v5H4Z" /> },
  { href: '/admin/posts', label: 'Постер', icon: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="m5 17 5-5 4 4 2-2 3.500 3.500" /></> },
]

/** The same menu twice, as on the site: centred on desktop, floating at the bottom of a phone */
export function DeskNav({ dock }: { dock?: boolean }) {
  const path = usePathname()
  const here = (href: string) => (path === href || (href === '/admin' && /^\/admin\/edit\/\d/.test(path)) ? ('page' as const) : undefined)
  return (
    <nav className={dock ? 'dock' : 'bar'} aria-label={dock ? 'Доод цэс' : 'Цэс'}>
      {PLACES.map((p) => (
        <Link key={p.href} href={p.href} aria-current={here(p.href)}>
          {dock && <span className="dock-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p.icon}</svg></span>}
          {p.label}
        </Link>
      ))}
    </nav>
  )
}
