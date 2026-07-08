-- Space Salvager Phase 7 backend schema.
-- Apply via Supabase CLI: `supabase db push` or paste into the SQL editor.

-- Profiles mirror auth.users and carry display metadata for leaderboards.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can upsert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Hybrid cloud save: summary columns for quick queries + full JSON blob.
create table if not exists public.cloud_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  save_version int not null,
  updated_at timestamptz not null default now(),
  local_revision bigint not null default 0,
  credits bigint not null default 0,
  sector_reached int not null default 1,
  highest_wave int not null default 0,
  save_blob jsonb not null
);

alter table public.cloud_saves enable row level security;

create policy "Users can read own cloud save"
  on public.cloud_saves for select
  using (auth.uid() = user_id);

create policy "Users can upsert own cloud save"
  on public.cloud_saves for insert
  with check (auth.uid() = user_id);

create policy "Users can update own cloud save"
  on public.cloud_saves for update
  using (auth.uid() = user_id);

-- Leaderboard entries — server validates via Edge Function before insert.
create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  score int not null,
  sector int not null,
  wave int not null,
  duration_ms int not null,
  submitted_at timestamptz not null default now()
);

create index if not exists leaderboard_entries_score_idx
  on public.leaderboard_entries (score desc, submitted_at desc);

alter table public.leaderboard_entries enable row level security;

create policy "Anyone can read leaderboard"
  on public.leaderboard_entries for select
  using (true);

create policy "Users can insert own leaderboard entry"
  on public.leaderboard_entries for insert
  with check (auth.uid() = user_id);

-- Remote config overrides — shallow-merged over bundled JSON at boot.
create table if not exists public.remote_config (
  key text primary key,
  value jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.remote_config enable row level security;

create policy "Anyone can read remote config"
  on public.remote_config for select
  using (true);

-- Daily events — one active row per calendar day.
create table if not exists public.daily_events (
  id text primary key,
  active_date date not null unique,
  title text not null,
  description text not null,
  modifiers jsonb not null default '[]'::jsonb,
  expires_at timestamptz not null
);

alter table public.daily_events enable row level security;

create policy "Anyone can read daily events"
  on public.daily_events for select
  using (true);
