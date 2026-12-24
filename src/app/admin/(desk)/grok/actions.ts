'use server'
import { revalidatePath } from 'next/cache'
import { parseGrok } from '@/lib/grok'
import { requireStaff } from '@/lib/staff'
import { checkArticle } from '@/lib/validate'
import type { Result } from '../../actions'

type Extra = { cover_url: string; cover_caption: string; publish: boolean }

/** A draft unless the person at the desk pressed publish. The poster's words wait beside it. */
export async function saveGrok(text: string, { cover_url, cover_caption, publish }: Extra): Promise<Result<{ id: number }>> {
  const me = await requireStaff()
  if (typeof text !== 'string' || text.length > 60_000) return { ok: false, error: 'Текст хэт урт байна.' }
  const { story: s, stop } = parseGrok(text)
  if (stop.length) return { ok: false, error: stop[0] }
  const checked = checkArticle({ title: s.title, summary: s.summary, body: s.body, category: s.category, cover_url, cover_caption, author: me.local ? '' : me.name, status: publish === true ? 'published' : 'draft' })
  if (!checked.ok) return checked
  let id: number
  try {
    if ((await me.store.list({ q: s.title, limit: 10 })).some((a) => a.title === checked.value.title)) return { ok: false, error: 'Ийм гарчигтай мэдээ аль хэдийн орсон байна. «Мэдээ» хуудаснаас хараарай.' }
    id = await me.store.save(checked.value)
  } catch (e) {
    console.error(e)
    return { ok: false, error: 'Хадгалж чадсангүй. Дахин оролдоно уу.' }
  }
  revalidatePath('/', 'layout')
  if (me.db && s.hook) {
    const r = await me.db.from('posts').insert({ article_id: id, hook: s.hook, big: s.big, unit: s.unit, facts: s.facts, caption: s.caption, person: s.person, source: s.source })
    if (r.error) {
      console.error(r.error)
      return { ok: false, error: 'Мэдээ орсон, харин постерын үг хадгалагдсангүй. Мэдээгээ «Мэдээ» хуудаснаас нээнэ үү.' }
    }
  }
  return { ok: true, id }
}
