-- Préférences d'affichage d'un compte (1 ligne par utilisateur, absente tant
-- qu'il n'a rien choisi). Un visiteur anonyme garde les siennes dans un cookie.
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  -- Filtre « Catégorie » de l'agenda, sous la forme portée par l'URL.
  category_filter text[] not null default '{}' check (cardinality(category_filter) <= 100),
  updated_at timestamptz not null default now()
);

grant select, insert, update on public.user_preferences to authenticated;
grant all on public.user_preferences to service_role;

alter table public.user_preferences enable row level security;

drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences
  for select
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
