-- Claude Touch This: connection check table (SPEC 05)
create table public.app_status (
  id smallint primary key default 1 check (id = 1),
  label text not null,
  created_at timestamptz not null default now()
);

alter table public.app_status enable row level security;

revoke all on table public.app_status from anon, authenticated;
grant select on table public.app_status to anon, authenticated;

create policy "app_status is readable by everyone"
  on public.app_status for select
  to anon, authenticated
  using (true);

insert into public.app_status (label) values ('arcade-vault');
