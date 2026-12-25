-- CampusStream Optional Cloud Sync & Realtime Schema (Supabase / PostgreSQL)
-- Run this SQL in your Supabase Dashboard -> SQL Editor to enable multi-user sync & Watch Party.

-- 1. Shared Community Catalog (Custom Videos & Playlists added via "+ Add Video")
create table if not exists public.movies (
  id text primary key,
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- 2. User Library (Watchlist, Continue Watching, Hostel Night Collections, Moment Bookmarks)
create table if not exists public.user_library (
  profile_id text primary key,
  watchlist jsonb not null default '[]'::jsonb,
  continue_watching jsonb not null default '[]'::jsonb,
  collections jsonb not null default '[]'::jsonb,
  moments jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Live Community Trending Upvotes
create table if not exists public.upvotes (
  media_id text primary key,
  count integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists idx_movies_created_at on public.movies (created_at desc);
create index if not exists idx_upvotes_count on public.upvotes (count desc);

-- Enable Row Level Security (RLS)
alter table public.movies enable row level security;
alter table public.user_library enable row level security;
alter table public.upvotes enable row level security;

-- Campus Hub Open Access Policies (adjust for authenticated auth.uid() if adding login later)
drop policy if exists "Public read movies" on public.movies;
create policy "Public read movies" on public.movies for select using (true);

drop policy if exists "Public insert movies" on public.movies;
create policy "Public insert movies" on public.movies for insert with check (true);

drop policy if exists "Public update movies" on public.movies;
create policy "Public update movies" on public.movies for update using (true);

drop policy if exists "Public delete movies" on public.movies;
create policy "Public delete movies" on public.movies for delete using (true);

drop policy if exists "Public manage user_library" on public.user_library;
create policy "Public manage user_library" on public.user_library for all using (true) with check (true);

drop policy if exists "Public manage upvotes" on public.upvotes;
create policy "Public manage upvotes" on public.upvotes for all using (true) with check (true);

-- Enable Realtime broadcasts on shared catalog & upvotes tables
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'movies'
  ) then
    alter publication supabase_realtime add table public.movies;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'upvotes'
  ) then
    alter publication supabase_realtime add table public.upvotes;
  end if;
end $$;
