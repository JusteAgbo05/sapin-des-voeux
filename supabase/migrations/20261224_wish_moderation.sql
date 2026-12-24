-- Le sapin des vœux — signalement et modération des souhaits
-- À exécuter une fois dans Supabase > SQL Editor, après les migrations réactions/notifications et audio.
-- Cette migration est conçue pour être rejouée sans dupliquer les tables, politiques, fonctions ou triggers.

create table if not exists public.wish_reports (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  wish_id uuid references public.wishes(id) on delete set null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('inappropriate', 'spam', 'harassment', 'personal_information', 'other')),
  details varchar(300),
  reported_message varchar(120) not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed', 'actioned')),
  moderation_note varchar(300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  constraint wish_reports_one_per_user_per_wish unique (wish_id, reporter_id)
);

create index if not exists wish_reports_tree_status_created_idx
  on public.wish_reports(tree_id, status, created_at desc);
create index if not exists wish_reports_reporter_created_idx
  on public.wish_reports(reporter_id, created_at desc);

alter table public.wish_reports enable row level security;
revoke all on public.wish_reports from anon, authenticated;
grant select, insert on public.wish_reports to authenticated;
-- Le client ne peut modifier que le statut et la note. Le trigger fixe lui-même reviewed_at/reviewed_by.
grant update (status, moderation_note) on public.wish_reports to authenticated;

drop policy if exists "Reporters and tree owners can read reports" on public.wish_reports;
create policy "Reporters and tree owners can read reports"
on public.wish_reports for select
to authenticated
using (
  reporter_id = (select auth.uid())
  or exists (
    select 1 from public.trees tree
    where tree.id = wish_reports.tree_id
      and tree.owner_id = (select auth.uid())
  )
);

drop policy if exists "Visitors can report wishes on accessible trees" on public.wish_reports;
create policy "Visitors can report wishes on accessible trees"
on public.wish_reports for insert
to authenticated
with check (
  reporter_id = (select auth.uid())
  and status = 'open'
  and reviewed_at is null
  and reviewed_by is null
  and moderation_note is null
  and exists (
    select 1
    from public.trees tree
    join public.wishes wish on wish.tree_id = tree.id
    where tree.id = wish_reports.tree_id
      and wish.id = wish_reports.wish_id
      and (tree.is_public = true or tree.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Tree owners can moderate reports" on public.wish_reports;
create policy "Tree owners can moderate reports"
on public.wish_reports for update
to authenticated
using (
  exists (
    select 1 from public.trees tree
    where tree.id = wish_reports.tree_id
      and tree.owner_id = (select auth.uid())
  )
)
with check (
  status in ('open', 'reviewed', 'dismissed', 'actioned')
  and exists (
    select 1 from public.trees tree
    where tree.id = wish_reports.tree_id
      and tree.owner_id = (select auth.uid())
  )
);

-- Le serveur fixe le texte signalé et limite les signalements à cinq par heure et par session.
create or replace function public.prepare_wish_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actual_author_id uuid;
  actual_message text;
  tree_owner_id uuid;
  tree_is_public boolean;
  recent_reports integer;
begin
  if new.reporter_id is distinct from (select auth.uid()) then
    raise exception 'REPORTER_ID_MISMATCH';
  end if;

  select wish.author_id, wish.message, tree.owner_id, tree.is_public
    into actual_author_id, actual_message, tree_owner_id, tree_is_public
  from public.wishes wish
  join public.trees tree on tree.id = wish.tree_id
  where wish.id = new.wish_id
    and wish.tree_id = new.tree_id;

  if not found then
    raise exception 'REPORT_WISH_NOT_FOUND';
  end if;

  if actual_author_id = new.reporter_id then
    raise exception 'SELF_REPORT_NOT_ALLOWED';
  end if;

  if not tree_is_public and tree_owner_id <> new.reporter_id then
    raise exception 'REPORT_TREE_NOT_ACCESSIBLE';
  end if;

  -- Sérialise les requêtes d'un même reporter avant de vérifier le quota horaire.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.reporter_id::text, 41723));
  select count(*)::integer into recent_reports
  from public.wish_reports report
  where report.reporter_id = new.reporter_id
    and report.created_at > now() - interval '1 hour';

  if recent_reports >= 5 then
    raise exception 'REPORT_RATE_LIMIT';
  end if;

  new.reported_message := left(trim(actual_message), 120);
  new.details := nullif(left(trim(coalesce(new.details, '')), 300), '');
  new.created_at := now();
  new.status := 'open';
  new.moderation_note := null;
  new.reviewed_at := null;
  new.reviewed_by := null;
  return new;
end;
$$;

revoke all on function public.prepare_wish_report() from public;
drop trigger if exists wish_reports_prepare_before_insert on public.wish_reports;
create trigger wish_reports_prepare_before_insert
before insert on public.wish_reports
for each row execute function public.prepare_wish_report();

-- Seul le propriétaire du sapin peut changer l'état d'un signalement.
create or replace function public.guard_wish_report_moderation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- La FK ON DELETE SET NULL conserve l'historique lorsqu'un auteur ou le propriétaire retire un vœu.
  if old.wish_id is not null
     and new.wish_id is null
     and not exists (select 1 from public.wishes wish where wish.id = old.wish_id) then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.tree_id is distinct from old.tree_id
     or new.wish_id is distinct from old.wish_id
     or new.reporter_id is distinct from old.reporter_id
     or new.reason is distinct from old.reason
     or new.details is distinct from old.details
     or new.reported_message is distinct from old.reported_message
     or new.created_at is distinct from old.created_at then
    raise exception 'REPORT_CONTENT_IMMUTABLE';
  end if;

  if not exists (
    select 1 from public.trees tree
    where tree.id = old.tree_id
      and tree.owner_id = (select auth.uid())
  ) then
    raise exception 'REPORT_MODERATION_FORBIDDEN';
  end if;

  if new.status not in ('open', 'reviewed', 'dismissed', 'actioned') then
    raise exception 'REPORT_STATUS_INVALID';
  end if;

  new.moderation_note := nullif(left(trim(coalesce(new.moderation_note, '')), 300), '');
  new.reviewed_at := now();
  new.reviewed_by := (select auth.uid());
  return new;
end;
$$;

revoke all on function public.guard_wish_report_moderation() from public;
drop trigger if exists wish_reports_guard_update on public.wish_reports;
create trigger wish_reports_guard_update
before update on public.wish_reports
for each row execute function public.guard_wish_report_moderation();

-- Étend les notifications existantes pour avertir le propriétaire d'un signalement.
alter table public.notifications drop constraint if exists notifications_event_type_check;
alter table public.notifications
  add constraint notifications_event_type_check
  check (event_type in ('wish_added', 'wish_reacted', 'voice_added', 'wish_reported'));

create or replace function public.notify_tree_owner_of_wish_report()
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

  if tree_owner_id is not null and tree_owner_id <> new.reporter_id then
    insert into public.notifications (
      recipient_id, actor_id, tree_id, tree_name, tree_slug,
      wish_id, event_type, message
    ) values (
      tree_owner_id, new.reporter_id, new.tree_id, tree_title, tree_public_slug,
      new.wish_id, 'wish_reported', 'Un vœu de votre sapin a été signalé et attend votre examen.'
    );
  end if;

  return new;
end;
$$;

revoke all on function public.notify_tree_owner_of_wish_report() from public;
drop trigger if exists wish_reports_notify_tree_owner on public.wish_reports;
create trigger wish_reports_notify_tree_owner
after insert on public.wish_reports
for each row execute function public.notify_tree_owner_of_wish_report();

-- Les propriétaires reçoivent les signalements en temps réel (RLS limite les événements visibles).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'wish_reports'
  ) then
    alter publication supabase_realtime add table public.wish_reports;
  end if;
end;
$$;

alter table public.wish_reports replica identity full;
