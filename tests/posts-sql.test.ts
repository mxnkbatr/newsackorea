import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, it } from 'vitest'
import { parseGrok } from '@/lib/grok'

const [OWNER, EDITOR, STRANGER] = [1, 2, 3].map((n) => `00000000-0000-0000-0000-00000000000${n}`)
let db: PGlite
async function as(who: string | null, sql: string) {
  await db.exec(`select set_config('test.uid', '${who ?? ''}', false); set role ${who ? 'authenticated' : 'anon'}`)
  try { return (await db.query<Record<string, unknown>>(sql)).rows } finally { await db.exec('reset role') }
}
beforeAll(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id serial primary key, bucket_id text, name text);
    grant usage on schema public, auth to anon, authenticated; insert into auth.users values ('${OWNER}'), ('${EDITOR}'), ('${STRANGER}');
    alter default privileges in schema public grant all on tables to anon, authenticated;`)
  await db.exec(readFileSync('supabase/schema.sql', 'utf8'))
  await db.exec(readFileSync('supabase/posts.sql', 'utf8'))
  await db.exec(`insert into staff values ('${OWNER}', 'o', 'owner'), ('${EDITOR}', 'e', 'editor');
    insert into articles (title, category, status, published_at) values ('t', 'kpop', 'published', now()); insert into posts (article_id, hook) values (1001, 'h')`)
})

it('hides posts and the switch from readers and strangers', async () => {
  for (const t of ['posts', 'robot', 'robot_key']) await expect(as(null, `select * from ${t}`)).rejects.toThrow('permission denied')
  expect(await as(STRANGER, 'select * from posts')).toEqual([])
  expect(await as(STRANGER, 'update robot set instagram_on = true returning id')).toEqual([])
})
it('lets staff edit posts, but only the owner flip the switch', async () => {
  expect(await as(EDITOR, `update posts set status = 'skipped' returning id`)).toHaveLength(1)
  expect(await as(EDITOR, 'update robot set instagram_on = true returning id')).toEqual([])
  expect(await as(OWNER, 'update robot set instagram_on = true returning id')).toHaveLength(1)
})
it('never shows the Instagram key, not even to the owner', async () => {
  await expect(as(OWNER, 'select * from robot_key')).rejects.toThrow('permission denied')
})
it('takes the longest poster words the Grok page lets through, from an editor only', async () => {
  const s = parseGrok(`ГАРЧИГ: t\nАНГИЛАЛ: 연예\nТЕКСТ: b\nHOOK: ${'가'.repeat(60)}\nТОМ ТОО / НЭГЖ: 1234567 / ${'나'.repeat(12)}\nБАРИМТ:\na\nb\nc\nd\nINSTAGRAM ТАЙЛБАР: ${'다'.repeat(1700)}\nХҮН: ${'x'.repeat(80)}`)
  expect(s.stop).toEqual([])
  const { hook, big, unit, facts, caption, person, source } = s.story
  const add = `insert into posts (article_id, hook, big, unit, facts, caption, person, source) values (1002, '${hook}', '${big}', '${unit}', '{${facts}}', '${caption}', '${person}', '${source}') returning id`
  await as(EDITOR, `insert into articles (title, category, status) values ('t', 'kpop', 'draft') returning id`)
  await expect(as(STRANGER, add)).rejects.toThrow('row-level security')
  expect(await as(EDITOR, add)).toHaveLength(1)
})
