const KST = { timeZone: 'Asia/Seoul' } as const
const full = new Intl.DateTimeFormat('ko-KR', { ...KST, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const day = new Intl.DateTimeFormat('en-CA', KST)

/** 2026.12.23 14:05, Korean time */
export function stamp(iso: string) {
  const p = Object.fromEntries(full.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}`
}

/** 2026.12.23 */
export const date = (iso: string) => stamp(iso).slice(0, 10)

/** Today's stories by the clock, older ones by date. Fixed text, so a cached page is never wrong. */
export function short(iso: string, now = new Date()) {
  const s = stamp(iso)
  return day.format(new Date(iso)) === day.format(now) ? s.slice(11) : s.slice(5, 10)
}
