'use client'

import { useState, useMemo } from 'react'
import {
  Plus, Search, MessageSquare, Edit2, Trash2,
  Calendar, User, Building2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { useCRM } from '@/lib/crm-store'
import { Pagination, usePagination } from '@/components/ui/pagination'
import type { FollowUp } from '@/types'

const emptyForm = (): Omit<FollowUp, 'id' | 'created_at' | 'updated_at'> => ({
  developer_id: '', date: '', content: '', next_action: '', owner: '',
})

export default function FollowUpsPage() {
  const { followUps, developers, addFollowUp, deleteFollowUp } = useCRM()
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // 按 developer_id 关联开发商名称
  const getDevName = (id: string) => {
    const dev = developers.find(d => d.id === id)
    return dev?.company_name || id || '未知开发商'
  }

  // 按日期倒序排列
  const sorted = useMemo(() => {
    return [...followUps].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [followUps])

  const filtered = useMemo(() => {
    if (!search) return sorted
    const q = search.toLowerCase()
    return sorted.filter(f =>
      f.content.toLowerCase().includes(q) ||
      getDevName(f.developer_id).toLowerCase().includes(q) ||
      (f.owner || '').toLowerCase().includes(q) ||
      (f.next_action || '').toLowerCase().includes(q)
    )
  }, [sorted, search])

  // 分页
  const {
    currentPage,
    totalPages,
    totalItems,
    paginatedData,
    goToPage,
  } = usePagination(filtered, 20)

  const handleAdd = () => {
    setForm({
      ...emptyForm(),
      date: new Date().toISOString().split('T')[0],
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.content.trim()) return
    addFollowUp(form)
    setDialogOpen(false)
  }

  const handleDelete = () => {
    if (confirmDeleteId) {
      deleteFollowUp(confirmDeleteId)
      setConfirmDeleteId(null)
    }
  }

  // 按日期分组显示
  const grouped = useMemo(() => {
    const groups: Record<string, typeof filtered> = {}
    filtered.forEach(f => {
      const key = f.date || '未指定日期'
      if (!groups[key]) groups[key] = []
      groups[key].push(f)
    })
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filtered])

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">跟进记录</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            共 {followUps.length} 条记录 · 筛选后 {filtered.length} 条
          </p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          添加跟进
        </Button>
      </div>

      {/* 搜索 */}
      <Card>
        <CardContent className="py-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索跟进内容、开发商、负责人..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* 数据展示 */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">暂无跟进记录</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              点击上方「添加跟进」按钮记录与开发商的沟通情况
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 时间线视图 + 表格 */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]">日期</TableHead>
                    <TableHead>关联开发商</TableHead>
                    <TableHead>跟进内容</TableHead>
                    <TableHead className="hidden md:table-cell">下一步计划</TableHead>
                    <TableHead className="hidden sm:table-cell">负责人</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.map(fu => (
                    <TableRow key={fu.id}>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-sm">{fu.date || '-'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-normal">
                          <Building2 className="mr-1 h-3 w-3" />
                          {getDevName(fu.developer_id)}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <span className="line-clamp-2">{fu.content}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell max-w-[180px]">
                        <span className="line-clamp-1 text-muted-foreground">{fu.next_action || '-'}</span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{fu.owner || '-'}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setConfirmDeleteId(fu.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* 分页 */}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={20}
            onPageChange={goToPage}
          />

          {/* 统计卡片 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/40">
                  <MessageSquare className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{followUps.length}</p>
                  <p className="text-xs text-muted-foreground">总跟进数</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/40">
                  <Building2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{new Set(followUps.map(f => f.developer_id)).size}</p>
                  <p className="text-xs text-muted-foreground">涉及开发商</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="rounded-lg bg-orange-100 p-2 dark:bg-orange-900/40">
                  <Calendar className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{followUps.filter(f => f.next_action).length}</p>
                  <p className="text-xs text-muted-foreground">有待办计划</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* 新增对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>添加跟进记录</DialogTitle>
            <DialogDescription>记录一次与开发商的沟通或会议内容</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fu_date">日期 *</Label>
                <Input id="fu_date" type="date" value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fu_owner">负责人</Label>
                <Input id="fu_owner" value={form.owner}
                  onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} placeholder="你的名字" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fu_dev">关联开发商 *</Label>
              <Select value={form.developer_id} onValueChange={(v: string | null) => setForm(f => ({ ...f, developer_id: v || '' }))}>
                <SelectTrigger><SelectValue placeholder="选择开发商" /></SelectTrigger>
                <SelectContent>
                  {developers.length === 0 ? (
                    <SelectItem value="" disabled>暂无开发商，请先添加</SelectItem>
                  ) : (
                    developers.map(dev => (
                      <SelectItem key={dev.id} value={dev.id}>{dev.company_name}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {developers.length === 0 && (
                <p className="text-xs text-destructive">请先在「开发商」页面添加至少一个开发商</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="fu_content">跟进内容 *</Label>
              <Input id="fu_content" value={form.content}
                onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                placeholder="例：讨论了新游戏的发行方案，对方表示有兴趣..." />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fu_next">下一步计划</Label>
              <Input id="fu_next" value={form.next_action}
                onChange={e => setForm(f => ({ ...f, next_action: e.target.value }))}
                placeholder="例：下周发送合同模板 / 安排技术对接会..." />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave} disabled={!form.content.trim() || !form.developer_id}>
              确认添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>确定要删除这条跟进记录吗？此操作不可撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>确认删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
