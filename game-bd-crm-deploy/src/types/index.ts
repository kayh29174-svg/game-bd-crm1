// TypeScript types for Game BD CRM System

export type DeveloperStatus = 'priority' | 'contacted' | 'negotiating' | 'cooperating' | 'inactive'

export type GameStatus = 'beta' | 'live' | 'testing'

export type Platform = string  // 自由填写：TapTap / 华为 / iOS / 小米 等

export type ContractType = 'NDA' | 'Publishing Agreement' | 'Supplement Agreement'

export type ContractStatus = 'active' | 'expired' | 'pending'

export interface Developer {
  id: string
  company_name: string
  // 基础信息（保留兼容）
  country?: string
  website?: string
  contact_name?: string
  email?: string
  wechat?: string
  phone?: string
  linkedin?: string
  company_size?: string
  status: DeveloperStatus
  notes?: string

  // 游戏商务专属字段
  product_type?: string          // 产品类型：MMO / SLG / RPG / 休闲 / 中重度 / 混合
  launch_status?: LaunchStatus   // 上线情况：已上线 / 软发行中 / 测试中 / 研发中 / 待定
  cooperation_type?: CooperationType  // 合作方式
  license_status?: LicenseStatus      // 版号情况
  representative_game?: string    // 代表作/主推游戏名称
  created_at: string
  updated_at: string
}

// 上线情况
export type LaunchStatus = 'live' | 'soft_launch' | 'testing' | 'developing' | 'tbd'

// 合作方式
export type CooperationType = 'exclusive' | 'joint_publish' | 'cp_coop' | 'monetization' | 'hybrid' | 'other'

// 版号情况
export type LicenseStatus = 'has_license' | 'applying' | 'no_license_needed' | 'no_license'

export interface Game {
  id: string
  game_name: string
  developer_company: string
  developer_id?: string
  genre?: string
  sub_genre?: string
  platform?: Platform
  app_store_url?: string
  google_play_url?: string
  soft_launch_country?: string
  current_status: GameStatus
  cover_image?: string        // 封面图（base64 data URL）
  demo_package_name?: string   // Demo包文件名
  demo_package_data?: string   // Demo包数据（base64，仅限小文件）
  demo_package_url?: string    // Demo包网盘链接（百度网盘等）
  notes?: string
  created_at: string
  updated_at: string
}

export interface Channel {
  id: string
  channel_name: string
  region?: string
  contact_person?: string
  email?: string
  cooperation_type?: string
  revenue_share?: string
  requirements?: string
  sdk_needed?: string
  website?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface FollowUp {
  id: string
  developer_id: string
  date: string
  content: string
  next_action?: string
  owner?: string
  created_at: string
  updated_at: string
}

export interface Contract {
  id: string
  developer_name: string
  developer_id?: string
  contract_type: ContractType
  file_url?: string
  file_name?: string
  sign_date?: string
  expire_date?: string
  status: ContractStatus
  created_at: string
  updated_at: string
}
