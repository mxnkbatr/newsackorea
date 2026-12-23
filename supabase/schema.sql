-- Newsac Korea database. Run once in the Supabase SQL editor of this site's OWN project.
-- Readers can only ever see published stories; only people in `staff` can write.

create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role text not null default 'editor' check (role in ('owner', 'editor'))
);

create table public.articles (
  id bigint generated always as identity (start with 1001) primary key,
  title text not null check (char_length(title) between 1 and 200),
  summary text not null default '' check (char_length(summary) <= 600),
  body text not null default '' check (char_length(body) <= 100000),
  category text not null,
  cover_url text not null default '',
  cover_caption text not null default '',
  author text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  front_rank int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or published_at is not null)
);

create index articles_latest on public.articles (published_at desc) where status = 'published';
create index articles_section on public.articles (category, published_at desc) where status = 'published';

-- "Edited" time moves only when the words change, not when a story is put on the front page.
create function public.touch_article() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.title, new.summary, new.body) is distinct from (old.title, old.summary, old.body) then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end $$;
create trigger touch_article before update on public.articles
  for each row execute function public.touch_article();

-- SECURITY DEFINER so policies can read `staff` without exposing the table itself.
create function public.staff_role() returns text language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = (select auth.uid())
$$;
revoke all on function public.staff_role() from public;
grant execute on function public.staff_role() to anon, authenticated;

alter table public.staff enable row level security;
alter table public.articles enable row level security;

create policy "staff read own row" on public.staff for select to authenticated
  using (user_id = (select auth.uid()));

create policy "anyone reads published" on public.articles for select to anon, authenticated
  using (status = 'published' and published_at <= now());
create policy "staff read all" on public.articles for select to authenticated
  using ((select public.staff_role()) is not null);
create policy "staff add" on public.articles for insert to authenticated
  with check ((select public.staff_role()) is not null);
create policy "staff edit" on public.articles for update to authenticated
  using ((select public.staff_role()) is not null)
  with check ((select public.staff_role()) is not null);
create policy "owner deletes" on public.articles for delete to authenticated
  using ((select public.staff_role()) = 'owner');

revoke all on public.staff, public.articles from anon, authenticated;
grant select on public.articles to anon;
grant select, insert, update, delete on public.articles to authenticated;
grant select on public.staff to authenticated;

-- Plain substring search: what the reader types is never treated as a pattern.
create function public.search_articles(q text, lim int, off int) returns setof public.articles
language sql stable security invoker set search_path = '' as $$
  select * from public.articles
  where status = 'published' and published_at <= now()
    and char_length(q) between 1 and 80
    and strpos(lower(title || ' ' || summary || ' ' || body), lower(q)) > 0
  order by published_at desc
  limit least(greatest(lim, 1), 50) offset greatest(off, 0)
$$;

-- Whole front-page order in one step, so two editors can't leave it half changed.
create function public.set_front(ids bigint[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if (select public.staff_role()) is null then
    raise exception 'staff only' using errcode = '42501';
  end if;
  update public.articles set front_rank = array_position(ids, id)
  where front_rank is not null or id = any (ids);
end $$;
revoke all on function public.set_front(bigint[]) from public, anon;
grant execute on function public.set_front(bigint[]) to authenticated;
grant execute on function public.search_articles(text, int, int) to anon, authenticated;

-- Photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "staff upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.staff_role()) is not null);

-- After creating your login under Authentication → Users, make yourself the owner:
--   insert into public.staff (user_id, name, role)
--   select id, 'Your name', 'owner' from auth.users where email = 'you@example.com';
