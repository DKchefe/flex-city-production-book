create type public.app_role as enum ('admin', 'gerente');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_manager(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.is_manager(uuid) from public, anon;
grant execute on function public.is_manager(uuid) to authenticated, service_role;

create policy "Own profile or admin reads profiles" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "Own roles or admin reads roles" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "Admins grant gerente" on public.user_roles
  for insert to authenticated
  with check (role = 'gerente' and (select public.has_role((select auth.uid()), 'admin')));

create policy "Admins revoke gerente" on public.user_roles
  for delete to authenticated
  using (role = 'gerente' and (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  perform pg_advisory_xact_lock(hashtext('livro_first_admin'));
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  rank text not null default 'Novato' check (rank in ('Bigode', 'Raul', 'Gerente', 'Laranja', 'Novato')),
  joined_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.weekly_records (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  week_start date not null,
  bucks bigint not null default 0 check (bucks >= 0),
  gp integer not null default 0 check (gp >= 0),
  deliveries integer not null default 0 check (deliveries >= 0),
  services integer not null default 0 check (services >= 0),
  status text not null default 'Pendente' check (status in ('Pendente', 'Meta cumprida', 'Inativo')),
  updated_at timestamptz not null default now(),
  unique (member_id, week_start)
);

create index weekly_records_week_start_idx on public.weekly_records (week_start);

grant select, insert, update, delete on public.members, public.weekly_records to authenticated;
grant all on public.members, public.weekly_records to service_role;

alter table public.members enable row level security;
alter table public.weekly_records enable row level security;

create policy "Managers manage members" on public.members
  for all to authenticated
  using ((select public.is_manager((select auth.uid()))))
  with check ((select public.is_manager((select auth.uid()))));

create policy "Managers manage weekly records" on public.weekly_records
  for all to authenticated
  using ((select public.is_manager((select auth.uid()))))
  with check ((select public.is_manager((select auth.uid()))));