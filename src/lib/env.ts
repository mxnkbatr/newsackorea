const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''

export const supabaseEnv = url && key ? { url, key } : null

/**
 * No database configured, on someone's own computer: use the files in .data so the site and
 * the admin can be tried right away. Never on Vercel, where the admin would be open to anyone.
 */
export const isLocalMode = !supabaseEnv && !process.env.VERCEL
