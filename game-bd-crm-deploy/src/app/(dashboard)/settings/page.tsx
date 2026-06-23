'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold tracking-tight">设置</h2>

      <Card>
        <CardHeader>
          <CardTitle>个人设置</CardTitle>
          <CardDescription>管理您的账户设置</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            设置页面 - 将与用户认证系统集成后提供完整功能。
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
