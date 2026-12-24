'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { FRONT_SIZE } from '@/lib/config'
import { requireStaff, sessionClient } from '@/lib/staff'
import { checkArticle } from '@/lib/validate'
import { sniffImage } from '@/lib/image'
import { photoLink, readPhoto } from '@/lib/image-url'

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

/** A draft goes live from the story list, without opening it */
export async function publishDraft(id: number): Promise<Result> {
  const me = await requireStaff()
  try {
    const a = Number.isSafeInteger(id) ? await me.store.get(id) : null
    if (!a) return { ok: false, error: 'Мэдээ олдсонгүй.' }
    const checked = checkArticle({ ...a, status: 'published' })
    if (!checked.ok) return checked
    await me.store.save(checked.value, id)
    refresh()
    return { ok: true }
  } catch (e) {
    return fail(e, 'Нийтэлж чадсангүй. Дахин оролдоно уу.')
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

/** The photo is copied into this site's own storage: a link to someone else's server can die or change. */
export async function photoFromUrl(link: string): Promise<Result<{ url: string }>> {
  const me = await requireStaff()
  if (typeof link !== 'string' || link.length > 2000 || !photoLink(link)) return { ok: false, error: 'https:// гэж эхэлсэн зургийн холбоос оруулна уу.' }
  let bytes: Uint8Array
  try {
    bytes = await readPhoto(link)
  } catch (e) {
    return fail(e, 'Энэ холбоосоос зураг татаж чадсангүй. Зураг дээр баруун товч дараад «Copy image address» авах, эсвэл зургаа хуулаад Ctrl+V дарна уу.')
  }
  try {
    return { ok: true, url: await me.store.upload(bytes, 'image/jpeg') }
  } catch (e) {
    return fail(e, 'Зураг хадгалж чадсангүй. Дахин оролдоно уу.')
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
