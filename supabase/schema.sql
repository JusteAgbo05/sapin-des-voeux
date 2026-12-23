-- Le sapin des vœux — schéma Supabase initial
-- À exécuter une seule fois dans Supabase > SQL Editor.
-- Les visiteurs utilisent Supabase Auth en mode anonyme : activez Anonymous Sign-Ins
-- dans Authentication > Providers avant de tester les créations et l'ajout de vœux.

create table if not exists public.trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name varchar(60) not null default 'Mon sapin des vœux',
  slug varchar(40) not null unique check (slug ~ '^sapin-[a-z0-9-]{6,20}$'),
  settings jsonb not null default '{"lit": true}'::jsonb,
  is_public boolean not null default true,
  accepts_wishes boolean not null default true,
  max_wishes smallint not null default 16 check (max_wishes between 1 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name varchar(50),
  message varchar(120) not null check (char_length(trim(message)) between 1 and 120),
  ornament_color smallint not null default 0 check (ornament_color between 0 and 5),
  ornament_type varchar(30) not null default 'bauble',
  slot smallint not null check (slot between 0 and 15),
  is_anonymous boolean not null default true,
  created_at timestamptz not null default now(),
  constraint wishes_tree_slot_unique unique (tree_id, slot)
);

create index if not exists trees_owner_id_idx on public.trees(owner_id);
create index if not exists wishes_tree_id_created_at_idx on public.wishes(tree_id, created_at);
create index if not exists wishes_author_id_idx on public.wishes(author_id);

-- Mise à jour automatique du champ updated_at.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trees_set_updated_at on public.trees;
create trigger trees_set_updated_at
before update on public.trees
for each row execute function public.set_updated_at();

-- Attribution atomique d'un emplacement libre et limite de 16 vœux par sapin.
-- Le verrouillage de la ligne du sapin évite que deux visiteurs prennent le même emplacement.
create or replace function public.assign_wish_slot_and_enforce_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tree_accepts_wishes boolean;
  tree_max_wishes smallint;
  next_slot smallint;
begin
  select accepts_wishes, max_wishes
    into tree_accepts_wishes, tree_max_wishes
  from public.trees
  where id = new.tree_id
  for update;

  if not found then
    raise exception 'TREE_NOT_FOUND';
  end if;

  if not tree_accepts_wishes then
    raise exception 'WISHES_CLOSED';
  end if;

  select candidate::smallint
    into next_slot
  from generate_series(0, tree_max_wishes - 1) as candidate
  where not exists (
    select 1 from public.wishes existing
    where existing.tree_id = new.tree_id
      and existing.slot = candidate
  )
  order by candidate
  limit 1;

  if next_slot is null then
    raise exception 'SAPIN_FULL';
  end if;

  new.slot = next_slot;
  return new;
end;
$$;

revoke all on function public.assign_wish_slot_and_enforce_limit() from public;
revoke all on function public.set_updated_at() from public;

drop trigger if exists wishes_assign_slot_before_insert on public.wishes;
create trigger wishes_assign_slot_before_insert
before insert on public.wishes
for each row execute function public.assign_wish_slot_and_enforce_limit();

-- Activer RLS sur toutes les tables exposées.
alter table public.trees enable row level security;
alter table public.wishes enable row level security;

-- Privilèges minimaux : les politiques RLS ci-dessous restreignent ensuite les lignes.
revoke all on public.trees from anon, authenticated;
revoke all on public.wishes from anon, authenticated;
grant select on public.trees to anon, authenticated;
grant insert, update, delete on public.trees to authenticated;
grant select on public.wishes to anon, authenticated;
grant insert, delete on public.wishes to authenticated;

-- Un visiteur peut lire un sapin public ; le propriétaire peut toujours lire le sien.
drop policy if exists "Public can read public trees" on public.trees;
create policy "Public can read public trees"
on public.trees for select
to anon, authenticated
using (is_public = true or owner_id = (select auth.uid()));

-- Seul l'utilisateur de la session qui a créé le sapin peut le créer/modifier/supprimer.
drop policy if exists "Users can create their own trees" on public.trees;
create policy "Users can create their own trees"
on public.trees for insert
to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Owners can update their trees" on public.trees;
create policy "Owners can update their trees"
on public.trees for update
to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Owners can delete their trees" on public.trees;
create policy "Owners can delete their trees"
on public.trees for delete
to authenticated
using (owner_id = (select auth.uid()));

-- Les vœux d'un sapin public sont visibles par tous. Les sapins privés restent réservés au propriétaire.
drop policy if exists "Visitors can read wishes on accessible trees" on public.wishes;
create policy "Visitors can read wishes on accessible trees"
on public.wishes for select
to anon, authenticated
using (
  exists (
    select 1 from public.trees tree
    where tree.id = wishes.tree_id
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

-- Les visiteurs doivent être connectés (la connexion anonyme suffit) pour accrocher un vœu.
drop policy if exists "Visitors can add wishes to public trees" on public.wishes;
create policy "Visitors can add wishes to public trees"
on public.wishes for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.trees tree
    where tree.id = wishes.tree_id
      and tree.is_public = true
      and tree.accepts_wishes = true
  )
);

-- L'auteur peut retirer son propre vœu ; le propriétaire du sapin peut modérer tous les vœux.
drop policy if exists "Authors and tree owners can delete wishes" on public.wishes;
create policy "Authors and tree owners can delete wishes"
on public.wishes for delete
to authenticated
using (
  author_id = (select auth.uid())
  or exists (
    select 1 from public.trees tree
    where tree.id = wishes.tree_id
      and tree.owner_id = (select auth.uid())
  )
);

-- Activer les événements Realtime pour la table wishes, sans échouer si elle est déjà publiée.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'wishes'
  ) then
    alter publication supabase_realtime add table public.wishes;
  end if;
end;
$$;
