'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Building2, Gamepad2, Radio, FileText, Plus,
  ArrowRight, TrendingUp, Users, Activity,
  Calendar, Clock, ChevronRight
} from 'lucide-react'
import { useCRM } from '@/lib/crm-store'
import { useEffect, useState } from 'react'

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  priority: { label: '优先', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400' },
  contacted: { label: '已联系', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400' },
  negotiating: { label: '洽谈中', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400' },
  cooperating: { label: '合作中', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400' },
  inactive: { label: '不活跃', color: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400' },
}

export default function DashboardPage() {
  const { developers, games, channels, contracts, getStats, followUps } = useCRM()
  const stats = getStats()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 最近添加的开发商（按 updated_at 倒序）
  const recentDevs = [...developers]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5)

  // 最近跟进记录
  const recentFollowUps = [...followUps]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

  if (!mounted) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8 page-fade-in">
      {/* 页面标题 */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight">仪表盘</h2>
        <p className="mt-1 text-muted-foreground">
          欢迎使用游戏商务 CRM 系统，管理您的开发商、游戏和渠道。
        </p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="card-hover border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">开发商总数</CardTitle>
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Building2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalDevs}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.totalDevs === 0 ? '去导入 Excel 添加数据' : `${developers.filter(d => d.status === 'cooperating').length} 家合作中`}
            </p>
          </CardContent>
        </Card>

        <Card className="card-hover border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">游戏总数</CardTitle>
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <Gamepad2 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalGames}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.totalGames === 0 ? '去导入 Excel 添加数据' : `${games.filter(g => g.current_status === 'live').length} 款已上线`}
            </p>
          </CardContent>
        </Card>

        <Card className="card-hover border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">渠道总数</CardTitle>
            <div className="rounded-lg bg-orange-100 p-2 dark:bg-orange-900/30">
              <Radio className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalChannels}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.totalChannels === 0 ? '暂无渠道' : '已录入渠道'}
            </p>
          </CardContent>
        </Card>

        <Card className="card-hover border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">活跃合同</CardTitle>
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalContracts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {contracts.length === 0 ? '暂无合同' : `共 ${contracts.length} 份`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 快速操作 + 最近活动 */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              快速操作
            </CardTitle>
            <CardDescription>常用任务，帮助您快速上手</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/import">
              <Button className="w-full justify-start btn-animate" variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                导入 Excel 数据
              </Button>
            </Link>
            <Link href="/developers">
              <Button className="w-full justify-start btn-animate" variant="outline">
                <Building2 className="mr-2 h-4 w-4" />
                管理开发商 ({developers.length})
              </Button>
            </Link>
            <Link href="/games">
              <Button className="w-full justify-start btn-animate" variant="outline">
                <Gamepad2 className="mr-2 h-4 w-4" />
                管理游戏 ({games.length})
              </Button>
            </Link>
            <Link href="/channels">
              <Button className="w-full justify-start btn-animate" variant="outline">
                <Radio className="mr-2 h-4 w-4" />
                管理渠道 ({channels.length})
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  最近添加
                </CardTitle>
                <CardDescription>最近更新的开发商</CardDescription>
              </div>
              {recentDevs.length > 0 && (
                <Link href="/developers">
                  <Button variant="ghost" size="sm" className="text-xs">
                    查看全部 <ChevronRight className="ml-1 h-3 w-3" />
                  </Button>
                </Link>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {recentDevs.length === 0 ? (
              <div className="empty-state">
                <Building2 className="empty-state-icon" />
                <h3 className="empty-state-title">暂无数据</h3>
                <p className="empty-state-description">
                  请先导入 Excel 或手动添加开发商数据
                </p>
                <Link href="/import" className="mt-4 inline-block">
                  <Button size="sm" variant="outline">前往导入</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentDevs.map(dev => {
                  const st = STATUS_LABELS[dev.status] || STATUS_LABELS.contacted
                  return (
                    <div key={dev.id} className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{dev.company_name}</p>
                        <p className="truncate text-xs text-muted-foreground">{dev.country || '未知国家'} · {dev.contact_name || '-'}</p>
                      </div>
                      <Badge variant="secondary" className={`${st.color} ml-2 shrink-0 border-0`}>
                        {st.label}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 最近跟进记录 */}
      {recentFollowUps.length > 0 && (
        <Card className="card-hover">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                最近跟进记录
              </CardTitle>
              <Link href="/follow-ups">
                <Button variant="ghost" size="sm" className="text-xs">
                  查看全部 <ChevronRight className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentFollowUps.map(fu => {
                const dev = developers.find(d => d.id === fu.developer_id)
                return (
                  <div key={fu.id} className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{dev?.company_name || '未知开发商'}</p>
                      <p className="text-xs text-muted-foreground mt-1">{fu.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(fu.date).toLocaleDateString('zh-CN')}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
