import { CATEGORIES, categoryLabel } from './config'

/** A story in the form the Grok bots are asked to answer in (see grok-prompt.ts), read into the desk's own fields. */
export type GrokStory = {
  title: string; category: string; summary: string; body: string
  hook: string; big: string; unit: string; facts: string[]; caption: string; person: string; source: string; photo: string; photoBy: string
  links: string[]
}
type Field = 'title' | 'category' | 'summary' | 'body' | 'hook' | 'big' | 'unit' | 'facts' | 'person' | 'caption' | 'photo' | 'links'

// Longer names first: "ТОМ ТОО / НЭГЖ" before "ТОМ ТОО"
const LABELS: [string, Field][] = [
  ['ГАРЧИГ', 'title'], ['제목', 'title'], ['АНГИЛАЛ', 'category'], ['카테고리', 'category'], ['ТОВЧ АГУУЛГА', 'summary'], ['ТОВЧ', 'summary'], ['요약', 'summary'],
  ['ТЕКСТ', 'body'], ['본문', 'body'], ['ПОСТЕРЫН HOOK', 'hook'], ['HOOK', 'hook'], ['ТОМ ТОО / НЭГЖ', 'big'], ['ТОМ ТОО/НЭГЖ', 'big'], ['ТОМ ТОО', 'big'], ['НЭГЖ', 'unit'],
  ['БАРИМТ', 'facts'], ['ХҮН', 'person'], ['INSTAGRAM ТАЙЛБАР', 'caption'], ['ЗУРАГ', 'photo'], ['ЭХ СУРВАЛЖИЙН ХОЛБООС', 'links'], ['ЭХ СУРВАЛЖ', 'links'],
]

/** "**1. ГАРЧИГ (40 хүртэл):** 제목" → the field and what follows it. A label needs a colon or a line of its own. */
function label(line: string): { field: Field; rest: string } | null {
  const s = line.replace(/^[^\p{L}]+/u, '')
  for (const [name, field] of LABELS) {
    if (s.slice(0, name.length).toUpperCase() !== name) continue
    const m = /^\s*(?:\([^)]*\))?[\s*_]*(?:([:：])[\s*_]*(.*))?$/.exec(s.slice(name.length))
    if (m) return { field, rest: m[2] ?? '' }
  }
  return null
}

/** Chat formatting out, words untouched: footnotes, bold marks, links */
const plain = (s: string) =>
  s.replace(/\[\[\d+\]\]\([^)]*\)/g, '').replace(/\[\d+\]/g, '').replace(/(?<!!)\[([^\]]+)\]\(https?:[^)]*\)/g, '$1').replace(/\*\*|__/g, '').replace(/[ \t]+$/gm, '').trim()
const bullet = (s: string) => s.replace(/^\s*(?:[-*•·]\s+|\d{1,2}[.)]\s+)/, '').trim()
const rows = (s: string) => plain(s).split('\n').map(bullet).filter(Boolean)
const none = (s: string) => (/^[-–—]?$|^(байхгүй|없음)$/i.test(s) ? '' : s)

export function parseGrok(text: string): { story: GrokStory; stop: string[]; look: string[] } {
  const got: Partial<Record<Field, string[]>> = {}
  let now: Field | null = null
  let titles = 0
  for (const raw of text.normalize('NFC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/\u00a0/g, ' ').split(/\r\n?|\n/)) {
    if (/^\s*(```.*|-{3,}|\*{3,}|_{3,})\s*$/.test(raw)) continue
    const l = label(raw)
    if (l) {
      now = l.field
      if (now === 'title') titles++
      got[now] = l.rest ? [l.rest] : []
    } else if (now) got[now]!.push(raw)
  }
  const of = (f: Field) => (got[f] ?? []).join('\n')
  const one = (f: Field) => none(rows(of(f)).join(' '))

  // The bots still know the drama section by its older name
  const said = of('category').toLowerCase().replace(/연예|드라마|k-?\s?drama/g, categoryLabel('entertainment').toLowerCase())
  const at = CATEGORIES.map((c) => ({ slug: c.slug as string, i: said.indexOf(c.label.toLowerCase()) })).filter((c) => c.i >= 0).sort((a, b) => a.i - b.i)
  const body = plain(of('body')).replace(/\n{3,}/g, '\n\n')
  const hook = rows(of('hook')).flatMap((l) => l.split(/\s+\/\s+/)).join('\n')
  let [big, unit] = one('big').split(/\s*\/\s*/)
  if (unit === undefined) [, big, unit] = /^([\d.,]*)\s*(.*)$/.exec(big)!
  const photo = /https:\/\/[^\s)\]>"'，]+/.exec(of('photo'))?.[0] ?? ''
  const story: GrokStory = {
    title: one('title'), category: at[0]?.slug ?? '', summary: one('summary'), body, hook,
    big: none(big), unit: none(one('unit') || unit), facts: rows(of('facts')).filter((f) => none(f)), caption: plain(of('caption')), person: one('person'),
    source: /^\s*출처\s*[:：]\s*(.+)$/m.exec(body)?.[1].trim() ?? '',
    photo, photoBy: photo ? plain(of('photo').replace(/\[([^\]]*)\]\([^)]*\)/g, '').replace(photo, '')).replace(/^[\s/|,()-]+|[\s/|,()-]+$/g, '').replace(/\s+/g, ' ').slice(0, 200) : '',
    links: [...new Set(of('links').match(/https?:\/\/[^\s)\]>"'，]+/g) ?? [])].slice(0, 12),
  }

  const stop: string[] = []
  const look: string[] = []
  const most = (name: string, value: string, max: number) => { if (value.length > max) stop.push(`${name} ${value.length} тэмдэгт байна, ${max}-аас ихгүй байх ёстой.`) }
  if (titles > 1) stop.push(`${titles} мэдээ байна. Нэг удаад нэгийг нь буулгана уу.`)
  if (!story.title) stop.push('ГАРЧИГ олдсонгүй.')
  if (!story.body) stop.push('ТЕКСТ олдсонгүй.')
  if (!story.category) stop.push(`АНГИЛАЛ олдсонгүй. Эдний нэг байна: ${CATEGORIES.map((c) => c.label).join(', ')}.`)
  most('ГАРЧИГ', story.title, 200)
  most('ТОВЧ', story.summary, 600)
  most('HOOK', story.hook, 60)
  most('ТОМ ТОО', story.big, 7)
  most('НЭГЖ', story.unit, 12)
  most('INSTAGRAM ТАЙЛБАР', story.caption, 1700)
  most('ХҮН', story.person, 80)
  most('출처', story.source, 120)
  if (story.facts.length > 4) stop.push(`БАРИМТ ${story.facts.length} байна, 4-өөс ихгүй байх ёстой.`)
  if (/⚠|ЭЗЭН ШАЛГАНА/i.test(text)) look.push('Grok энэ сэдвийг эмзэг гэж тэмдэглэсэн. Нийтлэхээс өмнө заавал өөрөө шалга.')
  if (/баталж чадсангүй/i.test(text)) look.push('Grok зарим баримтыг баталж чадаагүй гэж бичсэн.')
  if (story.links.length < 2) look.push(`Эх сурвалжийн холбоос ${story.links.length} байна, 2-оос доошгүй байвал зохино.`)
  if (!story.summary) look.push('ТОВЧ алга.')
  if (!story.source) look.push('Текстийн төгсгөлд «출처: ...» алга.')
  if (!story.hook) look.push('HOOK алга, постер үүсэхгүй.')
  else if (!story.facts.length) look.push('БАРИМТ алга, постер зөвхөн нүүр, төгсгөлийн слайдтай болно.')
  for (const f of story.facts) if (f.length > 40) look.push(`Урт баримт постер дээр жижиг гарна: «${f}»`)
  return { story, stop, look }
}
