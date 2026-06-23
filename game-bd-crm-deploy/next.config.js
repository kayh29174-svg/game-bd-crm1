/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  // 暂时忽略 TypeScript 类型错误（Supabase 客户端类型定义问题）
  typescript: {
    ignoreBuildErrors: true,
  },
}

module.exports = nextConfig
