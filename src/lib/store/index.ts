import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { isLocalMode, supabaseEnv } from '../env'
import type { PublicStore } from './contract'
import { localPublic } from './local'
import { supabasePublic } from './supabase'

/** Before the database is connected the live site shows its empty state instead of an error. */
const empty: PublicStore = {
  list: async () => [],
  front: async () => [],
  get: async () => null,
  search: async () => [],
}

/** Reader-side data. Carries no session, so pages built with it can be cached for everyone. */
export const store: PublicStore = supabaseEnv
  ? supabasePublic(createClient(supabaseEnv.url, supabaseEnv.key, { auth: { persistSession: false, autoRefreshToken: false } }))
  : isLocalMode
    ? localPublic
    : empty
