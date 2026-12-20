-- TKA SD Kelas 6: student PIN access (incremental, preserves existing records)
alter table public.tka_students
  add column if not exists pin_hash text;

create or replace function public.tka_student_login(p_student_name text, p_pin text)
returns table(student_id uuid, student_name text, class_name text)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_student_name is null or p_pin is null or p_pin !~ '^[0-9]{6}$' then
    return;
  end if;
  return query
    select s.id, s.student_name, s.class_name
    from public.tka_students s
    where lower(btrim(s.student_name)) = lower(btrim(p_student_name))
      and s.pin_hash = crypt(p_pin, s.pin_hash)
    limit 1;
end;
$$;

create or replace function public.tka_set_student_pin(p_student_id uuid, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null
     or (auth.jwt() -> 'app_metadata' ->> 'role') not in ('teacher','admin') then
    raise exception 'Akses hanya untuk guru/admin';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{6}$' then
    raise exception 'PIN harus terdiri dari 6 angka';
  end if;
  update public.tka_students
     set pin_hash = crypt(p_pin, gen_salt('bf'))
   where id = p_student_id;
  return found;
end;
$$;

revoke all on function public.tka_student_login(text,text) from public;
grant execute on function public.tka_student_login(text,text) to anon, authenticated;
revoke all on function public.tka_set_student_pin(uuid,text) from public;
grant execute on function public.tka_set_student_pin(uuid,text) to authenticated;

-- Existing students remain intact. New accounts must be assigned a PIN by a teacher.
