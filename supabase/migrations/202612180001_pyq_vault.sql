-- PYQ Vault schema and access control. Safe to re-run.
-- Configure Firebase as a Supabase third-party auth provider and issue a server-side
-- Firebase custom claim { "admin": true } for trusted PYQ administrators. The same
-- claim is enforced here by RLS; client-side admin checks are only for UI visibility.

create extension if not exists pgcrypto;

create table if not exists public.pyq_universities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists public.pyq_colleges (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.pyq_universities(id) on delete cascade,
  name text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists public.pyq_branches (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.pyq_colleges(id) on delete cascade,
  name text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists public.pyq_semesters (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.pyq_branches(id) on delete cascade,
  name text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists public.pyq_subjects (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.pyq_semesters(id) on delete cascade,
  name text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists public.pyq_papers (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.pyq_universities(id) on delete cascade,
  college_id uuid not null references public.pyq_colleges(id) on delete cascade,
  branch_id uuid not null references public.pyq_branches(id) on delete cascade,
  semester_id uuid not null references public.pyq_semesters(id) on delete cascade,
  subject_id uuid not null references public.pyq_subjects(id) on delete cascade,
  exam_year int not null,
  title text not null,
  file_name text not null,
  storage_path text not null unique,
  file_url text not null,
  file_size bigint,
  uploaded_by text,
  created_at timestamptz default now(),
  unique (subject_id, exam_year)
);

-- Prevent metadata for a paper from combining IDs from different hierarchy paths.
create or replace function public.pyq_validate_paper_hierarchy()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.pyq_colleges c
    join public.pyq_branches b on b.college_id = c.id
    join public.pyq_semesters s on s.branch_id = b.id
    join public.pyq_subjects sub on sub.semester_id = s.id
    where c.id = new.college_id
      and c.university_id = new.university_id
      and b.id = new.branch_id
      and s.id = new.semester_id
      and sub.id = new.subject_id
  ) then
    raise exception 'PYQ paper hierarchy IDs do not form one valid parent chain';
  end if;
  return new;
end;
$$;

drop trigger if exists pyq_papers_validate_hierarchy on public.pyq_papers;
create trigger pyq_papers_validate_hierarchy
before insert or update of university_id, college_id, branch_id, semester_id, subject_id
on public.pyq_papers
for each row execute function public.pyq_validate_paper_hierarchy();

create or replace function public.pyq_is_admin()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
    or coalesce(auth.jwt() ->> 'role' = 'admin', false)
    or coalesce(auth.jwt() ->> 'admin' = 'true', false)
    or coalesce(auth.jwt() ->> 'pyq_admin' = 'true', false)
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'pyq_admin' = 'true', false);
$$;

grant execute on function public.pyq_is_admin() to anon, authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'pyq_universities', 'pyq_colleges', 'pyq_branches',
    'pyq_semesters', 'pyq_subjects', 'pyq_papers'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('grant select on public.%I to anon, authenticated', table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_public_read', table_name);
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (true)',
      table_name || '_public_read', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_insert', table_name);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.pyq_is_admin())',
      table_name || '_admin_insert', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_update', table_name);
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.pyq_is_admin()) with check (public.pyq_is_admin())',
      table_name || '_admin_update', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_delete', table_name);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.pyq_is_admin())',
      table_name || '_admin_delete', table_name
    );
  end loop;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papers', 'papers', true, null, array['application/pdf']::text[])
on conflict (id) do update
set name = excluded.name,
    public = true,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists pyq_papers_public_read on storage.objects;
create policy pyq_papers_public_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'papers');

drop policy if exists pyq_papers_admin_insert on storage.objects;
create policy pyq_papers_admin_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'papers' and public.pyq_is_admin());

drop policy if exists pyq_papers_admin_update on storage.objects;
create policy pyq_papers_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'papers' and public.pyq_is_admin())
with check (bucket_id = 'papers' and public.pyq_is_admin());

drop policy if exists pyq_papers_admin_delete on storage.objects;
create policy pyq_papers_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'papers' and public.pyq_is_admin());

-- Realtime is used by the PYQ screens. Duplicate publication entries are ignored.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'pyq_universities', 'pyq_colleges', 'pyq_branches',
    'pyq_semesters', 'pyq_subjects', 'pyq_papers'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    exception
      when duplicate_object then null;
      when undefined_object then
        raise notice 'supabase_realtime publication is unavailable; enable it to receive PYQ updates';
    end;
  end loop;
end;
$$;
