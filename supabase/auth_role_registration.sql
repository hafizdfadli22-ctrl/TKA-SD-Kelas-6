-- Assign trusted application roles during public sign-up.
-- Guru and Admin intentionally share the same teacher role.
create or replace function public.handle_tka_new_user_role()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  requested_role text;
begin
  requested_role := new.raw_user_meta_data ->> 'requested_role';
  if requested_role not in ('teacher', 'parent') then
    requested_role := 'parent';
  end if;
  new.raw_app_meta_data :=
    coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('role', requested_role);
  return new;
end;
$$;

drop trigger if exists on_tka_auth_user_created on auth.users;
create trigger on_tka_auth_user_created
before insert on auth.users
for each row execute function public.handle_tka_new_user_role();

revoke all on function public.handle_tka_new_user_role() from public, anon, authenticated;
