import { createHash, timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { serverDb, tick } from '@/lib/robot/run'

export const maxDuration = 300
const hash = (s: string) => createHash('sha256').update(s).digest()

/** Called by the clock (README → Автомат постер). Without the shared secret it does nothing. */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET ?? ''
  if (secret.length < 24 || !timingSafeEqual(hash(req.headers.get('authorization') ?? ''), hash(`Bearer ${secret}`))) return new Response('no', { status: 401 })
  const db = serverDb()
  if (!db) return Response.json({ error: 'SUPABASE_SECRET_KEY is not set' }, { status: 503 })
  try {
    const done = await tick(db)
    if (done.made) revalidatePath('/', 'layout')
    return Response.json(done)
  } catch (e) {
    console.error(e)
    return Response.json({ error: 'failed' }, { status: 500 })
  }
}
