create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  constraint seasons_date_range_check check (start_date <= end_date)
);

create table if not exists public.season_drops (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  drop_date date not null,
  drop_type text not null default 'Daily',
  created_at timestamptz not null default now(),
  constraint season_drops_season_date_unique unique (season_id, drop_date)
);

create table if not exists public.user_season_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id uuid not null references public.seasons(id) on delete cascade,
  active_days integer not null default 0,
  tier text not null default 'Newcomer',
  updated_at timestamptz not null default now(),
  constraint user_season_progress_user_season_unique unique (user_id, season_id),
  constraint user_season_progress_active_days_check check (active_days >= 0),
  constraint user_season_progress_tier_check check (
    tier in ('Newcomer', 'Regular', 'Dedicated', 'Champion', 'Legend')
  )
);

alter table public.seasons enable row level security;
alter table public.season_drops enable row level security;
alter table public.user_season_progress enable row level security;

drop policy if exists "Anyone can read seasons" on public.seasons;
create policy "Anyone can read seasons"
  on public.seasons for select
  using (true);

drop policy if exists "Anyone can read season drops" on public.season_drops;
create policy "Anyone can read season drops"
  on public.season_drops for select
  using (true);

drop policy if exists "Users can read their season progress" on public.user_season_progress;
create policy "Users can read their season progress"
  on public.user_season_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their season progress" on public.user_season_progress;
create policy "Users can create their season progress"
  on public.user_season_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their season progress" on public.user_season_progress;
create policy "Users can update their season progress"
  on public.user_season_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select on public.seasons, public.season_drops to anon, authenticated;
grant select, insert, update on public.user_season_progress to authenticated;
