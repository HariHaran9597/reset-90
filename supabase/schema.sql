-- Reset 90: already applied to the Project Rebirth Supabase project. Safe to run again.
-- ============ Reset 90 (lives at /reset/, same account) ============
create table if not exists public.reset_logs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists reset_logs_user_updated on public.reset_logs (user_id, updated_at);
alter table public.reset_logs enable row level security;
drop policy if exists "own rows only" on public.reset_logs;
create policy "own rows only" on public.reset_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on table public.reset_logs to authenticated;

-- Private bucket for progress photos, fits, skin checks and voice notes. Files live under <user_id>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reset-photos', 'reset-photos', false, 8388608, array['image/jpeg','image/png','image/webp','audio/webm','audio/mp4','audio/ogg','audio/mpeg'])
on conflict (id) do nothing;
drop policy if exists "reset photos own folder select" on storage.objects;
drop policy if exists "reset photos own folder insert" on storage.objects;
drop policy if exists "reset photos own folder update" on storage.objects;
drop policy if exists "reset photos own folder delete" on storage.objects;
create policy "reset photos own folder select" on storage.objects for select to authenticated
  using (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "reset photos own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "reset photos own folder update" on storage.objects for update to authenticated
  using (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "reset photos own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
notify pgrst, 'reload schema';
