import Link from 'next/link'

export function Pager({ page, more, href }: { page: number; more: boolean; href: (n: number) => string }) {
  if (page === 1 && !more) return null
  return (
    <nav className="pager" aria-label="페이지">
      {page > 1 ? <Link href={href(page - 1)} rel="prev">이전</Link> : <span />}
      <span>{page}페이지</span>
      {more ? <Link href={href(page + 1)} rel="next">다음</Link> : <span />}
    </nav>
  )
}
