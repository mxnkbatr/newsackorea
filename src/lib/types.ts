export type Status = 'draft' | 'published'

export type ArticleInput = {
  title: string
  summary: string
  body: string
  category: string
  cover_url: string
  cover_caption: string
  author: string
  status: Status
  /** ISO time; in the future = scheduled */
  published_at: string | null
}

export type Article = ArticleInput & {
  id: number
  front_rank: number | null
  created_at: string
  updated_at: string
}

/** What lists need. The full text stays out, so pages stay small however long stories are. */
export type ArticleCard = Omit<Article, 'body'>
