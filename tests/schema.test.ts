// Runs the real schema.sql in an in-memory Postgres and acts as reader, stranger, editor and owner.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const OWNER = '00000000-0000-0000-0000-000000000001'
const EDITOR = '00000000-0000-0000-0000-000000000002'
const STRANGER = '00000000-0000-0000-0000-000000000003'
let db: PGlite

async function as<T = Record<string, unknown>>(who: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`select set_config('test.uid', '${who ?? ''}', false); set role ${who ? 'authenticated' : 'anon'}`)
  try {
    return await db.query<T>(sql, params)
  } finally {
    await db.exec('reset role')
  }
}
const add = (who: string | null, title: string, extra = "'published', now() - interval '1 hour'") =>
  as<{ id: number }>(who, `insert into articles (title, body, category, status, published_at) values ($1, 'text', 'kpop', ${extra}) returning id`, [title])

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id serial primary key, bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema public, auth, storage to anon, authenticated;
    grant select, insert on storage.objects to anon, authenticated;
    grant usage on all sequences in schema storage to anon, authenticated;
    insert into auth.users values ('${OWNER}'), ('${EDITOR}'), ('${STRANGER}');
    -- Supabase hands these to everyone by default; schema.sql has to take them back
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`)
  await db.exec(readFileSync('supabase/schema.sql', 'utf8'))
  await db.exec(`insert into staff values ('${OWNER}', 'o', 'owner'), ('${EDITOR}', 'e', 'editor')`)
})

describe('readers', () => {
  it('see published stories only: no drafts, none scheduled for later', async () => {
    await add(EDITOR, 'live')
    await add(EDITOR, 'draft', "'draft', null")
    await add(EDITOR, 'later', "'published', now() + interval '1 hour'")
    for (const who of [null, STRANGER]) {
      expect((await as<{ title: string }>(who, 'select title from articles')).rows).toEqual([{ title: 'live' }])
      expect((await as(who, "select * from search_articles('e', 20, 0)")).rows).toHaveLength(1)
    }
  })

  it('cannot write, pin stories, upload photos or see who the staff are', async () => {
    for (const who of [null, STRANGER]) {
      await expect(add(who, 'x')).rejects.toThrow()
      await expect(as(who, 'select set_front(array[1001]::bigint[])')).rejects.toThrow()
      await expect(as(who, "insert into storage.objects (bucket_id, name) values ('media', 'x')")).rejects.toThrow()
    }
    await expect(as(null, 'select * from staff')).rejects.toThrow()
    expect((await as(STRANGER, 'select * from staff')).rows).toEqual([])
    await as(STRANGER, "update articles set title = 'hacked'")
    expect((await db.query("select 1 from articles where title = 'hacked'")).rows).toEqual([])
    await expect(as(STRANGER, `insert into staff values ('${STRANGER}', '', 'owner')`)).rejects.toThrow()
  })

  it('search treats what they type as plain text', async () => {
    await add(EDITOR, '50% 할인')
    expect((await as(null, "select * from search_articles('50%', 20, 0)")).rows).toHaveLength(1)
    expect((await as(null, "select * from search_articles('5_%', 20, 0)")).rows).toHaveLength(0)
  })
})

describe('staff', () => {
  it('editors write but only the owner deletes; nobody promotes themselves', async () => {
    const id = (await add(EDITOR, 'to delete')).rows[0].id
    expect((await as(EDITOR, 'delete from articles where id = $1 returning id', [id])).rows).toEqual([])
    expect((await as(OWNER, 'delete from articles where id = $1 returning id', [id])).rows).toHaveLength(1)
    await expect(as(EDITOR, "update staff set role = 'owner'")).rejects.toThrow()
  })

  it('pinning replaces the whole order and does not mark stories as edited', async () => {
    const [a, b, c] = [await add(EDITOR, "a"), await add(EDITOR, "b"), await add(EDITOR, "c")].map((r) => r.rows[0].id)
    await db.exec("update articles set updated_at = updated_at")
    const before = (await db.query('select id, updated_at from articles order by id')).rows
    await as(EDITOR, 'select set_front($1::bigint[])', [[a, b]])
    await as(EDITOR, 'select set_front($1::bigint[])', [[c, a]])
    expect((await db.query('select id, front_rank from articles where front_rank is not null order by front_rank')).rows).toEqual([{ id: c, front_rank: 1 }, { id: a, front_rank: 2 }])
    expect((await db.query('select id, updated_at from articles order by id')).rows).toEqual(before)
  })
})
