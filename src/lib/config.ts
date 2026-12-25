export const SITE = {
  name: 'Newsac Korea',
  // With www: the bare name redirects here, and search engines want the address that answers
  url: 'https://www.newsackorea.com',
  email: 'info@newsac.mn',
  partners: 'partnership@newsac.mn',
  instagram: 'https://www.instagram.com/newsackorea/',
  description: 'K-드라마, K-POP, 힙합, 스타일, 스포츠와 몽골 소식을 전하는 Newsac Korea',
}

/** Sections, in menu order. The slug is stored with each story, so rename labels freely but keep slugs. */
export const CATEGORIES = [
  { slug: 'entertainment', label: 'K-드라마', about: '드라마와 OTT, 예능, 영화, 화제의 배우 소식' },
  { slug: 'kpop', label: 'K-POP', about: '컴백, 차트, 무대와 투어 소식' },
  { slug: 'hiphop', label: '힙합', about: '국내외 래퍼와 새 앨범, 공연 소식' },
  { slug: 'style', label: '스타일', about: '패션, 뷰티와 지금 뜨는 브랜드' },
  { slug: 'sports', label: '스포츠', about: '경기장 안팎의 선수 이야기' },
  { slug: 'mongolia', label: '몽골', about: '몽골 현지에서 전하는 문화와 연예 소식' },
] as const

/** Sections in the bottom menu on phones, after 홈. The others are in the full menu. */
export const DOCK = ['entertainment', 'kpop', 'hiphop', 'mongolia']

export const categoryLabel = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.label ?? ''
export const isCategory = (slug: string) => CATEGORIES.some((c) => c.slug === slug)

/** Full rows of three */
export const PAGE_SIZE = 18
/** Stories an editor can pin to the top of the home page: 1 big + 2, like newsac.mn. */
export const FRONT_SIZE = 3
