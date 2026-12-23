import { notFound } from 'next/navigation'
import type { Post } from '@/lib/robot/run'
import { requireStaff } from '@/lib/staff'
import { PostCard } from '../../posts/PostCard'
import { Editor } from './Editor'

/** Drawing a poster from here takes a while */
export const maxDuration = 120

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff()
  const { id } = await params
  if (id === 'new') return <Editor key="new" article={null} canDelete={false} author={me.local ? '' : me.name} />
  const article = /^[1-9]\d{0,14}$/.test(id) ? await me.store.get(Number(id)) : null
  if (!article) notFound()
  const post = me.db ? (await me.db.from('posts').select('*').eq('article_id', article.id).maybeSingle<Post>()).data : null
  return (
    <>
      <Editor key={article.id} article={article} canDelete={me.role === 'owner'} author={me.name} />
      {post && <PostCard p={post} draft={article.status === 'draft'} />}
    </>
  )
}
