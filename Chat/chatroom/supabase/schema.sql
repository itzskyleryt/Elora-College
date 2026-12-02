-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text,
  reg_no text,
  selected_class text default 'SSS1',
  presence text default 'online',
  custom_status text default 'Ready to study',
  bio text,
  banner_theme text default 'space',
  updated_at timestamptz default now()
);

create table if not exists public.messages (
  id text primary key,                 -- client-generated, lets realtime dedupe our own sends
  conv_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  sender text not null,
  role text default 'Student',
  text text not null check (char_length(text) <= 2000),
  created_at timestamptz default now()
);
create index if not exists messages_conv_created_idx on public.messages (conv_id, created_at);

alter table public.profiles enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles readable by signed-in users" on public.profiles;
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
drop policy if exists "users insert own profile" on public.profiles;
create policy "users insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id);

drop policy if exists "messages readable by signed-in users" on public.messages;
create policy "messages readable by signed-in users" on public.messages
  for select to authenticated using (true);
drop policy if exists "users send own messages" on public.messages;
create policy "users send own messages" on public.messages
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "users delete own messages" on public.messages;
create policy "users delete own messages" on public.messages
  for delete to authenticated using (auth.uid() = user_id);

-- Auto-create a profile when someone registers
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, username, reg_no)
  values (new.id,
          new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'username',
          new.raw_user_meta_data->>'reg_no');
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable realtime for chat messages
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;
