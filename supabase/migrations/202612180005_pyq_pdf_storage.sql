-- Create the dedicated PYQ PDF bucket. Existing rows keep using the legacy
-- `papers` bucket via storage_bucket='papers'; new uploads use `pyq-pdfs`.

alter table public.pyq_papers
  add column if not exists storage_bucket text not null default 'papers';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pyq-pdfs', 'pyq-pdfs', true, null, array['application/pdf']::text[])
on conflict (id) do update
set name = excluded.name,
    public = true,
    allowed_mime_types = excluded.allowed_mime_types;

grant select on public.pyq_papers to anon, authenticated;
grant insert, update, delete on public.pyq_papers to authenticated;

-- Keep viewing and downloading available to students and public PDF links.
drop policy if exists pyq_pdf_files_public_read on storage.objects;
create policy pyq_pdf_files_public_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'pyq-pdfs');

-- Storage upload with upsert requires both INSERT and UPDATE authorization.
drop policy if exists pyq_pdf_files_admin_insert on storage.objects;
create policy pyq_pdf_files_admin_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'pyq-pdfs' and public.is_admin());

drop policy if exists pyq_pdf_files_admin_update on storage.objects;
create policy pyq_pdf_files_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'pyq-pdfs' and public.is_admin())
with check (bucket_id = 'pyq-pdfs' and public.is_admin());

drop policy if exists pyq_pdf_files_admin_delete on storage.objects;
create policy pyq_pdf_files_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'pyq-pdfs' and public.is_admin());

-- Explicitly restrict paper metadata writes to profile-backed admins. The
-- existing public read policy remains in place for students and catalog views.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'pyq_universities', 'pyq_colleges', 'pyq_branches',
    'pyq_semesters', 'pyq_subjects', 'pyq_papers'
  ] loop
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_insert', table_name);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.is_admin())',
      table_name || '_admin_insert', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_update', table_name);
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      table_name || '_admin_update', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_delete', table_name);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.is_admin())',
      table_name || '_admin_delete', table_name
    );
  end loop;
end;
$$;
