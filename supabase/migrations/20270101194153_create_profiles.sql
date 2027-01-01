-- Claude Touch This: player profiles and roles (SPEC 06)
create type public.user_role as enum ('player', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  player_name text not null unique check (player_name ~ '^[A-Z0-9_]{3,10}$'),
  role public.user_role not null default 'player',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create schema if not exists private;

-- The role is never read from the metadata: the user controls it
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, player_name)
  values (new.id, new.raw_user_meta_data ->> 'player_name');
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Only answers yes or no
create function public.is_player_name_available(candidate text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (select 1 from public.profiles where player_name = candidate);
$$;
revoke execute on function public.is_player_name_available(text) from public;
grant execute on function public.is_player_name_available(text) to anon, authenticated;
