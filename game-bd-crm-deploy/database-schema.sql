-- Game BD CRM System - Database Schema
-- Run this SQL in Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Developers Table
create table if not exists public.developers (
  id uuid default uuid-ossp() primary key,
  company_name text not null,
  country text,
  website text,
  contact_name text,
  email text,
  wechat text,
  linkedin text,
  company_size text,
  status text default 'priority' check (status in ('priority', 'contacted', 'negotiating', 'cooperating', 'inactive')),
  first_contact_date date,
  last_follow_up_date date,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 2. Games Table
create table if not exists public.games (
  id uuid default uuid-ossp() primary key,
  game_name text not null,
  developer_company text not null,
  developer_id uuid references public.developers(id) on delete cascade,
  genre text,
  sub_genre text,
  platform text check (platform in ('App Store', 'Google Play', 'Both')),
  app_store_url text,
  google_play_url text,
  soft_launch_country text,
  current_status text default 'testing' check (current_status in ('beta', 'live', 'testing')),
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 3. Channels Table
create table if not exists public.channels (
  id uuid default uuid-ossp() primary key,
  channel_name text not null,
  region text,
  contact_person text,
  email text,
  cooperation_type text,
  revenue_share text,
  requirements text,
  sdk_needed text,
  website text,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 4. Follow-ups Table
create table if not exists public.follow_ups (
  id uuid default uuid-ossp() primary key,
  developer_id uuid references public.developers(id) on delete cascade,
  date date not null default current_date,
  content text not null,
  next_action text,
  owner text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 5. Contracts Table
create table if not exists public.contracts (
  id uuid default uuid-ossp() primary key,
  developer_name text not null,
  developer_id uuid references public.developers(id) on delete set null,
  contract_type text not null check (contract_type in ('NDA', 'Publishing Agreement', 'Supplement Agreement')),
  file_url text,
  file_name text,
  sign_date date,
  expire_date date,
  status text default 'active' check (status in ('active', 'expired', 'pending')),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create indexes for better performance
create index if not exists idx_developers_company_name on public.developers(company_name);
create index if not exists idx_developers_status on public.developers(status);
create index if not exists idx_games_developer_id on public.games(developer_id);
create index if not exists idx_follow_ups_developer_id on public.follow_ups(developer_id);
create index if not exists idx_contracts_developer_id on public.contracts(developer_id);

-- Enable Row Level Security (RLS)
alter table public.developers enable row level security;
alter table public.games enable row level security;
alter table public.channels enable row level security;
alter table public.follow_ups enable row level security;
alter table public.contracts enable row level security;

-- Create policies (allow all operations for authenticated users)
create policy "Allow all for authenticated users" on public.developers
  for all using (auth.role() = 'authenticated');

create policy "Allow all for authenticated users" on public.games
  for all using (auth.role() = 'authenticated');

create policy "Allow all for authenticated users" on public.channels
  for all using (auth.role() = 'authenticated');

create policy "Allow all for authenticated users" on public.follow_ups
  for all using (auth.role() = 'authenticated');

create policy "Allow all for authenticated users" on public.contracts
  for all using (auth.role() = 'authenticated');

-- Create updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create triggers for updated_at
create or replace trigger handle_developers_updated_at
  before update on public.developers
  for each row execute function public.handle_updated_at();

create or replace trigger handle_games_updated_at
  before update on public.games
  for each row execute function public.handle_updated_at();

create or replace trigger handle_channels_updated_at
  before update on public.channels
  for each row execute function public.handle_updated_at();

create or replace trigger handle_follow_ups_updated_at
  before update on public.follow_ups
  for each row execute function public.handle_updated_at();

create or replace trigger handle_contracts_updated_at
  before update on public.contracts
  for each row execute function public.handle_updated_at();

-- Insert sample data for channels
insert into public.channels (channel_name, region, website) values
  ('BlueStacks', 'Global', 'https://www.bluestacks.com'),
  ('PlayOL', 'Global', 'https://playol.com'),
  ('Huawei', 'China', 'https://developer.huawei.com'),
  ('Samsung Galaxy Store', 'Global', 'https://developer.samsung.com/galaxy-store'),
  ('One Store', 'South Korea', 'https://www.onestore.co.kr'),
  ('Facebook Instant Games', 'Global', 'https://developers.facebook.com/docs/games/instant-games'),
  ('TikTok Playables', 'Global', 'https://ads.tiktok.com')
on conflict do nothing;
