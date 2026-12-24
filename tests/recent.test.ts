import { beforeEach, expect, test, vi } from 'vitest'
import { recent, remember } from '@/lib/recent'

const hit = (id: number) => ({ id, title: `기사 ${id}`, label: '연예', cover: '' })
let box: Record<string, string>
beforeEach(() => {
  box = {}
  vi.stubGlobal('localStorage', { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v } })
})

test('keeps the six newest stories, each once', () => {
  for (const id of [1, 2, 3, 4, 5, 6, 7, 3]) remember(hit(id))
  expect(recent().map((r) => r.id)).toEqual([3, 7, 6, 5, 4, 2])
})

test('damaged data reads as empty', () => {
  box['nk-recent'] = '{oops'
  expect(recent()).toEqual([])
  box['nk-recent'] = '[null,{"id":"x"},{"id":2,"title":"가"}]'
  expect(recent().map((r) => r.id)).toEqual([2])
})
