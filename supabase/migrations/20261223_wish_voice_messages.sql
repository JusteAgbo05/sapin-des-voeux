-- Le sapin des vœux — messages vocaux attachés aux décorations
-- À exécuter une seule fois dans Supabase > SQL Editor, après le schéma initial
-- et la migration réactions/notifications.
-- La migration est conçue pour pouvoir être rejouée sans dupliquer les objets.

create table if not exists public.wish_voice_messages (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null unique references public.wishes(id) on delete cascade,
  tree_id uuid not null references public.trees(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav')),
  duration_ms integer not null check (duration_ms between 500 and 30000),
  file_size_bytes integer not null check (file_size_bytes between 1 and 3145728),
  created_at timestamptz not null default now()
);

create index if not exists wish_voice_messages_tree_id_idx
  on public.wish_voice_messages(tree_id);
create index if not exists wish_voice_messages_author_id_idx
  on public.wish_voice_messages(author_id);

alter table public.wish_voice_messages enable row level security;
revoke all on public.wish_voice_messages from anon, authenticated;
grant select on public.wish_voice_messages to anon, authenticated;
grant insert, delete on public.wish_voice_messages to authenticated;

drop policy if exists "Visitors can read voice messages on accessible trees" on public.wish_voice_messages;
create policy "Visitors can read voice messages on accessible trees"
on public.wish_voice_messages for select
to anon, authenticated
using (
  exists (
    select 1 from public.trees tree
    where tree.id = wish_voice_messages.tree_id
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Authors can attach voice messages to their wishes" on public.wish_voice_messages;
create policy "Authors can attach voice messages to their wishes"
on public.wish_voice_messages for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1
    from public.wishes wish
    join public.trees tree on tree.id = wish.tree_id
    where wish.id = wish_voice_messages.wish_id
      and wish.tree_id = wish_voice_messages.tree_id
      and wish.author_id = (select auth.uid())
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Authors and tree owners can remove voice messages" on public.wish_voice_messages;
create policy "Authors and tree owners can remove voice messages"
on public.wish_voice_messages for delete
to authenticated
using (
  author_id = (select auth.uid())
  or exists (
    select 1 from public.trees tree
    where tree.id = wish_voice_messages.tree_id
      and tree.owner_id = (select auth.uid())
  )
);

-- Bucket privé : l'application délivre des URL signées après vérification des droits.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wish-audios',
  'wish-audios',
  false,
  3145728,
  array['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Téléchargement : seuls les messages liés à un sapin public ou possédé par l'utilisateur sont accessibles.
drop policy if exists "Read voice objects for accessible trees" on storage.objects;
create policy "Read voice objects for accessible trees"
on storage.objects for select
to authenticated
using (
  bucket_id = 'wish-audios'
  and exists (
    select 1
    from public.wish_voice_messages voice
    join public.trees tree on tree.id = voice.tree_id
    where voice.storage_path = storage.objects.name
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

-- Envoi : l'objet doit être rangé sous tree_id/wish_id/user_id.extension
-- et l'utilisateur doit être l'auteur du vœu correspondant.
drop policy if exists "Authors can upload their own wish voice objects" on storage.objects;
create policy "Authors can upload their own wish voice objects"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'wish-audios'
  and array_length(storage.foldername(name), 1) = 2
  and split_part(name, '/', 3) ~ (
    '^' || (select auth.uid())::text || '\.(webm|m4a|ogg|mp3|wav)$'
  )
  and exists (
    select 1
    from public.wishes wish
    join public.trees tree on tree.id = wish.tree_id
    where wish.id::text = split_part(storage.objects.name, '/', 2)
      and wish.tree_id::text = split_part(storage.objects.name, '/', 1)
      and wish.author_id = (select auth.uid())
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

-- Suppression : l'auteur ou le propriétaire du sapin peut supprimer le fichier audio.
drop policy if exists "Authors and tree owners can delete wish voice objects" on storage.objects;
create policy "Authors and tree owners can delete wish voice objects"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'wish-audios'
  and exists (
    select 1
    from public.wish_voice_messages voice
    join public.trees tree on tree.id = voice.tree_id
    where voice.storage_path = storage.objects.name
      and (voice.author_id = (select auth.uid()) or tree.owner_id = (select auth.uid()))
  )
);

-- Une notification est envoyée au propriétaire lorsqu'un invité ajoute un message vocal.
alter table public.notifications drop constraint if exists notifications_event_type_check;
alter table public.notifications
  add constraint notifications_event_type_check
  check (event_type in ('wish_added', 'wish_reacted', 'voice_added'));

create or replace function public.notify_tree_owner_of_voice_message()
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
      new.wish_id, 'voice_added', 'Un proche a ajouté un message vocal à l’un des vœux de votre sapin.'
    );
  end if;

  return new;
end;
$$;

revoke all on function public.notify_tree_owner_of_voice_message() from public;
drop trigger if exists wish_voice_messages_notify_tree_owner on public.wish_voice_messages;
create trigger wish_voice_messages_notify_tree_owner
after insert on public.wish_voice_messages
for each row execute function public.notify_tree_owner_of_voice_message();

-- Realtime permet d'afficher l'indicateur vocal sur les autres appareils sans recharger la page.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'wish_voice_messages'
  ) then
    alter publication supabase_realtime add table public.wish_voice_messages;
  end if;
end;
$$;

alter table public.wish_voice_messages replica identity full;
