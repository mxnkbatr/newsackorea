import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { isLocalMode } from '@/lib/env'
import { UPLOAD_DIR } from '@/lib/store/local'

const TYPES: Record<string, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

/** Photos while trying the site on this computer; with a database they live in its storage. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const m = /^[\w-]+\.(jpeg|png|webp)$/.exec((await params).name)
  if (!isLocalMode || !m) return new Response('Not found', { status: 404 })
  try {
    return new Response(new Uint8Array(await readFile(path.join(UPLOAD_DIR, m[0]))), {
      headers: { 'Content-Type': TYPES[m[1]], 'Cache-Control': 'public, max-age=31536000, immutable' },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
