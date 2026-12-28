-- L'indice TV - extension schema (run in Supabase SQL editor)
-- Safe to run multiple times.

-- 1) TV shows / series
create table if not exists public.tv_shows (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  host text,
  schedule text,
  poster_url text,
  banner_url text,
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tv_shows enable row level security;

drop policy if exists "Lecture publique tv_shows" on public.tv_shows;
create policy "Lecture publique tv_shows" on public.tv_shows for select to anon, authenticated using (true);

drop policy if exists "Ecriture tv_shows admins" on public.tv_shows;
create policy "Ecriture tv_shows admins" on public.tv_shows for all to authenticated
  using (public.get_my_admin_role() in ('super_admin','editor'))
  with check (public.get_my_admin_role() in ('super_admin','editor'));

-- 2) Articles: TV columns (videos)
alter table public.articles add column if not exists tv_show_id uuid references public.tv_shows(id) on delete set null;
alter table public.articles add column if not exists is_video boolean not null default false;
create index if not exists articles_tv_show_idx on public.articles (tv_show_id);
create index if not exists articles_is_video_idx on public.articles (is_video) where is_video;

-- 3) Site settings: Live TV
alter table public.site_settings add column if not exists tv_live_enabled boolean not null default false;
alter table public.site_settings add column if not exists tv_live_title text;
alter table public.site_settings add column if not exists tv_live_url text;

-- 4) Ads: allow TV slots (if ads table exists with a slot check, extend it)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='ads') then
    alter table public.ads drop constraint if exists ads_slot_check;
    alter table public.ads add constraint ads_slot_check
      check (slot in ('top_banner','mid_home','in_article','article_sidebar','tv_home_banner','tv_player','tv_sidebar'));
  end if;
end $$;

-- 5) Helpful view-like ordering index
create index if not exists tv_shows_order_idx on public.tv_shows (display_order asc, created_at desc);
