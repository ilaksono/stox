-- Users live in Supabase Auth (auth.users). Each holding belongs to one user.
create table public.holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ticker text not null check (ticker ~ '^[A-Z][A-Z0-9.\-]{0,9}$'),
  amount_usd numeric(14, 2) not null check (amount_usd > 0),
  created_at timestamptz not null default now(),
  unique (user_id, ticker)
);

-- Every AI analysis run is kept, so you can see how the call changed over time.
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  holding_id uuid not null references public.holdings (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recommendation text not null check (recommendation in ('buy', 'hold', 'sell')),
  confidence text not null check (confidence in ('low', 'medium', 'high')),
  summary text not null,
  bull_case text[] not null default '{}',
  bear_case text[] not null default '{}',
  report text not null,
  created_at timestamptz not null default now()
);

create index analyses_holding_created_idx on public.analyses (holding_id, created_at desc);

alter table public.holdings enable row level security;
alter table public.analyses enable row level security;

create policy "Users manage their own holdings" on public.holdings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own analyses" on public.analyses
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
