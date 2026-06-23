-- Game BD CRM System - 更新后的数据库 Schema
-- 在 Supabase SQL Editor 中运行此脚本

-- 启用 UUID 扩展
create extension if not exists "uuid-ossp";

-- ============ 1. 开发商表 ============
create table if not exists public.developers (
  id uuid default uuid-ossp() primary key,
  company_name text not null,
  country text,
  website text,
  contact_name text,
  email text,
  wechat text,
  phone text,
  linkedin text,
  company_size text,
  status text default 'priority' check (status in ('priority', 'contacted', 'negotiating', 'cooperating', 'inactive')),
  product_type text,  -- 产品类型：MMO / SLG / RPG / 休闲 / 中重度 / 混合
  launch_status text check (launch_status in ('live', 'soft_launch', 'testing', 'developing', 'tbd')),
  cooperation_type text check (cooperation_type in ('exclusive', 'joint_publish', 'cp_coop', 'monetization', 'hybrid', 'other')),
  license_status text check (license_status in ('has_license', 'applying', 'no_license_needed', 'no_license')),
  representative_game text,  -- 代表作/主推游戏名称
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- ============ 2. 游戏表 ============
create table if not exists public.games (
  id uuid default uuid-ossp() primary key,
  game_name text not null,
  developer_company text not null,
  developer_id uuid references public.developers(id) on delete set null,
  genre text,
  sub_genre text,
  platform text,  -- 自由填写：TapTap / 华为 / iOS / 小米 等
  app_store_url text,
  google_play_url text,
  soft_launch_country text,
  current_status text default 'testing' check (current_status in ('beta', 'live', 'testing')),
  cover_image text,  -- 封面图（base64 data URL）
  demo_package_name text,  -- Demo包文件名
  demo_package_data text,  -- Demo包数据（base64，仅限小文件）
  demo_package_url text,  -- Demo包网盘链接
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- ============ 3. 渠道表 ============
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

-- ============ 4. 跟进记录表 ============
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

-- ============ 5. 合同表 ============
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

-- ============ 创建索引 ============
create index if not exists idx_developers_company_name on public.developers(company_name);
create index if not exists idx_developers_status on public.developers(status);
create index if not exists idx_games_developer_id on public.games(developer_id);
create index if not exists idx_follow_ups_developer_id on public.follow_ups(developer_id);
create index if not exists idx_contracts_developer_id on public.contracts(developer_id);

-- ============ 启用行级安全 (RLS) ============
alter table public.developers enable row level security;
alter table public.games enable row level security;
alter table public.channels enable row level security;
alter table public.follow_ups enable row level security;
alter table public.contracts enable row level security;

-- ============ 创建访问策略（允许公开访问，无需登录） ============
-- 注意：如果后面需要登录功能，再改成需要认证
create policy if not exists "Allow public read" on public.developers for select using (true);
create policy if not exists "Allow public insert" on public.developers for insert with check (true);
create policy if not exists "Allow public update" on public.developers for update using (true);
create policy if not exists "Allow public delete" on public.developers for delete using (true);

create policy if not exists "Allow public read" on public.games for select using (true);
create policy if not exists "Allow public insert" on public.games for insert with check (true);
create policy if not exists "Allow public update" on public.games for update using (true);
create policy if not exists "Allow public delete" on public.games for delete using (true);

create policy if not exists "Allow public read" on public.channels for select using (true);
create policy if not exists "Allow public insert" on public.channels for insert with check (true);
create policy if not exists "Allow public update" on public.channels for update using (true);
create policy if not exists "Allow public delete" on public.channels for delete using (true);

create policy if not exists "Allow public read" on public.follow_ups for select using (true);
create policy if not exists "Allow public insert" on public.follow_ups for insert with check (true);
create policy if not exists "Allow public update" on public.follow_ups for update using (true);
create policy if not exists "Allow public delete" on public.follow_ups for delete using (true);

create policy if not exists "Allow public read" on public.contracts for select using (true);
create policy if not exists "Allow public insert" on public.contracts for insert with check (true);
create policy if not exists "Allow public update" on public.contracts for update using (true);
create policy if not exists "Allow public delete" on public.contracts for delete using (true);

-- ============ 创建 updated_at 触发器函数 ============
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============ 创建触发器 ============
drop trigger if exists handle_developers_updated_at on public.developers;
create trigger handle_developers_updated_at
  before update on public.developers
  for each row execute function public.handle_updated_at();

drop trigger if exists handle_games_updated_at on public.games;
create trigger handle_games_updated_at
  before update on public.games
  for each row execute function public.handle_updated_at();

drop trigger if exists handle_channels_updated_at on public.channels;
create trigger handle_channels_updated_at
  before update on public.channels
  for each row execute function public.handle_updated_at();

drop trigger if exists handle_follow_ups_updated_at on public.follow_ups;
create trigger handle_follow_ups_updated_at
  before update on public.follow_ups
  for each row execute function public.handle_updated_at();

drop trigger if exists handle_contracts_updated_at on public.contracts;
create trigger handle_contracts_updated_at
  before update on public.contracts
  for each row execute function public.handle_updated_at();

-- ============ 插入示例渠道数据 ============
insert into public.channels (channel_name, region, website) values
  ('BlueStacks', 'Global', 'https://www.bluestacks.com'),
  ('PlayOL', 'Global', 'https://playol.com'),
  ('Huawei', 'China', 'https://developer.huawei.com'),
  ('Samsung Galaxy Store', 'Global', 'https://developer.samsung.com/galaxy-store'),
  ('One Store', 'South Korea', 'https://www.onestore.co.kr'),
  ('Facebook Instant Games', 'Global', 'https://developers.facebook.com/docs/games/instant-games'),
  ('TikTok Playables', 'Global', 'https://ads.tiktok.com')
on conflict do nothing;
