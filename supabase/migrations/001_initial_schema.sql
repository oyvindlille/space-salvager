-- Space Salvager Phase 7 backend schema (hardened per Supabase security checklist).
-- Apply via Supabase CLI/MCP: `supabase db push` or apply_migration.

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
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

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
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own cloud save"
  on public.cloud_saves for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own cloud save"
  on public.cloud_saves for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Leaderboard entries — inserts only via Edge Function (service role), reads are public.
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
  to anon, authenticated
  using (true);

-- Remote config overrides — read-only from clients; writes via dashboard/SQL only.
create table if not exists public.remote_config (
  key text primary key,
  value jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.remote_config enable row level security;

create policy "Anyone can read remote config"
  on public.remote_config for select
  to anon, authenticated
  using (true);

-- Daily events — read-only from clients.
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
  to anon, authenticated
  using (true);

-- Expose tables to the Data API roles (RLS still governs row access).
grant usage on schema public to anon, authenticated;
grant select on public.remote_config, public.daily_events, public.leaderboard_entries to anon, authenticated;
grant select, insert, update on public.profiles, public.cloud_saves to authenticated;
