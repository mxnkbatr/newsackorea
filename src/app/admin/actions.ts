'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { FRONT_SIZE } from '@/lib/config'
import { requireStaff, sessionClient } from '@/lib/staff'
import { checkArticle } from '@/lib/validate'
import { sniffImage } from '@/lib/image'

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

const fail = (e: unknown, error: string): { ok: false; error: string } => {
  console.error(e)
  return { ok: false, error }
}

/** Readers see a change at once rather than after the one-minute cache. */
const refresh = () => revalidatePath('/', 'layout')

export async function signIn(_prev: string, form: FormData): Promise<string> {
  const db = await sessionClient()
  if (!db) return 'Мэдээллийн сан холбогдоогүй байна. README-г үзнэ үү.'
  const { data, error } = await db.auth.signInWithPassword({
    email: String(form.get('email') ?? '').trim(),
    password: String(form.get('password') ?? ''),
  })
  if (error) return error.status === 400 ? 'И-мэйл эсвэл нууц үг буруу байна.' : 'Нэвтэрч чадсангүй. Түр хүлээгээд дахин оролдоно уу.'
  const staff = await db.from('staff').select('role').eq('user_id', data.user.id).maybeSingle()
  if (!staff.data) {
    await db.auth.signOut()
    return 'Энэ бүртгэлд засварлах эрх алга. Сайтын эзэнд хандаж нэмүүлнэ үү.'
  }
  redirect('/admin')
}

export async function signOut() {
  await (await sessionClient())?.auth.signOut()
  redirect('/admin/login')
}

export async function saveArticle(raw: unknown, id?: number): Promise<Result<{ id: number }>> {
  const me = await requireStaff()
  const checked = checkArticle(raw)
  if (!checked.ok) return checked
  if (id !== undefined && !Number.isSafeInteger(id)) return { ok: false, error: 'Мэдээ олдсонгүй.' }
  try {
    const saved = await me.store.save(checked.value, id)
    refresh()
    return { ok: true, id: saved }
  } catch (e) {
    return fail(e, 'Хадгалж чадсангүй. Текст энэ төхөөрөмж дээр үлдсэн, дахин оролдоно уу.')
  }
}

export async function removeArticle(id: number): Promise<Result> {
  const me = await requireStaff()
  if (me.role !== 'owner') return { ok: false, error: 'Зөвхөн сайтын эзэн устгана. Та ноорог болгож нууж болно.' }
  try {
    await me.store.remove(Number(id))
    refresh()
    return { ok: true }
  } catch (e) {
    return fail(e, 'Устгаж чадсангүй. Дахин оролдоно уу.')
  }
}

export async function saveFront(ids: number[]): Promise<Result> {
  const me = await requireStaff()
  if (!Array.isArray(ids) || ids.length > FRONT_SIZE || !ids.every(Number.isSafeInteger) || new Set(ids).size !== ids.length)
    return { ok: false, error: `Хамгийн ихдээ ${FRONT_SIZE} мэдээ сонгоно.` }
  try {
    await me.store.setFront(ids)
    refresh()
    return { ok: true }
  } catch (e) {
    return fail(e, 'Хадгалж чадсангүй. Дахин оролдоно уу.')
  }
}

export async function uploadPhoto(form: FormData): Promise<Result<{ url: string }>> {
  const me = await requireStaff()
  const file = form.get('photo')
  if (!(file instanceof File) || file.size > 4_000_000) return { ok: false, error: 'Зураг хэт том байна.' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniffImage(bytes)
  if (!type) return { ok: false, error: 'JPG, PNG эсвэл WebP зураг сонгоно уу.' }
  try {
    return { ok: true, url: await me.store.upload(bytes, type) }
  } catch (e) {
    return fail(e, 'Зураг илгээж чадсангүй. Дахин оролдоно уу.')
  }
}
