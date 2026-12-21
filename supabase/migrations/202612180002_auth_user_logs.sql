-- Supabase Auth profiles, immutable activity history, and per-user attendance logs.
-- Safe to re-run. Apply after the PYQ Vault migration.

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  phone text not null default '',
  avatar_path text,
  role text not null default 'student' check (role in ('student', 'admin')),
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('sign_up', 'sign_in', 'sign_out', 'attendance_marked', 'attendance_deleted')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('present', 'absent')),
  marked_at timestamptz not null default now(),
  photo_path text,
  latitude double precision,
  longitude double precision,
  primary key (user_id, attendance_date),
  constraint attendance_photo_only_for_present check (status = 'present' or photo_path is null),
  constraint attendance_location_pair check ((latitude is null) = (longitude is null))
);

create index if not exists user_activity_logs_user_created_idx
  on public.user_activity_logs (user_id, created_at desc);
create index if not exists attendance_logs_date_idx
  on public.attendance_logs (attendance_date desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_profiles profile
    where profile.id = auth.uid()
      and profile.role = 'admin'
      and profile.is_blocked = false
  );
$$;

grant execute on function public.is_admin() to authenticated;

create or replace function public.pyq_is_admin()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select public.is_admin()
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
    or coalesce(auth.jwt() ->> 'role' = 'admin', false)
    or coalesce(auth.jwt() ->> 'admin' = 'true', false)
    or coalesce(auth.jwt() ->> 'pyq_admin' = 'true', false)
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'pyq_admin' = 'true', false);
$$;

grant execute on function public.pyq_is_admin() to anon, authenticated;

create or replace function public.set_user_profile_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
before update on public.user_profiles
for each row execute function public.set_user_profile_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.phone, '')
  )
  on conflict (id) do nothing;
  insert into public.user_activity_logs (user_id, event_type)
  values (new.id, 'sign_up');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Also create profiles for Auth users that existed before this migration.
insert into public.user_profiles (id, display_name, phone)
select
  auth_user.id,
  coalesce(nullif(trim(auth_user.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(auth_user.email, ''), '@', 1)),
  coalesce(auth_user.phone, '')
from auth.users auth_user
on conflict (id) do nothing;

alter table public.user_profiles enable row level security;
alter table public.user_activity_logs enable row level security;
alter table public.attendance_logs enable row level security;

grant select on public.user_profiles to authenticated;
grant update (display_name, phone, avatar_path) on public.user_profiles to authenticated;
grant select, insert on public.user_activity_logs to authenticated;
grant select, insert, update, delete on public.attendance_logs to authenticated;

-- Roles and blocked status are intentionally not updateable by the client.
drop policy if exists user_profiles_read_self_or_admin on public.user_profiles;
create policy user_profiles_read_self_or_admin
on public.user_profiles for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists user_profiles_update_self on public.user_profiles;
create policy user_profiles_update_self
on public.user_profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists user_activity_logs_read_self_or_admin on public.user_activity_logs;
create policy user_activity_logs_read_self_or_admin
on public.user_activity_logs for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists user_activity_logs_insert_self on public.user_activity_logs;
create policy user_activity_logs_insert_self
on public.user_activity_logs for insert to authenticated
with check (user_id = auth.uid());

-- Activity history is append-only: no update/delete grants or policies.
drop policy if exists attendance_logs_read_self_or_admin on public.attendance_logs;
create policy attendance_logs_read_self_or_admin
on public.attendance_logs for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists attendance_logs_insert_self on public.attendance_logs;
create policy attendance_logs_insert_self
on public.attendance_logs for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists attendance_logs_update_self on public.attendance_logs;
create policy attendance_logs_update_self
on public.attendance_logs for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists attendance_logs_delete_self_or_admin on public.attendance_logs;
create policy attendance_logs_delete_self_or_admin
on public.attendance_logs for delete to authenticated
using (user_id = auth.uid() or public.is_admin());

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('attendance-photos', 'attendance-photos', false, array['image/jpeg']::text[])
on conflict (id) do update
set name = excluded.name,
    public = false,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists attendance_photos_read_owner_or_admin on storage.objects;
create policy attendance_photos_read_owner_or_admin
on storage.objects for select to authenticated
using (
  bucket_id = 'attendance-photos'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists attendance_photos_insert_owner on storage.objects;
create policy attendance_photos_insert_owner
on storage.objects for insert to authenticated
with check (
  bucket_id = 'attendance-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists attendance_photos_update_owner on storage.objects;
create policy attendance_photos_update_owner
on storage.objects for update to authenticated
using (
  bucket_id = 'attendance-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'attendance-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists attendance_photos_delete_owner_or_admin on storage.objects;
create policy attendance_photos_delete_owner_or_admin
on storage.objects for delete to authenticated
using (
  bucket_id = 'attendance-photos'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

-- Keep user profiles and logs live for signed-in clients.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['user_profiles', 'user_activity_logs', 'attendance_logs'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    exception
      when duplicate_object then null;
      when undefined_object then
        raise notice 'supabase_realtime publication is unavailable; enable it to receive profile/log updates';
    end;
  end loop;
end;
$$;
