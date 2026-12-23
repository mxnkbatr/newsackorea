import { notFound } from 'next/navigation'
import { requireStaff } from '@/lib/staff'
import { Editor } from './Editor'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff()
  const { id } = await params
  if (id === 'new') return <Editor key="new" article={null} canDelete={false} author={me.local ? '' : me.name} />
  const article = /^[1-9]\d{0,14}$/.test(id) ? await me.store.get(Number(id)) : null
  if (!article) notFound()
  return <Editor key={article.id} article={article} canDelete={me.role === 'owner'} author={me.name} />
}
