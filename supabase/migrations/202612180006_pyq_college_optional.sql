-- Allow PYQ papers to be attached to a university/branch/semester/subject
-- without requiring a particular college selection. Existing college-specific
-- paper rows remain valid. Apply after 001-005.

alter table public.pyq_papers
  alter column college_id drop not null;

create or replace function public.pyq_validate_paper_hierarchy()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.pyq_branches branch
    join public.pyq_colleges college on college.id = branch.college_id
    join public.pyq_semesters semester
      on semester.branch_id = branch.id
      and semester.id = new.semester_id
    join public.pyq_subjects subject
      on subject.semester_id = semester.id
      and subject.id = new.subject_id
    where branch.id = new.branch_id
      and college.university_id = new.university_id
      and (new.college_id is null or new.college_id = college.id)
  ) then
    raise exception 'PYQ paper university, branch, semester, and subject IDs do not form one valid parent chain';
  end if;
  return new;
end;
$$;
