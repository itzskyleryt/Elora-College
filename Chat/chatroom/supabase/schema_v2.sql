-- Run AFTER schema.sql. Safe to run more than once.
-- Adds user-created groups + membership, and makes group chats members-only.

create table if not exists public.groups (
  id text primary key,
  name text not null check (char_length(name) between 2 and 40),
  description text default '',
  icon text default 'fa-users',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

create table if not exists public.group_members (
  group_id text not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text default 'member',
  joined_at timestamptz default now(),
  primary key (group_id, user_id)
);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

drop policy if exists "groups readable" on public.groups;
create policy "groups readable" on public.groups for select to authenticated using (true);
drop policy if exists "create own group" on public.groups;
create policy "create own group" on public.groups for insert to authenticated with check (auth.uid() = created_by);
drop policy if exists "owner updates group" on public.groups;
create policy "owner updates group" on public.groups for update to authenticated using (auth.uid() = created_by);
drop policy if exists "owner deletes group" on public.groups;
create policy "owner deletes group" on public.groups for delete to authenticated using (auth.uid() = created_by);

drop policy if exists "members readable" on public.group_members;
create policy "members readable" on public.group_members for select to authenticated using (true);
drop policy if exists "join as yourself" on public.group_members;
create policy "join as yourself" on public.group_members for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "leave group" on public.group_members;
create policy "leave group" on public.group_members for delete to authenticated using (auth.uid() = user_id);

-- Group chats use conv_id = 'g_' || group id. Only members can read or write them.
drop policy if exists "messages readable by signed-in users" on public.messages;
drop policy if exists "messages readable" on public.messages;
create policy "messages readable" on public.messages for select to authenticated using (
  left(conv_id, 2) <> 'g_'
  or exists (select 1 from public.group_members gm where gm.group_id = substr(conv_id, 3) and gm.user_id = auth.uid())
);

drop policy if exists "users send own messages" on public.messages;
drop policy if exists "members send messages" on public.messages;
create policy "members send messages" on public.messages for insert to authenticated with check (
  auth.uid() = user_id and (
    left(conv_id, 2) <> 'g_'
    or exists (select 1 from public.group_members gm where gm.group_id = substr(conv_id, 3) and gm.user_id = auth.uid())
  )
);
