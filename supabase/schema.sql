-- TKA SD Kelas 6: skema awal Supabase
-- Jalankan sekali melalui Supabase Dashboard > SQL Editor.
-- Semua tabel yang diakses klien memakai RLS. Jangan pernah memasukkan service_role/secret key ke aplikasi.

create extension if not exists pgcrypto;

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('admin','teacher','student')),
  class_id uuid references public.classes(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null check (subject in ('Bahasa Indonesia','Matematika')),
  description text not null default '',
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  duration_minutes integer not null default 75 check (duration_minutes between 1 and 240),
  is_published boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_text text not null,
  options jsonb not null,
  correct_option integer not null check (correct_option between 0 and 5),
  explanation text not null default '',
  position integer not null default 1,
  created_at timestamptz not null default now(),
  unique(exam_id, position),
  check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) >= 2)
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(5,2),
  correct_count integer,
  total_questions integer,
  unique(exam_id, student_id)
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option integer,
  updated_at timestamptz not null default now(),
  unique(attempt_id, question_id)
);

create index if not exists idx_classes_teacher on public.classes(teacher_id);
create index if not exists idx_profiles_class on public.profiles(class_id);
create index if not exists idx_exams_class_published on public.exams(class_id, is_published);
create index if not exists idx_questions_exam_position on public.questions(exam_id, position);
create index if not exists idx_attempts_student on public.attempts(student_id);
create index if not exists idx_answers_attempt on public.answers(attempt_id);

-- Profil otomatis dibuat saat akun Auth dibuat. Role awal selalu murid;
-- ubah menjadi teacher/admin hanya oleh pengelola melalui SQL Editor.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.my_role()
returns text language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_teacher_of_class(target_class uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.classes c
    where c.id = target_class and c.teacher_id = auth.uid()
  )
$$;

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;
alter table public.answers enable row level security;

-- Profiles: murid hanya melihat profil sendiri; guru melihat murid di kelas miliknya.
drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select to authenticated
using (id = auth.uid() or public.my_role() = 'admin'
  or (role = 'student' and class_id in (select id from public.classes where teacher_id = auth.uid())));

-- Tidak ada hak insert/update role dari browser. Pengelola mengatur profil melalui Dashboard.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- Classes
drop policy if exists "teacher manages own classes" on public.classes;
create policy "teacher manages own classes" on public.classes for all to authenticated
using (teacher_id = auth.uid() or public.my_role() = 'admin')
with check (teacher_id = auth.uid() or public.my_role() = 'admin');
drop policy if exists "student reads own class" on public.classes;
create policy "student reads own class" on public.classes for select to authenticated
using (id in (select class_id from public.profiles where id = auth.uid()));

-- Exams
drop policy if exists "teacher manages own exams" on public.exams;
create policy "teacher manages own exams" on public.exams for all to authenticated
using (teacher_id = auth.uid() or public.my_role() = 'admin')
with check (teacher_id = auth.uid() or public.my_role() = 'admin');
drop policy if exists "student reads published class exams" on public.exams;
create policy "student reads published class exams" on public.exams for select to authenticated
using (is_published = true and class_id in (select class_id from public.profiles where id = auth.uid()));

-- Questions: guru pemilik ujian dapat mengelola; murid hanya membaca soal ujian terbit.
drop policy if exists "teacher manages exam questions" on public.questions;
create policy "teacher manages exam questions" on public.questions for all to authenticated
using (exists (select 1 from public.exams e where e.id = exam_id and (e.teacher_id = auth.uid() or public.my_role() = 'admin')))
with check (exists (select 1 from public.exams e where e.id = exam_id and (e.teacher_id = auth.uid() or public.my_role() = 'admin')));
drop policy if exists "student reads published questions" on public.questions;
create policy "student reads published questions" on public.questions for select to authenticated
using (exists (select 1 from public.exams e join public.profiles p on p.class_id = e.class_id
  where e.id = exam_id and e.is_published = true and p.id = auth.uid()));

-- Attempts
drop policy if exists "student manages own attempts" on public.attempts;
create policy "student manages own attempts" on public.attempts for all to authenticated
using (student_id = auth.uid())
with check (student_id = auth.uid() and exists (
  select 1 from public.exams e join public.profiles p on p.class_id = e.class_id
  where e.id = exam_id and p.id = auth.uid() and e.is_published = true
));
drop policy if exists "teacher reads class attempts" on public.attempts;
create policy "teacher reads class attempts" on public.attempts for select to authenticated
using (exists (select 1 from public.exams e where e.id = exam_id and (e.teacher_id = auth.uid() or public.my_role() = 'admin')));

-- Answers: murid hanya mengakses jawaban milik attempt sendiri; guru pemilik ujian dapat melihat.
drop policy if exists "student manages own answers" on public.answers;
create policy "student manages own answers" on public.answers for all to authenticated
using (exists (select 1 from public.attempts a join public.questions q on q.exam_id = a.exam_id
  where a.id = attempt_id and a.student_id = auth.uid() and q.id = question_id))
with check (exists (select 1 from public.attempts a join public.questions q on q.exam_id = a.exam_id
  where a.id = attempt_id and a.student_id = auth.uid() and q.id = question_id));
drop policy if exists "teacher reads class answers" on public.answers;
create policy "teacher reads class answers" on public.answers for select to authenticated
using (exists (select 1 from public.attempts a join public.exams e on e.id = a.exam_id
  where a.id = attempt_id and (e.teacher_id = auth.uid() or public.my_role() = 'admin')));

grant select, insert, update, delete on public.classes, public.exams, public.questions, public.attempts, public.answers to authenticated;


-- Murid tidak boleh mengubah nilai/skor dari browser. Penghitungan nilai
-- harus dilakukan oleh fungsi backend tepercaya pada tahap integrasi berikutnya.
create or replace function public.prevent_client_score_edit()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.student_id then
    new.score := old.score;
    new.correct_count := old.correct_count;
    new.total_questions := old.total_questions;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_attempt_score on public.attempts;
create trigger protect_attempt_score
before update on public.attempts
for each row execute procedure public.prevent_client_score_edit();
