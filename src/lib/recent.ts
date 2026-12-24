/** Stories opened on this device, newest first. Stays in the browser. */
export type Hit = { id: number; title: string; label: string; cover: string }
const KEY = 'nk-recent'

export function recent(): Hit[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(rows) ? rows.filter((r) => Number.isInteger(r?.id) && typeof r.title === 'string').slice(0, 6) : []
  } catch {
    return []
  }
}

export function remember(hit: Hit) {
  try {
    localStorage.setItem(KEY, JSON.stringify([hit, ...recent().filter((r) => r.id !== hit.id)].slice(0, 6)))
  } catch {
    // Private mode: nothing is remembered
  }
}
