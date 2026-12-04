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

-- No-login mode: the public key may touch ONLY this user's Reset 90 rows/photos and read their Rebirth rows.
-- user id: 7e0db1ec-dca7-4906-b869-dd2f128d72b1 (change it here and in config.js if the account changes)
create policy "reset90 no-login owner rows" on public.reset_logs for all to anon
  using (user_id = '7e0db1ec-dca7-4906-b869-dd2f128d72b1'::uuid) with check (user_id = '7e0db1ec-dca7-4906-b869-dd2f128d72b1'::uuid);
grant select, insert, update, delete on table public.reset_logs to anon;
create policy "reset90 no-login read rebirth" on public.logs for select to anon
  using (user_id = '7e0db1ec-dca7-4906-b869-dd2f128d72b1'::uuid);
grant select on table public.logs to anon;
create policy "reset90 no-login photos select" on storage.objects for select to anon using (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = '7e0db1ec-dca7-4906-b869-dd2f128d72b1');
create policy "reset90 no-login photos insert" on storage.objects for insert to anon with check (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = '7e0db1ec-dca7-4906-b869-dd2f128d72b1');
create policy "reset90 no-login photos update" on storage.objects for update to anon using (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = '7e0db1ec-dca7-4906-b869-dd2f128d72b1');
create policy "reset90 no-login photos delete" on storage.objects for delete to anon using (bucket_id = 'reset-photos' and (storage.foldername(name))[1] = '7e0db1ec-dca7-4906-b869-dd2f128d72b1');

-- ============ Reminders (v4) ============
-- Server-only secrets: VAPID keys for web push and the cron key. RLS on, no policies, so the public key can't read them.
-- Values were inserted directly in the database and are NOT stored in this repo.
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table if not exists public.app_secrets (name text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on table public.app_secrets from anon, authenticated;
-- Schedules (UTC): 03:00 = 8:30 AM IST, 12:30 = 6 PM IST, 17:00 = 10:30 PM IST
-- select cron.schedule('reset90-morning', '0 3 * * *',  $$select net.http_post(url:='https://sihzmxkdytbdopixuxwi.supabase.co/functions/v1/reset90-remind', headers:=jsonb_build_object('Content-Type','application/json','x-cron-key',(select value from public.app_secrets where name='cron_key')), body:='{"slot":"morning"}'::jsonb)$$);
-- select cron.schedule('reset90-evening', '30 12 * * *', ... body '{"slot":"evening"}');
-- select cron.schedule('reset90-night',   '0 17 * * *', ... body '{"slot":"night"}');
