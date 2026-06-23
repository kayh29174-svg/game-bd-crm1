'use client'

import { useState, useMemo } from 'react'
import {
  Plus, Search, Radio, Edit2, Trash2, Globe, Mail,
  ExternalLink, Building2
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
import type { Channel } from '@/types'

const emptyForm = (): Omit<Channel, 'id' | 'created_at' | 'updated_at'> => ({
  channel_name: '', region: '', contact_person: '', email: '',
  cooperation_type: '', revenue_share: '', requirements: '',
  sdk_needed: '', website: '', notes: '',
})

const COOP_TYPES = ['独家代理', '联合发行', 'CP合作', '广告变现', '混合模式', '其他']
const REGIONS = ['全球', '东南亚', '日韩', '欧美', '中东', '拉美', '港澳台', '中国大陆', '其他']

export default function ChannelsPage() {
  const { channels, addChannel, updateChannel, deleteChannel } = useCRM()
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!search) return channels
    const q = search.toLowerCase()
    return channels.filter(c =>
      c.channel_name.toLowerCase().includes(q) ||
      (c.region || '').toLowerCase().includes(q) ||
      (c.contact_person || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.cooperation_type || '').toLowerCase().includes(q)
    )
  }, [channels, search])

  // 分页
  const {
    currentPage,
    totalPages,
    totalItems,
    paginatedData,
    goToPage,
  } = usePagination(filtered, 20)

  const handleAdd = () => {
    setEditingId(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  const handleEdit = (ch: Channel) => {
    setEditingId(ch.id)
    setForm({
      channel_name: ch.channel_name,
      region: ch.region || '',
      contact_person: ch.contact_person || '',
      email: ch.email || '',
      cooperation_type: ch.cooperation_type || '',
      revenue_share: ch.revenue_share || '',
      requirements: ch.requirements || '',
      sdk_needed: ch.sdk_needed || '',
      website: ch.website || '',
      notes: ch.notes || '',
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.channel_name.trim()) return
    if (editingId) {
      updateChannel(editingId, form)
    } else {
      addChannel(form)
    }
    setDialogOpen(false)
  }

  const handleDelete = () => {
    if (confirmDeleteId) {
      deleteChannel(confirmDeleteId)
      setConfirmDeleteId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">渠道</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            共 {channels.length} 个渠道 · 筛选后 {filtered.length} 条
          </p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          添加渠道
        </Button>
      </div>

      {/* 搜索 */}
      <Card>
        <CardContent className="py-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索渠道名称、联系人、区域..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* 数据表格 */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Radio className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">暂无渠道数据</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              点击上方「添加渠道」按钮手动添加您的分发渠道
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>渠道名称</TableHead>
                  <TableHead className="hidden md:table-cell">区域</TableHead>
                  <TableHead className="hidden md:table-cell">合作方式</TableHead>
                  <TableHead className="hidden lg:table-cell">联系人</TableHead>
                  <TableHead>分成比例</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.map(ch => (
                  <TableRow key={ch.id}>
                    <TableCell>
                      <div className="font-medium">{ch.channel_name}</div>
                      {ch.sdk_needed && (
                        <Badge variant="outline" className="mt-0.5 text-[10px]">SDK</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {ch.region || '-'}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {ch.cooperation_type ? (
                        <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
                          {ch.cooperation_type}
                        </Badge>
                      ) : '-'}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {ch.contact_person ? (
                        <span>{ch.contact_person}{ch.email ? ` (${ch.email})` : ''}</span>
                      ) : ch.email || '-'}
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">{ch.revenue_share || '-'}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {ch.website && (
                          <a href={ch.website} target="_blank" rel="noreferrer" title="访问网站">
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </a>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(ch)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setConfirmDeleteId(ch.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* 分页 */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        itemsPerPage={20}
        onPageChange={goToPage}
      />

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑渠道' : '添加渠道'}</DialogTitle>
            <DialogDescription>
              {editingId ? '修改渠道信息' : '填写新渠道的基本信息'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="channel_name">渠道名称 *</Label>
                <Input id="channel_name" value={form.channel_name}
                  onChange={e => setForm(f => ({ ...f, channel_name: e.target.value }))} placeholder="例：Google Play" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="region">覆盖区域</Label>
                <Select value={form.region} onValueChange={(v: string | null) => setForm(f => ({ ...f, region: v || '' }))}>
                  <SelectTrigger><SelectValue placeholder="选择区域" /></SelectTrigger>
                  <SelectContent>
                    {REGIONS.map(r => (<SelectItem key={r} value={r}>{r}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_person">联系人</Label>
                <Input id="contact_person" value={form.contact_person}
                  onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} placeholder="姓名" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input id="email" type="email" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@example.com" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cooperation_type">合作方式</Label>
                <Select value={form.cooperation_type} onValueChange={(v: string | null) => setForm(f => ({ ...f, cooperation_type: v || '' }))}>
                  <SelectTrigger><SelectValue placeholder="选择合作方式" /></SelectTrigger>
                  <SelectContent>
                    {COOP_TYPES.map(t => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="revenue_share">分成比例</Label>
                <Input id="revenue_share" value={form.revenue_share}
                  onChange={e => setForm(f => ({ ...f, revenue_share: e.target.value }))} placeholder="例：7:3 或 70%" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sdk_needed">是否需要 SDK</Label>
                <Select value={form.sdk_needed} onValueChange={(v: string | null) => setForm(f => ({ ...f, sdk_needed: v || '' }))}>
                  <SelectTrigger><SelectValue placeholder="请选择" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="是">是</SelectItem>
                    <SelectItem value="否">否</SelectItem>
                    <SelectItem value="可选">可选</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="website">官网</Label>
                <Input id="website" value={form.website}
                  onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="requirements">接入要求</Label>
              <Input id="requirements" value={form.requirements}
                onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))} placeholder="例：需要版号 / 需要ICP备案等" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">备注</Label>
              <Input id="notes" value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="备注信息..." />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave} disabled={!form.channel_name.trim()}>
              {editingId ? '保存修改' : '确认添加'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除渠道「{channels.find(c => c.id === confirmDeleteId)?.channel_name}」吗？此操作不可撤销。
            </DialogDescription>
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
