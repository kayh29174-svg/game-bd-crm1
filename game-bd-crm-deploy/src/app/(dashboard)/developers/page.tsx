'use client'

import { useState, useMemo } from 'react'
import {
  Plus, Search, Filter, Building2, Edit2, Trash2,
  Globe, Mail, MessageCircle, ExternalLink,
  Gamepad2, Smartphone, FileCheck, Handshake, Eye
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
import { Pagination, usePagination } from '@/components/ui/pagination'
import { useCRM } from '@/lib/crm-store'
import type { Developer, DeveloperStatus, LaunchStatus, CooperationType, LicenseStatus } from '@/types'

// 状态选项
const STATUS_OPTIONS: { value: DeveloperStatus; label: string; color: string }[] = [
  { value: 'priority', label: '优先', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400' },
  { value: 'contacted', label: '已联系', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400' },
  { value: 'negotiating', label: '洽谈中', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400' },
  { value: 'cooperating', label: '合作中', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400' },
  { value: 'inactive', label: '不活跃', color: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400' },
]

// 上线情况选项
const LAUNCH_STATUS_MAP: Record<LaunchStatus, { label: string; color: string; icon?: React.ReactNode }> = {
  live:           { label: '已上线',   color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400', icon: <Smartphone className="h-3 w-3 mr-1" /> },
  soft_launch:    { label: '软发行中',  color: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400' },
  testing:        { label: '测试中',    color: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-400' },
  developing:      { label: '研发中',    color: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400' },
  tbd:            { label: '待定',      color: 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-900/40 dark:text-gray-400' },
}

// 合作方式选项
const COOP_TYPE_MAP: Record<CooperationType, { label: string; color: string }> = {
  exclusive:     { label: '独家代理',   color: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400' },
  joint_publish:  { label: '联合发行',   color: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400' },
  cp_coop:       { label: 'CP合作',    color: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-400' },
  monetization:  { label: '广告变现',   color: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-400' },
  hybrid:        { label: '混合模式',   color: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-400' },
  other:         { label: '其他',       color: 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-900/40 dark:text-gray-400' },
}

// 版号情况选项
const LICENSE_STATUS_MAP: Record<LicenseStatus, { label: string; color: string }> = {
  has_license:      { label: '有版号',       color: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-400' },
  applying:         { label: '申请中',       color: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-400' },
  no_license_needed:{ label: '海外无需版号',  color: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400' },
  no_license:       { label: '无版号',       color: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-400' },
}

const PRODUCT_TYPES = ['MMO', 'SLG', 'RPG', '休闲', '中重度', '混合放置', '卡牌', '消除', '模拟经营', '射击', '其他']

// 游戏状态（用于关联游戏展示）
const GAME_STATUS_MAP: Record<string, { label: string; color: string }> = {
  beta: { label: '测试中', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  live: { label: '已上线', color: 'bg-green-100 text-green-700 border-green-200' },
  testing: { label: '开发中', color: 'bg-blue-100 text-blue-700 border-blue-200' },
}

const emptyForm = (): Omit<Developer, 'id' | 'created_at' | 'updated_at'> => ({
  company_name: '', country: '', website: '', contact_name: '',
  email: '', wechat: '', phone: '', linkedin: '', company_size: '',
  status: 'contacted',
  product_type: '', launch_status: 'tbd',
  cooperation_type: 'other', license_status: 'no_license',
  representative_game: '', notes: '',
})

export default function DevelopersPage() {
  const { developers, games, addDeveloper, updateDeveloper, deleteDeveloper } = useCRM()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)  // 查看详情的开发商 ID

  // 获取厂商关联的游戏列表
  const getDevGames = (companyName: string) => {
    return games.filter(g => g.developer_company === companyName)
  }

  // 当前正在查看的开发商
  const viewingDev = useMemo(() => {
    if (!viewingId) return null
    return developers.find(d => d.id === viewingId) || null
  }, [viewingId, developers])

  // 查看详情时关联的游戏
  const viewingDevGames = useMemo(() => {
    if (!viewingDev) return []
    return getDevGames(viewingDev.company_name)
  }, [viewingDev])

  // 搜索 + 筛选
  const filtered = useMemo(() => {
    return developers.filter(d => {
      const q = search.toLowerCase()
      const matchSearch = !search || (
        d.company_name.toLowerCase().includes(q) ||
        (d.representative_game || '').toLowerCase().includes(q) ||
        (d.contact_name || '').toLowerCase().includes(q) ||
        (d.email || '').toLowerCase().includes(q) ||
        (d.wechat || '').toLowerCase().includes(q) ||
        (d.product_type || '').toLowerCase().includes(q)
      )
      const matchStatus = statusFilter === 'all' || d.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [developers, search, statusFilter])

  // 分页
  const {
    currentPage,
    totalPages,
    totalItems,
    paginatedData,
    goToPage,
  } = usePagination(filtered, 20)

  // 打开新增对话框
  const handleAdd = () => {
    setEditingId(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  // 打开编辑对话框（兼容旧数据）
  const handleEdit = (dev: Developer) => {
    setEditingId(dev.id)
    setForm({
      company_name: dev.company_name, country: dev.country || '', website: dev.website || '',
      contact_name: dev.contact_name || '', email: dev.email || '', wechat: dev.wechat || '',
      phone: (dev as any).phone || '', linkedin: dev.linkedin || '', company_size: dev.company_size || '',
      status: dev.status,
      product_type: dev.product_type || '',
      launch_status: dev.launch_status || 'tbd',
      cooperation_type: dev.cooperation_type || 'other',
      license_status: dev.license_status || 'no_license',
      representative_game: dev.representative_game || '',
      notes: dev.notes || '',
    })
    setDialogOpen(true)
  }

  // 保存
  const handleSave = () => {
    if (!form.company_name.trim()) return
    if (editingId) {
      updateDeveloper(editingId, form)
    } else {
      addDeveloper(form)
    }
    setDialogOpen(false)
  }

  // 删除
  const handleDelete = () => {
    if (confirmDeleteId) {
      deleteDeveloper(confirmDeleteId)
      setConfirmDeleteId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">开发商</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            共 {developers.length} 家公司 · 筛选后 {filtered.length} 条
          </p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          添加开发商
        </Button>
      </div>

      {/* 搜索和筛选 */}
      <Card>
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索厂商名、代表作、联系方式..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v || '')}>
            <SelectTrigger className="w-[150px]">
              <Filter className="mr-2 h-3.5 w-3.5" />
              <SelectValue placeholder="状态筛选" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              {STATUS_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* 数据表格 — 游戏商务视角列 */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">
              {developers.length === 0 ? '暂无开发商数据' : '没有匹配的结果'}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {developers.length === 0
                ? '前往「导入 Excel」页面上传您的数据，或点击上方按钮手动添加'
                : '尝试调整搜索关键词或筛选条件'}
            </p>
            {developers.length === 0 && (
              <Button className="mt-4" onClick={() => window.location.href = '/import'}>
                前往导入 Excel
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[140px]">游戏产品</TableHead>
                  <TableHead className="min-w-[130px]">厂商名称</TableHead>
                  <TableHead className="min-w-[90px] hidden md:table-cell">产品类型</TableHead>
                  <TableHead className="min-w-[90px] hidden lg:table-cell">上线情况</TableHead>
                  <TableHead className="min-w-[95px] hidden lg:table-cell">合作方式</TableHead>
                  <TableHead className="min-w-[110px] hidden xl:table-cell">版号情况</TableHead>
                  <TableHead className="min-w-[150px]">联系方式</TableHead>
                  <TableHead className="text-right min-w-[80px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="table-striped table-hover">
                {paginatedData.map(dev => {
                  const st = STATUS_OPTIONS.find(s => s.value === dev.status) || STATUS_OPTIONS[1]
                  const ls = LAUNCH_STATUS_MAP[(dev.launch_status || 'tbd') as LaunchStatus] || LAUNCH_STATUS_MAP.tbd
                  const ct = COOP_TYPE_MAP[(dev.cooperation_type || 'other') as CooperationType] || COOP_TYPE_MAP.other
                  const lc = LICENSE_STATUS_MAP[(dev.license_status || 'no_license') as LicenseStatus] || LICENSE_STATUS_MAP.no_license
                  const devGames = getDevGames(dev.company_name)

                  return (
                    <TableRow key={dev.id} className="group">
                      {/* 游戏产品 */}
                      <TableCell>
                        <div className="flex items-start gap-1.5">
                          <Gamepad2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          {devGames.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {devGames.slice(0, 3).map(g => (
                                <Badge key={g.id} variant="outline" className="text-xs font-normal whitespace-nowrap bg-indigo-50/60 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-300">
                                  {g.game_name}
                                </Badge>
                              ))}
                              {devGames.length > 3 && (
                                <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
                                  +{devGames.length - 3}
                                </Badge>
                              )}
                            </div>
                          ) : dev.representative_game ? (
                            <span className="text-sm">{dev.representative_game}</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>

                      {/* 厂商名称 */}
                      <TableCell>
                        <div>
                          <div className="font-medium">{dev.company_name}</div>
                          {dev.company_size && (
                            <div className="text-[11px] text-muted-foreground mt-0.5">{dev.company_size}</div>
                          )}
                        </div>
                      </TableCell>

                      {/* 产品类型 */}
                      <TableCell className="hidden md:table-cell">
                        {dev.product_type ? (
                          <Badge variant="secondary" className="font-normal text-xs bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300">
                            {dev.product_type}
                          </Badge>
                        ) : '-'}
                      </TableCell>

                      {/* 上线情况 */}
                      <TableCell className="hidden lg:table-cell">
                        <Badge variant="secondary" className={`font-normal text-xs ${ls.color}`}>
                          {ls.icon}{ls.label}
                        </Badge>
                      </TableCell>

                      {/* 合作方式 */}
                      <TableCell className="hidden lg:table-cell">
                        <Badge variant="secondary" className={`font-normal text-xs ${ct.color}`}>
                          {ct.label}
                        </Badge>
                      </TableCell>

                      {/* 版号情况 */}
                      <TableCell className="hidden xl:table-cell">
                        <Badge variant="secondary" className={`font-normal text-xs ${lc.color}`}>
                          <FileCheck className="mr-1 h-3 w-3 inline" />
                          {lc.label}
                        </Badge>
                      </TableCell>

                      {/* 联系方式 */}
                      <TableCell>
                        <div className="space-y-0.5 text-sm">
                          {dev.contact_name && (
                            <div className="font-medium text-xs">{dev.contact_name}</div>
                          )}
                          {dev.email && (
                            <a href={`mailto:${dev.email}`} className="flex items-center gap-1 text-primary hover:underline truncate max-w-[160px]" title={dev.email}>
                              <Mail className="h-3 w-3 shrink-0" />
                              <span className="truncate">{dev.email}</span>
                            </a>
                          )}
                          {!dev.email && dev.wechat && (
                            <div className="flex items-center gap-1 text-muted-foreground truncate max-w-[160px]" title={`微信：${dev.wechat}`}>
                              <MessageCircle className="h-3 w-3 shrink-0" />
                              <span className="truncate">微信：{dev.wechat}</span>
                            </div>
                          )}
                          {!dev.email && !dev.wechat && dev.phone && (
                            <div className="flex items-center gap-1 text-muted-foreground" title={`电话：${dev.phone}`}>
                              <span>📞 {dev.phone}</span>
                            </div>
                          )}
                          {!dev.email && !dev.wechat && !dev.phone && !dev.contact_name && (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>

                      {/* 操作 */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-0.5 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity focus-within:opacity-100">
                          <Button variant="ghost" size="icon" className="h-8 w-8"
                            onClick={() => setViewingId(dev.id)} title="查看详情">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {dev.website && (
                            <a href={dev.website} target="_blank" rel="noreferrer" title="访问网站">
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Button>
                            </a>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(dev)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setConfirmDeleteId(dev.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
          {totalPages > 1 && (
            <CardContent className="border-t">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalItems}
                itemsPerPage={20}
                onPageChange={goToPage}
              />
            </CardContent>
          )}
        </Card>
      )}

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑开发商' : '添加开发商'}</DialogTitle>
            <DialogDescription>
              {editingId ? '修改开发商信息' : '填写新开发商的基本信息与商务属性'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* ===== 基础信息 ===== */}
            <div className="rounded-lg border border-border/50 p-3 space-y-3">
              <Label className="text-sm font-semibold text-foreground/70 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> 基础信息
              </Label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company_name">厂商名称 *</Label>
                  <Input id="company_name" value={form.company_name}
                    onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))} placeholder="例：Supercell" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">国家/地区</Label>
                  <Input id="country" value={form.country}
                    onChange={e => setForm(f => ({ ...f, country: e.target.value }))} placeholder="例：芬兰 / 韩国" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact_name">联系人</Label>
                  <Input id="contact_name" value={form.contact_name}
                    onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} placeholder="姓名" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">邮箱</Label>
                  <Input id="email" type="email" value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@example.com" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="wechat">微信</Label>
                  <Input id="wechat" value={form.wechat}
                    onChange={e => setForm(f => ({ ...f, wechat: e.target.value }))} placeholder="微信号" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">电话</Label>
                  <Input id="phone" value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="手机/座机" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company_size">规模</Label>
                  <Input id="company_size" value={form.company_size}
                    onChange={e => setForm(f => ({ ...f, company_size: e.target.value }))} placeholder="例：50-200人" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="website">官网</Label>
                  <Input id="website" value={form.website}
                    onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="representative_game">代表作</Label>
                  <Input id="representative_game" value={form.representative_game}
                    onChange={e => setForm(f => ({ ...f, representative_game: e.target.value }))} placeholder="例：部落冲突" />
                </div>
              </div>
            </div>

            {/* ===== 商务属性 ===== */}
            <div className="rounded-lg border border-border/50 p-3 space-y-3">
              <Label className="text-sm font-semibold text-foreground/70 flex items-center gap-1.5">
                <Handshake className="h-3.5 w-3.5" /> 商务属性
              </Label>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="product_type">产品类型</Label>
                  <Select value={form.product_type || '__none__'} onValueChange={(v: string | null) => setForm(f => ({ ...f, product_type: v === '__none__' ? '' : v || '' }))}>
                    <SelectTrigger><SelectValue placeholder="选择产品类型" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">未指定</SelectItem>
                      {PRODUCT_TYPES.map(t => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="launch_status">上线情况</Label>
                  <Select value={form.launch_status || 'tbd'} onValueChange={(v: string | null) => setForm(f => ({ ...f, launch_status: (v || 'tbd') as LaunchStatus }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.entries(LAUNCH_STATUS_MAP) as [LaunchStatus, typeof LAUNCH_STATUS_MAP['live']][]).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cooperation_type">合作方式</Label>
                  <Select value={form.cooperation_type || 'other'} onValueChange={(v: string | null) => setForm(f => ({ ...f, cooperation_type: (v || 'other') as CooperationType }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.entries(COOP_TYPE_MAP) as [CooperationType, typeof COOP_TYPE_MAP['exclusive']][]).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="license_status">版号情况</Label>
                  <Select value={form.license_status || 'no_license'} onValueChange={(v: string | null) => setForm(f => ({ ...f, license_status: (v || 'no_license') as LicenseStatus }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.entries(LICENSE_STATUS_MAP) as [LicenseStatus, typeof LICENSE_STATUS_MAP['has_license']][]).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">跟进状态</Label>
                  <Select value={form.status} onValueChange={(v: string | null) => setForm(f => ({ ...f, status: (v || '') as DeveloperStatus }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="linkedin">领英</Label>
                  <Input id="linkedin" value={form.linkedin}
                    onChange={e => setForm(f => ({ ...f, linkedin: e.target.value }))} placeholder="LinkedIn 链接" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">备注</Label>
                <Input id="notes" value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="备注信息..." />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave} disabled={!form.company_name.trim()}>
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
              确定要删除「{developers.find(d => d.id === confirmDeleteId)?.company_name}」吗？此操作不可撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>确认删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 查看详情弹窗 */}
      <Dialog open={!!viewingId} onOpenChange={() => setViewingId(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {viewingDev && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  {viewingDev.company_name}
                </DialogTitle>
                <DialogDescription>
                  {viewingDev.country || '未知地区'} · {viewingDev.company_size || '规模未知'}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-5 py-3">
                {/* 基础信息卡片 */}
                <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3">
                  <Label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" /> 基础信息
                  </Label>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                    <div><span className="text-muted-foreground">联系人：</span>{viewingDev.contact_name || '-'}</div>
                    <div><span className="text-muted-foreground">邮箱：</span>
                      {viewingDev.email ? (
                        <a href={`mailto:${viewingDev.email}`} className="text-blue-600 hover:underline">{viewingDev.email}</a>
                      ) : '-'}
                    </div>
                    <div><span className="text-muted-foreground">微信：</span>{viewingDev.wechat || '-'}</div>
                    <div><span className="text-muted-foreground">电话：</span>{(viewingDev as any).phone || '-'}</div>
                    {viewingDev.website && (
                      <div className="col-span-2"><span className="text-muted-foreground">官网：</span>
                        <a href={viewingDev.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline flex items-center gap-1 inline-flex">
                          {viewingDev.website} <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                    {viewingDev.linkedin && (
                      <div className="col-span-2"><span className="text-muted-foreground">领英：</span>
                        <a href={viewingDev.linkedin} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">{viewingDev.linkedin}</a>
                      </div>
                    )}
                    {viewingDev.representative_game && (
                      <div className="col-span-2"><span className="text-muted-foreground">代表作：</span>{viewingDev.representative_game}</div>
                    )}
                    {viewingDev.notes && (
                      <div className="col-span-2"><span className="text-muted-foreground">备注：</span>{viewingDev.notes}</div>
                    )}
                  </div>
                </div>

                {/* 商务属性卡片 */}
                <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3">
                  <Label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                    <Handshake className="h-3.5 w-3.5" /> 商务属性
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {viewingDev.product_type && (
                      <Badge variant="secondary" className="font-normal bg-orange-50 text-orange-700 border-orange-200">
                        {viewingDev.product_type}
                      </Badge>
                    )}
                    {(viewingDev.launch_status && LAUNCH_STATUS_MAP[viewingDev.launch_status as LaunchStatus]) ? (
                      <Badge variant="secondary" className={`font-normal ${LAUNCH_STATUS_MAP[viewingDev.launch_status as LaunchStatus].color}`}>
                        {LAUNCH_STATUS_MAP[viewingDev.launch_status as LaunchStatus].icon}
                        {LAUNCH_STATUS_MAP[viewingDev.launch_status as LaunchStatus].label}
                      </Badge>
                    ) : null}
                    {(viewingDev.cooperation_type && COOP_TYPE_MAP[viewingDev.cooperation_type as CooperationType]) ? (
                      <Badge variant="secondary" className={`font-normal ${COOP_TYPE_MAP[viewingDev.cooperation_type as CooperationType].color}`}>
                        {COOP_TYPE_MAP[viewingDev.cooperation_type as CooperationType].label}
                      </Badge>
                    ) : null}
                    {(viewingDev.license_status && LICENSE_STATUS_MAP[viewingDev.license_status as LicenseStatus]) ? (
                      <Badge variant="secondary" className={`font-normal ${LICENSE_STATUS_MAP[viewingDev.license_status as LicenseStatus].color}`}>
                        <FileCheck className="mr-1 h-3 w-3 inline" />
                        {LICENSE_STATUS_MAP[viewingDev.license_status as LicenseStatus].label}
                      </Badge>
                    ) : null}
                    {/* 跟进状态 */}
                    <Badge variant="secondary" className={
                      (STATUS_OPTIONS.find(s => s.value === viewingDev.status) || STATUS_OPTIONS[1]).color
                    }>
                      跟进：{(STATUS_OPTIONS.find(s => s.value === viewingDev.status) || STATUS_OPTIONS[1]).label}
                    </Badge>
                  </div>
                </div>

                {/* 关联游戏列表 */}
                <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3">
                  <Label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5" /> 关联游戏（{viewingDevGames.length}）
                  </Label>
                  {viewingDevGames.length > 0 ? (
                    <div className="space-y-2">
                      {viewingDevGames.map(g => {
                        const gst = GAME_STATUS_MAP[g.current_status] || GAME_STATUS_MAP.beta
                        return (
                          <div key={g.id} className="flex items-center justify-between rounded-md border bg-white p-3 gap-3">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {g.cover_image ? (
                                <img src={g.cover_image} alt={g.game_name} className="h-9 w-9 rounded object-cover shrink-0 border" />
                              ) : (
                                <div className="h-9 w-9 rounded bg-gray-100 shrink-0 flex items-center justify-center">
                                  <Gamepad2 className="h-4 w-4 text-gray-400" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-medium text-sm truncate">{g.game_name}</div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {[g.genre, g.sub_genre, g.platform].filter(Boolean).join(' / ') || '-'}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Badge variant="secondary" className={`${gst.color} border-0 text-xs`}>{gst.label}</Badge>
                              {(g.app_store_url || g.google_play_url) && (
                                <a href={g.app_store_url || g.google_play_url} target="_blank" rel="noreferrer"
                                  title="访问商店页面">
                                  <Button variant="ghost" size="icon" className="h-7 w-7">
                                    <ExternalLink className="h-3 w-3" />
                                  </Button>
                                </a>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      暂无关联游戏，可在「游戏管理」中添加并选择此开发商
                    </p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setViewingId(null)}>关闭</Button>
                <Button onClick={() => { setViewingId(null); handleEdit(viewingDev) }}>
                  编辑信息
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
