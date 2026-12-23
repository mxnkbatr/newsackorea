import { describe, expect, it } from 'vitest'
import { isSafeImage, parseBody } from '@/lib/body'
import { sniffImage } from '@/lib/image'
import { short, stamp } from '@/lib/time'
import { checkArticle } from '@/lib/validate'
import { xml } from '@/lib/xml'

describe('story text', () => {
  it('turns markers into blocks and leaves everything else as words', () => {
    expect(parseBody('첫 줄\r\n둘째 줄\n\n## 제목\n> 말\n![설명](/local-media/a.jpeg)\nhttps://youtu.be/dQw4w9WgXcQ?si=1')).toEqual([
      { type: 'p', text: '첫 줄\n둘째 줄' },
      { type: 'h2', text: '제목' },
      { type: 'quote', text: '말' },
      { type: 'image', url: '/local-media/a.jpeg', caption: '설명' },
      { type: 'youtube', id: 'dQw4w9WgXcQ' },
    ])
    expect(parseBody('<script>x</script>')).toEqual([{ type: 'p', text: '<script>x</script>' }])
  })
  it('only takes photos from our own storage', () => {
    for (const bad of ['javascript:alert(1)', 'https://evil.example/a.jpg', '//evil.example/a.jpg', '/local-media/../x.jpeg', '']) expect(isSafeImage(bad)).toBe(false)
  })
})

describe('what the browser sends is checked', () => {
  const good = { title: ' 제목\n둘 ', body: '본문', category: 'kpop', status: 'published', published_at: null }
  it('cleans a story and stamps the publish time', () => {
    const r = checkArticle(good)
    expect(r.ok && r.value.title).toBe('제목 둘')
    expect(r.ok && Math.abs(Date.parse(r.value.published_at!) - Date.now()) < 5000).toBe(true)
  })
  it.each([[{ title: '' }], [{ category: 'nope' }], [{ body: '' }], [{ published_at: 'soon' }], [{ cover_url: 'https://evil.example/x.jpg' }], [{ title: 'x'.repeat(201) }]])('refuses %j', (patch) => {
    expect(checkArticle({ ...good, ...patch }).ok).toBe(false)
  })
  it('refuses nonsense and non-photos', () => {
    expect(checkArticle(null).ok).toBe(false)
    expect(sniffImage(new TextEncoder().encode('<svg onload=x>'))).toBe(null)
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0]))).toBe('image/jpeg')
  })
})

it('shows Korean time', () => {
  expect(stamp('2026-12-22T15:05:00Z')).toBe('2026.12.23 00:05')
  expect(short('2026-12-22T15:05:00Z', new Date('2026-12-23T03:00:00Z'))).toBe('00:05')
  expect(short('2026-12-22T14:05:00Z', new Date('2026-12-23T03:00:00Z'))).toBe('12.22')
})
it('keeps feeds valid', () => expect(xml('a<b>&"\u0007')).toBe('a&#60;b&#62;&#38;&#34;'))
