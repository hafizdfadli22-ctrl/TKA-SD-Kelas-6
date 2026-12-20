-- Secure parent-to-student mapping by verified parent account email.
create table if not exists public.tka_students (
  id uuid primary key default gen_random_uuid(),
  student_name text not null check (char_length(btrim(student_name)) between 1 and 120),
  class_name text not null default 'Kelas 6',
  parent_email text not null check (position('@' in parent_email) > 1),
  created_at timestamptz not null default now()
);
create unique index if not exists tka_students_name_unique
  on public.tka_students (lower(btrim(student_name)));
create index if not exists tka_students_parent_email_idx
  on public.tka_students (lower(parent_email));
alter table public.tka_results
  add column if not exists student_id uuid references public.tka_students(id) on delete set null;
create or replace function public.tka_backfill_student_results()
returns trigger language plpgsql security definer set search_path = public
as $
begin
  update public.tka_results
  set student_id = new.id
  where student_id is null
    and lower(btrim(student_name)) = lower(btrim(new.student_name));
  return new;
end;
$;
drop trigger if exists tka_students_backfill_results on public.tka_students;
create trigger tka_students_backfill_results
after insert or update of student_name on public.tka_students
for each row execute function public.tka_backfill_student_results();
create or replace function public.tka_attach_student()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  select id into new.student_id
  from public.tka_students
  where lower(btrim(student_name)) = lower(btrim(new.student_name));
  return new;
end;
$$;
drop trigger if exists tka_results_attach_student on public.tka_results;
create trigger tka_results_attach_student
before insert or update of student_name on public.tka_results
for each row execute function public.tka_attach_student();
alter table public.tka_students enable row level security;
drop policy if exists tka_students_teacher_manage on public.tka_students;
create policy tka_students_teacher_manage on public.tka_students
for all to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('teacher','admin'))
with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('teacher','admin'));
drop policy if exists tka_students_parent_read on public.tka_students;
create policy tka_students_parent_read on public.tka_students
for select to authenticated
using (lower(parent_email) = lower(coalesce(auth.jwt() ->> 'email','')));
grant select, insert, update, delete on public.tka_students to authenticated;
drop policy if exists "teachers and parents can view results" on public.tka_results;
drop policy if exists tka_results_teacher_read on public.tka_results;
create policy tka_results_teacher_read on public.tka_results
for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('teacher','admin'));
drop policy if exists tka_results_parent_read_linked on public.tka_results;
create policy tka_results_parent_read_linked on public.tka_results
for select to authenticated
using (
  exists (
    select 1 from public.tka_students s
    where s.id = tka_results.student_id
      and lower(s.parent_email) = lower(coalesce(auth.jwt() ->> 'email',''))
  )
);
