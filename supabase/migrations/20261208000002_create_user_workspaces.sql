-- Migration: Create user_workspaces table for authenticated users' imported/manual agency data
-- Enforces strict Row Level Security (RLS) so each user can only access their own workspaces.

create table if not exists public.user_workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  city text not null default 'Mumbai',
  source_type text not null default 'manual' check (source_type in ('manual', 'csv_upload', 'json_upload', 'api_sync')),
  dataset jsonb not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists user_workspaces_user_id_idx
  on public.user_workspaces (user_id, updated_at desc);

create or replace function public.set_user_workspaces_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists user_workspaces_set_updated_at on public.user_workspaces;
create trigger user_workspaces_set_updated_at
  before update on public.user_workspaces
  for each row
  execute function public.set_user_workspaces_updated_at();

alter table public.user_workspaces enable row level security;

drop policy if exists "Users can view their own workspaces" on public.user_workspaces;
create policy "Users can view their own workspaces"
  on public.user_workspaces
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own workspaces" on public.user_workspaces;
create policy "Users can insert their own workspaces"
  on public.user_workspaces
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own workspaces" on public.user_workspaces;
create policy "Users can update their own workspaces"
  on public.user_workspaces
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own workspaces" on public.user_workspaces;
create policy "Users can delete their own workspaces"
  on public.user_workspaces
  for delete
  to authenticated
  using (auth.uid() = user_id);
