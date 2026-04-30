-- Lazy Fitness Planner — initial schema
-- Run with: supabase db push   (or paste into the SQL editor)

create extension if not exists "pgcrypto";

-- ============================================================
-- profiles
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,

  fitness_goal text check (fitness_goal in (
    'lose_weight','build_muscle','stay_active','reduce_stress','improve_energy','just_move'
  )),
  experience_level text check (experience_level in (
    'total_beginner','some_experience','regular_exerciser','gym_rat'
  )),
  equipment text[] default '{}',
  injuries_limitations text,

  wake_up_time text default '08:00',
  sleep_time text default '23:00',
  work_start text default '09:00',
  work_end text default '18:00',
  preferred_workout_window text check (preferred_workout_window in (
    'morning_before_work','lunch_break','after_work','evening','whenever','weekends_only'
  )),
  available_days text[] default '{monday,tuesday,wednesday,thursday,friday}',
  max_workout_minutes integer default 30,

  default_energy text default 'medium' check (default_energy in (
    'zombie','low','medium','high','wired'
  )),
  honesty_level text default 'real' check (honesty_level in (
    'gentle','real','drill_sergeant'
  )),

  current_streak integer default 0,
  longest_streak integer default 0,
  total_workouts_completed integer default 0,
  total_minutes_exercised integer default 0,
  xp integer default 0,
  level integer default 1,

  plan text default 'free' check (plan in ('free','pro')),
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- weekly_plans
-- ============================================================
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  week_start date not null,
  week_end date not null,

  plan_data jsonb not null,
  original_plan_data jsonb,
  times_adjusted integer default 0,
  adjustment_log jsonb default '[]'::jsonb,

  status text default 'active' check (status in ('active','completed','archived')),
  created_at timestamptz default now()
);

create index if not exists weekly_plans_user_week_idx
  on public.weekly_plans (user_id, week_start desc);

create unique index if not exists weekly_plans_user_week_unique
  on public.weekly_plans (user_id, week_start);

-- ============================================================
-- workout_logs
-- ============================================================
create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  plan_id uuid references public.weekly_plans(id) on delete set null,
  day_of_week text not null,
  scheduled_date date not null,

  planned_workout jsonb not null,
  status text default 'pending' check (status in ('pending','completed','skipped','partial','swapped')),
  completion_percentage integer default 0 check (completion_percentage between 0 and 100),

  actual_energy_before text check (actual_energy_before in ('zombie','low','medium','high','wired')),
  actual_energy_after text check (actual_energy_after in ('dead','tired','good','energized','unstoppable')),
  mood_after text check (mood_after in ('regret','meh','decent','proud','euphoric')),
  difficulty_felt text check (difficulty_felt in ('too_easy','just_right','tough','brutal','impossible')),
  actual_duration_minutes integer,
  notes text,
  skip_reason text,

  completed_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists workout_logs_user_date_idx
  on public.workout_logs (user_id, scheduled_date desc);

-- ============================================================
-- energy_logs
-- ============================================================
create table if not exists public.energy_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  log_date date not null default current_date,
  energy_level text not null check (energy_level in ('zombie','low','medium','high','wired')),
  sleep_quality text check (sleep_quality in ('terrible','poor','okay','good','amazing')),
  stress_level text check (stress_level in ('zen','low','moderate','high','maxed_out')),
  notes text,
  created_at timestamptz default now(),
  unique (user_id, log_date)
);

-- ============================================================
-- achievements
-- ============================================================
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  achievement_key text not null,
  unlocked_at timestamptz default now(),
  unique (user_id, achievement_key)
);

-- ============================================================
-- updated_at trigger for profiles
-- ============================================================
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ============================================================
-- RLS
-- ============================================================
alter table public.profiles enable row level security;
alter table public.weekly_plans enable row level security;
alter table public.workout_logs enable row level security;
alter table public.energy_logs enable row level security;
alter table public.achievements enable row level security;

drop policy if exists "Users own their data" on public.profiles;
create policy "Users own their data" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users own their plans" on public.weekly_plans;
create policy "Users own their plans" on public.weekly_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users own their logs" on public.workout_logs;
create policy "Users own their logs" on public.workout_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users own their energy" on public.energy_logs;
create policy "Users own their energy" on public.energy_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users own their achievements" on public.achievements;
create policy "Users own their achievements" on public.achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
