create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text,
  email text not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles
add column if not exists avatar_url text;

drop index if exists public.profiles_username_unique_idx;
create unique index if not exists profiles_username_unique_idx
on public.profiles (username)
where username is not null;

create table if not exists public.user_libraries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  favorite_track_ids text[] not null default '{}',
  playlists jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, username, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (user_id) do update
  set username = excluded.username,
      email = excluded.email;

  insert into public.user_libraries (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create or replace function public.get_signin_email_by_username(input_username text)
returns table(email text)
language sql
security definer
set search_path = public
as $$
  select p.email
  from public.profiles p
  where p.username = input_username
  limit 1;
$$;

grant execute on function public.get_signin_email_by_username(text) to anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.user_libraries enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "libraries_select_own" on public.user_libraries;
create policy "libraries_select_own"
on public.user_libraries
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "libraries_insert_own" on public.user_libraries;
create policy "libraries_insert_own"
on public.user_libraries
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "libraries_update_own" on public.user_libraries;
create policy "libraries_update_own"
on public.user_libraries
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
