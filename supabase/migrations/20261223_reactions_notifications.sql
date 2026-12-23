-- Le sapin des vœux — réactions et notifications
-- À exécuter une seule fois dans Supabase > SQL Editor, après le schéma initial.
-- Migration idempotente : les CREATE TABLE / policies / triggers peuvent être rejoués.

create table if not exists public.wish_reactions (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  wish_id uuid not null references public.wishes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('heart', 'star', 'snowflake')),
  created_at timestamptz not null default now(),
  constraint wish_reactions_one_per_user unique (wish_id, user_id)
);

create index if not exists wish_reactions_tree_id_idx on public.wish_reactions(tree_id);
create index if not exists wish_reactions_wish_id_idx on public.wish_reactions(wish_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  tree_id uuid not null references public.trees(id) on delete cascade,
  tree_name varchar(60) not null,
  tree_slug varchar(40) not null,
  wish_id uuid references public.wishes(id) on delete cascade,
  event_type text not null check (event_type in ('wish_added', 'wish_reacted')),
  message varchar(180) not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_created_idx
  on public.notifications(recipient_id, created_at desc);
create index if not exists notifications_recipient_unread_idx
  on public.notifications(recipient_id, is_read)
  where is_read = false;

-- Vérifie que le tree_id transmis correspond bien au sapin du vœu.
create or replace function public.validate_wish_reaction_tree()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actual_tree_id uuid;
begin
  select tree_id into actual_tree_id
  from public.wishes
  where id = new.wish_id;

  if actual_tree_id is null then
    raise exception 'WISH_NOT_FOUND';
  end if;

  if new.tree_id is distinct from actual_tree_id then
    raise exception 'REACTION_TREE_MISMATCH';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_wish_reaction_tree() from public;
drop trigger if exists wish_reactions_validate_tree on public.wish_reactions;
create trigger wish_reactions_validate_tree
before insert or update of tree_id, wish_id on public.wish_reactions
for each row execute function public.validate_wish_reaction_tree();

-- Notifie le propriétaire lorsqu'un visiteur accroche un nouveau vœu.
create or replace function public.notify_tree_owner_of_new_wish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tree_owner_id uuid;
  tree_title text;
  tree_public_slug text;
begin
  select owner_id, name, slug
    into tree_owner_id, tree_title, tree_public_slug
  from public.trees
  where id = new.tree_id;

  if tree_owner_id is not null and tree_owner_id <> new.author_id then
    insert into public.notifications (
      recipient_id, actor_id, tree_id, tree_name, tree_slug,
      wish_id, event_type, message
    ) values (
      tree_owner_id, new.author_id, new.tree_id, tree_title, tree_public_slug,
      new.id, 'wish_added', 'Un nouveau vœu vient d’être accroché à votre sapin.'
    );
  end if;

  return new;
end;
$$;

revoke all on function public.notify_tree_owner_of_new_wish() from public;
drop trigger if exists wishes_notify_tree_owner on public.wishes;
create trigger wishes_notify_tree_owner
after insert on public.wishes
for each row execute function public.notify_tree_owner_of_new_wish();

-- Notifie l'auteur d'un vœu lorsqu'une autre personne y réagit.
-- Une fenêtre de 10 minutes évite de multiplier les notifications lors de clics répétés.
create or replace function public.notify_wish_author_of_reaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wish_author_id uuid;
  tree_title text;
  tree_public_slug text;
begin
  select wish.author_id, tree.name, tree.slug
    into wish_author_id, tree_title, tree_public_slug
  from public.wishes wish
  join public.trees tree on tree.id = wish.tree_id
  where wish.id = new.wish_id;

  if wish_author_id is not null and wish_author_id <> new.user_id
     and not exists (
       select 1
       from public.notifications notification
       where notification.recipient_id = wish_author_id
         and notification.actor_id = new.user_id
         and notification.wish_id = new.wish_id
         and notification.event_type = 'wish_reacted'
         and notification.created_at > now() - interval '10 minutes'
     ) then
    insert into public.notifications (
      recipient_id, actor_id, tree_id, tree_name, tree_slug,
      wish_id, event_type, message
    ) values (
      wish_author_id, new.user_id, new.tree_id, tree_title, tree_public_slug,
      new.wish_id, 'wish_reacted', 'Quelqu’un a envoyé une réaction à votre vœu.'
    );
  end if;

  return new;
end;
$$;

revoke all on function public.notify_wish_author_of_reaction() from public;
drop trigger if exists wish_reactions_notify_author on public.wish_reactions;
create trigger wish_reactions_notify_author
after insert on public.wish_reactions
for each row execute function public.notify_wish_author_of_reaction();

-- Sécurité des réactions.
alter table public.wish_reactions enable row level security;
revoke all on public.wish_reactions from anon, authenticated;
grant select on public.wish_reactions to anon, authenticated;
grant insert, update, delete on public.wish_reactions to authenticated;

drop policy if exists "Visitors can read reactions on accessible trees" on public.wish_reactions;
create policy "Visitors can read reactions on accessible trees"
on public.wish_reactions for select
to anon, authenticated
using (
  exists (
    select 1 from public.trees tree
    where tree.id = wish_reactions.tree_id
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Users can add their own reactions" on public.wish_reactions;
create policy "Users can add their own reactions"
on public.wish_reactions for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.trees tree
    where tree.id = wish_reactions.tree_id
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Users can update their own reactions" on public.wish_reactions;
create policy "Users can update their own reactions"
on public.wish_reactions for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.trees tree
    where tree.id = wish_reactions.tree_id
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Users can delete their own reactions" on public.wish_reactions;
create policy "Users can delete their own reactions"
on public.wish_reactions for delete
to authenticated
using (user_id = (select auth.uid()));

-- Les notifications sont privées : seul leur destinataire peut les lire et les marquer comme lues.
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

drop policy if exists "Users can read their own notifications" on public.notifications;
create policy "Users can read their own notifications"
on public.notifications for select
to authenticated
using (recipient_id = (select auth.uid()));

drop policy if exists "Users can mark their own notifications as read" on public.notifications;
create policy "Users can mark their own notifications as read"
on public.notifications for update
to authenticated
using (recipient_id = (select auth.uid()))
with check (recipient_id = (select auth.uid()));

-- Realtime : réactions du sapin courant et notifications du compte courant.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wish_reactions'
  ) then
    alter publication supabase_realtime add table public.wish_reactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

alter table public.wish_reactions replica identity full;
alter table public.notifications replica identity full;
