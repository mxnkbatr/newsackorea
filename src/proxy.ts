import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { supabaseEnv } from './lib/env'

/** Keeps an editor's sign-in fresh. Permission checks live in requireStaff() and the database rules. */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req })
  if (!supabaseEnv) return res
  const db = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const c of list) req.cookies.set(c.name, c.value)
        res = NextResponse.next({ request: req })
        for (const c of list) res.cookies.set(c.name, c.value, c.options)
      },
    },
  })
  await db.auth.getUser()
  return res
}

export const config = { matcher: ['/admin/:path*'] }
