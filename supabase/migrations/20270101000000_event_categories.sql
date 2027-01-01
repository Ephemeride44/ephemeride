-- Catégories d'événements : une liste gérée par les super admins, et plusieurs
-- catégories possibles par événement.
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists categories_name_key on public.categories (lower(name));

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;

alter table public.categories enable row level security;

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories
  for select
  using (true);

drop policy if exists "categories_superadmin_write" on public.categories;
create policy "categories_superadmin_write"
  on public.categories
  for all
  to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- Les catégories sont portées par l'événement, sans table de liaison : une
-- proposition anonyme ne peut ni relire ni compléter sa ligne après l'insertion.
-- Les deux triggers ci-dessous tiennent lieu de clé étrangère.
alter table public.events
  add column if not exists category_ids uuid[] not null default '{}';

create index if not exists events_category_ids_idx on public.events using gin (category_ids);

-- Écarte les doublons et les catégories inconnues, et range les autres dans
-- l'ordre de la liste.
create or replace function public.clean_event_categories()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  new.category_ids := array(
    select c.id from public.categories c
    where c.id = any(new.category_ids)
    order by c.position, c.name
  );
  return new;
end;
$$;

drop trigger if exists clean_event_categories on public.events;
create trigger clean_event_categories
  before insert or update of category_ids on public.events
  for each row execute function public.clean_event_categories();

-- Supprimer une catégorie la retire des événements, qui sont conservés.
create or replace function public.remove_category_from_events()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update public.events
  set category_ids = array_remove(category_ids, old.id)
  where category_ids @> array[old.id];
  return old;
end;
$$;

revoke execute on function public.remove_category_from_events() from public, anon, authenticated;

drop trigger if exists remove_category_from_events on public.categories;
create trigger remove_category_from_events
  after delete on public.categories
  for each row execute function public.remove_category_from_events();

-- Liste de départ, modifiable ensuite dans Administration > Paramètres. Ignorée
-- si la liste existe déjà, pour ne pas y remettre une catégorie supprimée.
insert into public.categories (name, position)
select name, position
from (values
  ('Concert', 1),
  ('DJ set', 2),
  ('Théâtre', 3),
  ('Danse', 4),
  ('Exposition', 5),
  ('Cirque', 6),
  ('Nature', 7),
  ('Enfance', 8),
  ('Don du sang', 9),
  ('Vide grenier', 10),
  ('Atelier', 11),
  ('Lecture', 12),
  ('Autre', 13)
) as initial (name, position)
where not exists (select 1 from public.categories);
