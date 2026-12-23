import 'server-only'
import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { isLocalMode, supabaseEnv } from './env'
import type { StaffStore } from './store/contract'
import { localStaff } from './store/local'
import { supabaseStaff } from './store/supabase'

export type Staff = { name: string; role: 'owner' | 'editor'; local: boolean; store: StaffStore; db: SupabaseClient | null }

export async function sessionClient() {
  if (!supabaseEnv) return null
  const jar = await cookies()
  return createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const c of list) jar.set(c.name, c.value, c.options)
        } catch {
          /* Rendering a page can't set cookies; proxy.ts refreshes them */
        }
      },
    },
  })
}

/** Who is asking. Null unless they are signed in AND listed in `staff`. */
export async function getStaff(): Promise<Staff | null> {
  if (isLocalMode) return { name: 'Local', role: 'owner', local: true, store: localStaff, db: null }
  const db = await sessionClient()
  if (!db) return null
  const { data } = await db.auth.getUser()
  if (!data.user) return null
  const row = await db.from('staff').select('name,role').eq('user_id', data.user.id).maybeSingle<{ name: string; role: 'owner' | 'editor' }>()
  if (!row.data) return null
  return { ...row.data, local: false, store: supabaseStaff(db), db }
}

export async function requireStaff(): Promise<Staff> {
  return (await getStaff()) ?? redirect('/admin/login')
}
