// Supabase 客户端配置（客户端模式）
// Next.js 静态导出时，NEXT_PUBLIC_ 变量会被打包到前端 JS 中

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
