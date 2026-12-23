-- Instagram posts made from stories. Run once, after schema.sql.
-- The story writer (a person or Claude Duet) adds a row with the words; the site finds the photo, draws and posts.

create table public.posts (
  id bigint generated always as identity primary key,
  article_id bigint not null unique references public.articles (id) on delete cascade,
  hook text not null check (char_length(hook) between 1 and 60),
  big text not null default '' check (char_length(big) <= 7),
  unit text not null default '' check (char_length(unit) <= 12),
  facts text[] not null default '{}' check (cardinality(facts) <= 4),
  caption text not null default '' check (char_length(caption) <= 1700),
  person text not null default '' check (char_length(person) <= 80),
  source text not null default '' check (char_length(source) <= 120),
  status text not null default 'new' check (status in ('new', 'making', 'ready', 'posting', 'posted', 'failed', 'skipped')),
  slides text[] not null default '{}',
  credit text not null default '',
  instagram_id text not null default '',
  error text not null default '',
  tries int not null default 0,
  created_at timestamptz not null default now(),
  touched_at timestamptz not null default now(),
  posted_at timestamptz
);
create index posts_waiting on public.posts (status, id);

-- One row: the on/off switch. Off until the owner turns it on.
create table public.robot (
  id int primary key default 1 check (id = 1),
  instagram_on boolean not null default false,
  per_day int not null default 4 check (per_day between 1 and 10),
  last_run timestamptz
);
insert into public.robot default values;

-- Renewed Instagram key. Only the site's own server can read it: no policy, no grant.
create table public.robot_key (
  id int primary key default 1 check (id = 1),
  token text not null,
  renewed_at timestamptz not null default now()
);

alter table public.posts enable row level security;
alter table public.robot enable row level security;
alter table public.robot_key enable row level security;

create policy "staff read posts" on public.posts for select to authenticated using ((select public.staff_role()) is not null);
create policy "staff add posts" on public.posts for insert to authenticated with check ((select public.staff_role()) is not null);
create policy "staff edit posts" on public.posts for update to authenticated
  using ((select public.staff_role()) is not null) with check ((select public.staff_role()) is not null);
create policy "staff read robot" on public.robot for select to authenticated using ((select public.staff_role()) is not null);
create policy "owner sets robot" on public.robot for update to authenticated
  using ((select public.staff_role()) = 'owner') with check ((select public.staff_role()) = 'owner');

revoke all on public.posts, public.robot, public.robot_key from anon, authenticated;
grant select, insert, update on public.posts to authenticated;
grant select on public.robot to authenticated;
grant update (instagram_on, per_day) on public.robot to authenticated;
grant all on public.posts, public.robot, public.robot_key to service_role;
