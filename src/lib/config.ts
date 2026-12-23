export const SITE = {
  name: 'Newsac Korea',
  url: 'https://newsackorea.com',
  description: '연예, K-POP, 힙합, 스타일, 스포츠와 몽골 소식을 전하는 Newsac Korea',
}

/** Sections, in menu order. The slug is stored with each story, so rename labels freely but keep slugs. */
export const CATEGORIES = [
  { slug: 'entertainment', label: '연예' },
  { slug: 'kpop', label: 'K-POP' },
  { slug: 'hiphop', label: '힙합' },
  { slug: 'style', label: '스타일' },
  { slug: 'sports', label: '스포츠' },
  { slug: 'mongolia', label: '몽골' },
] as const

/** Sections in the bottom menu on phones, after 뉴스. The others are in the full menu. */
export const DOCK = ['entertainment', 'kpop', 'hiphop', 'mongolia']

export const categoryLabel = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.label ?? ''
export const isCategory = (slug: string) => CATEGORIES.some((c) => c.slug === slug)

export const PAGE_SIZE = 19
/** Stories an editor can pin to the top of the home page: 1 big + 2, like newsac.mn. */
export const FRONT_SIZE = 3
