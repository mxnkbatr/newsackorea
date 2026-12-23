import type { Article, ArticleCard, ArticleInput } from '../types'

export type ListQuery = { category?: string; limit: number; offset?: number }

export interface PublicStore {
  /** Newest published stories */
  list(q: ListQuery): Promise<ArticleCard[]>
  /** Editor-picked home stories, in order */
  front(): Promise<ArticleCard[]>
  get(id: number): Promise<Article | null>
  search(q: string, limit: number, offset: number): Promise<ArticleCard[]>
}

export interface StaffStore {
  list(filter: { status?: 'draft' | 'published'; q?: string; limit: number }): Promise<ArticleCard[]>
  get(id: number): Promise<Article | null>
  /** Returns the story's id. With `id` it updates, without it creates. */
  save(input: ArticleInput, id?: number): Promise<number>
  remove(id: number): Promise<void>
  setFront(ids: number[]): Promise<void>
  /** Returns the public URL */
  upload(bytes: Uint8Array, type: string): Promise<string>
}
