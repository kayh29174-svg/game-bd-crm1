'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Building2,
  Gamepad2,
  Radio,
  MessageSquare,
  FileText,
  Upload,
  Sun,
  Moon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/lib/theme-provider'
import { Button } from '@/components/ui/button'

const navigation = [
  { name: '仪表盘', href: '/', icon: LayoutDashboard },
  { name: '开发商', href: '/developers', icon: Building2 },
  { name: '游戏', href: '/games', icon: Gamepad2 },
  { name: '渠道', href: '/channels', icon: Radio },
  { name: '跟进记录', href: '/follow-ups', icon: MessageSquare },
  { name: '合同管理', href: '/contracts', icon: FileText },
  { name: '导入 Excel', href: '/import', icon: Upload },
]

export function Sidebar() {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex h-full w-64 flex-col border-r bg-background">
      <div className="flex h-16 items-center border-b px-6">
        <h1 className="text-lg font-semibold">游戏商务 CRM</h1>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary border-l-2 border-primary'
                  : 'text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
              )}
            >
              <item.icon className={cn('mr-3 h-5 w-5', isActive && 'text-primary')} />
              {item.name}
            </Link>
          )
        })}
      </nav>
      <div className="border-t p-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className="w-full justify-start"
        >
          {theme === 'light' ? (
            <>
              <Moon className="mr-2 h-4 w-4" />
              深色模式
            </>
          ) : (
            <>
              <Sun className="mr-2 h-4 w-4" />
              浅色模式
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

