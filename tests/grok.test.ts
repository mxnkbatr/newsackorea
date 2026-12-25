import { expect, it } from 'vitest'
import { parseGrok } from '@/lib/grok'
import { GROK_PROMPT } from '@/lib/grok-prompt'

export const ANSWER = `ГАРЧИГ: 30주년 가요대전, 44팀이 온다
АНГИЛАЛ: K-POP
ТОВЧ: 24일과 25일 이틀 동안 열린다.
ТЕКСТ:
첫 문단이다.

둘째 문단: 본문은 그대로 남는다.

출처: 싱글리스트, 국제뉴스
HOOK:
가요대전 30주년
44팀 총출동
ТОМ ТОО / НЭГЖ: 44 / 팀
БАРИМТ:
- 24일과 25일 이틀 공연
- 1.5만 석 킨텍스
ХҮН: An Yu-jin
INSTAGRAM ТАЙЛБАР:
누구 무대가 제일 기대돼?
#뉴색코리아 #가요대전
ЭХ СУРВАЛЖ:
https://a.example/1
https://b.example/2?x=1`

it('reads a clean answer', () => {
  const { story, stop, look } = parseGrok(ANSWER)
  expect({ stop, look }).toEqual({ stop: [], look: [] })
  expect(story).toEqual({
    title: '30주년 가요대전, 44팀이 온다', category: 'kpop', summary: '24일과 25일 이틀 동안 열린다.',
    body: '첫 문단이다.\n\n둘째 문단: 본문은 그대로 남는다.\n\n출처: 싱글리스트, 국제뉴스', hook: '가요대전 30주년\n44팀 총출동', big: '44', unit: '팀',
    facts: ['24일과 25일 이틀 공연', '1.5만 석 킨텍스'], caption: '누구 무대가 제일 기대돼?\n#뉴색코리아 #가요대전', person: 'An Yu-jin', source: '싱글리스트, 국제뉴스', photo: '', photoBy: '',
    links: ['https://a.example/1', 'https://b.example/2?x=1'],
  })
})
it('knows the drama section by its new and older names', () => {
  for (const name of ['K-드라마', '드라마', 'K-drama', '연예']) expect(parseGrok(ANSWER.replace('АНГИЛАЛ: K-POP', `АНГИЛАЛ: ${name}`)).story.category).toBe('entertainment')
})
it('reads the same answer through chat formatting', () => {
  const messy = 'Бэлэн боллоо!\n```\n' + ANSWER.split('\n').map((l) => l.replace(/^([А-ЯӨҮA-Z /]+)(:)/, '**$1 (зааврын дагуу)$2**')).join('\r\n').replace('첫 문단이다.', '첫 **문단**이다.[[1]](https://a.example/1)').replace('https://a.example/1\r', '1. [기사](https://a.example/1)\r') + '\n```\nТаалагдсан уу?'
  expect(parseGrok(messy).story).toEqual(parseGrok(ANSWER).story)
})
it('takes one-line hooks, numbers without a slash and dashes for nothing', () => {
  const t = (from: string, to: string) => parseGrok(ANSWER.replace(from, to)).story
  expect(t('HOOK:\n가요대전 30주년\n44팀 총출동', 'HOOK: 가요대전 30주년 / 44팀 총출동').hook).toBe('가요대전 30주년\n44팀 총출동')
  expect(t('44 / 팀', '1,000만 관객')).toMatchObject({ big: '1,000', unit: '만 관객' })
  expect(t('44 / 팀', '-')).toMatchObject({ big: '', unit: '' })
  expect(t('44 / 팀', '- / -')).toMatchObject({ big: '', unit: '' })
  expect(t('An Yu-jin', '-').person).toBe('')
})
it('takes a photo link and who it belongs to', () => {
  const t = (line: string) => parseGrok(ANSWER.replace('ЭХ СУРВАЛЖ:', line + '\nЭХ СУРВАЛЖ:')).story
  expect(t('ЗУРАГ: https://a.example/p.jpg / 사진: KBS')).toMatchObject({ photo: 'https://a.example/p.jpg', photoBy: '사진: KBS' })
  expect(t('ЗУРАГ:\nhttps://a.example/p.jpg')).toMatchObject({ photo: 'https://a.example/p.jpg', photoBy: '' })
  expect(t('ЗУРАГ: -')).toMatchObject({ photo: '', photoBy: '' })
  expect(t('ЗУРАГ: http://a.example/p.jpg').photo).toBe('')
})
it('stops what the database would refuse and points at what a person must check', () => {
  expect(parseGrok('안녕').stop).toHaveLength(3)
  expect(parseGrok(ANSWER + '\n' + ANSWER).stop[0]).toContain('2 мэдээ')
  expect(parseGrok(ANSWER.replace('가요대전 30주년', '가'.repeat(60))).stop[0]).toContain('HOOK')
  expect(parseGrok('⚠ ЭЗЭН ШАЛГАНА\n' + ANSWER).look[0]).toContain('эмзэг')
  expect(parseGrok(ANSWER.replace('https://b.example/2?x=1', 'javascript:alert(1)')).story.links).toEqual(['https://a.example/1'])
})
it('asks the bots for every label it reads', () => {
  for (const l of ['ГАРЧИГ', 'АНГИЛАЛ', 'ТОВЧ', 'ТЕКСТ', 'HOOK', 'ТОМ ТОО / НЭГЖ', 'БАРИМТ', 'ХҮН', 'INSTAGRAM ТАЙЛБАР', 'ЗУРАГ', 'ЭХ СУРВАЛЖ']) expect(GROK_PROMPT).toContain(`\n${l}:`)
})
