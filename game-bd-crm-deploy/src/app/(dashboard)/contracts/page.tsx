'use client'

import { useState, useMemo, useRef } from 'react'
import {
  Plus, Search, FileText, Edit2, Trash2,
  Download, Calendar, AlertCircle, FileUp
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
import type { Contract, ContractType, ContractStatus } from '@/types'

const CONTRACT_TYPES: { value: ContractType; label: string; color: string }[] = [
  { value: 'NDA', label: 'NDA', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
  { value: 'Publishing Agreement', label: '发行协议', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  { value: 'Supplement Agreement', label: '补充协议', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
]

const STATUS_OPTIONS: { value: ContractStatus; label: string; color: string }[] = [
  { value: 'active', label: '生效中', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400' },
  { value: 'pending', label: '待签署', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400' },
  { value: 'expired', label: '已过期', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400' },
]

const emptyForm = (): Omit<Contract, 'id' | 'created_at' | 'updated_at'> => ({
  developer_name: '', developer_id: '',
  contract_type: 'NDA',
  file_url: '', file_name: '',
  sign_date: '', expire_date: '',
  status: 'pending',
})

export default function ContractsPage() {
  const { contracts, developers, addContract, updateContract, deleteContract } = useCRM()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    return contracts.filter(c => {
      const matchSearch = !search || (
        c.developer_name.toLowerCase().includes(search.toLowerCase()) ||
        (c.file_name || '').toLowerCase().includes(search.toLowerCase()) ||
        c.contract_type.toLowerCase().includes(search.toLowerCase())
      )
      const matchStatus = statusFilter === 'all' || c.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [contracts, search, statusFilter])

  // 分页
  const {
    currentPage,
    totalPages,
    totalItems,
    paginatedData,
    goToPage,
  } = usePagination(filtered, 20)

  // 统计
  const stats = useMemo(() => ({
    total: contracts.length,
    active: contracts.filter(c => c.status === 'active').length,
    pending: contracts.filter(c => c.status === 'pending').length,
    expired: contracts.filter(c => c.status === 'expired').length,
  }), [contracts])

  const handleAdd = () => {
    setEditingId(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  const handleEdit = (ct: Contract) => {
    setEditingId(ct.id)
    setForm({
      developer_name: ct.developer_name,
      developer_id: ct.developer_id || '',
      contract_type: ct.contract_type,
      file_url: ct.file_url || '',
      file_name: ct.file_name || '',
      sign_date: ct.sign_date || '',
      expire_date: ct.expire_date || '',
      status: ct.status,
    })
    setDialogOpen(true)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 模拟文件上传：将文件转为 base64 存储（小文件方案）
    if (file.size > 5 * 1024 * 1024) {
      alert('文件大小不能超过 5MB')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setForm(f => ({
        ...f,
        file_name: file.name,
        file_url: dataUrl,
      }))
    }
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    if (!form.developer_name.trim()) return
    if (editingId) {
      updateContract(editingId, form)
    } else {
      addContract(form)
    }
    setDialogOpen(false)
  }

  const handleDelete = () => {
    if (confirmDeleteId) {
      deleteContract(confirmDeleteId)
      setConfirmDeleteId(null)
    }
  }

  // 下载文件
  const handleDownload = (ct: Contract) => {
    if (!ct.file_url) return
    const a = document.createElement('a')
    a.href = ct.file_url
    a.download = ct.file_name || '合同文件'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">合同管理</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            共 {contracts.length} 份合同 · 筛选后 {filtered.length} 条
          </p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          添加合同
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-3">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-xl font-bold">{stats.total}</p>
              <p className="text-xs text-muted-foreground">全部合同</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-3">
            <div className="rounded-full bg-green-100 p-1.5 dark:bg-green-900/40">
              <AlertCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xl font-bold text-green-600">{stats.active}</p>
              <p className="text-xs text-muted-foreground">生效中</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-3">
            <div className="rounded-full bg-yellow-100 p-1.5 dark:bg-yellow-900/40">
              <Calendar className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-xl font-bold text-yellow-600">{stats.pending}</p>
              <p className="text-xs text-muted-foreground">待签署</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-3">
            <div className="rounded-full bg-red-100 p-1.5 dark:bg-red-900/40">
              <AlertCircle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-xl font-bold text-red-500">{stats.expired}</p>
              <p className="text-xs text-muted-foreground">已过期</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 搜索和筛选 */}
      <Card>
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索开发商名、合同类型..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v || '')}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="状态筛选" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              {STATUS_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* 数据表格 */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">暂无合同数据</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              点击上方「添加合同」按钮录入合同信息
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>开发商</TableHead>
                  <TableHead>合同类型</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="hidden md:table-cell">签署日期</TableHead>
                  <TableHead className="hidden md:table-cell">到期日期</TableHead>
                  <TableHead className="hidden lg:table-cell">附件</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.map(ct => {
                  const typeInfo = CONTRACT_TYPES.find(t => t.value === ct.contract_type) || CONTRACT_TYPES[0]
                  const statusInfo = STATUS_OPTIONS.find(s => s.value === ct.status) || STATUS_OPTIONS[0]
                  return (
                    <TableRow key={ct.id}>
                      <TableCell className="font-medium">{ct.developer_name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`${typeInfo.color} border`}>
                          {typeInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`${statusInfo.color}`}>
                          {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {ct.sign_date || '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {ct.expire_date ? (
                          <span className={
                            new Date(ct.expire_date) < new Date()
                              ? 'text-destructive font-medium'
                              : ''
                          }>
                            {ct.expire_date}
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {ct.file_name ? (
                          <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs"
                            onClick={() => handleDownload(ct)}>
                            <Download className="h-3 w-3" />
                            {ct.file_name}
                          </Button>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(ct)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setConfirmDeleteId(ct.id)}>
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
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑合同' : '添加合同'}</DialogTitle>
            <DialogDescription>
              {editingId ? '修改合同信息' : '填写新合同的基本信息'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="dev_name">关联开发商 *</Label>
              <Select value={form.developer_id || '__manual__'} onValueChange={(v: string | null) => {
                if (v && v !== '__manual__') {
                  const dev = developers.find(d => d.id === v)
                  setForm(f => ({ ...f, developer_id: v, developer_name: dev?.company_name || '' }))
                }
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="选择或手动输入开发商名称" />
                </SelectTrigger>
                <SelectContent>
                  {developers.map(dev => (
                    <SelectItem key={dev.id} value={dev.id}>{dev.company_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!form.developer_id && (
                <Input
                  value={form.developer_name}
                  onChange={e => setForm(f => ({ ...f, developer_name: e.target.value }))}
                  placeholder="或直接输入开发商名称"
                  className="mt-1"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contract_type">合同类型 *</Label>
                <Select value={form.contract_type} onValueChange={(v: string | null) => setForm(f => ({ ...f, contract_type: (v || 'NDA') as ContractType }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CONTRACT_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">状态</Label>
                <Select value={form.status} onValueChange={(v: string | null) => setForm(f => ({ ...f, status: (v || 'pending') as ContractStatus }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map(s => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sign_date">签署日期</Label>
                <Input id="sign_date" type="date" value={form.sign_date}
                  onChange={e => setForm(f => ({ ...f, sign_date: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expire_date">到期日期</Label>
                <Input id="expire_date" type="date" value={form.expire_date}
                  onChange={e => setForm(f => ({ ...f, expire_date: e.target.value }))} />
              </div>
            </div>

            {/* 文件上传 */}
            <div className="space-y-2">
              <Label>附件上传</Label>
              <div className="flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileUp className="mr-1.5 h-3.5 w-3.5" />
                  选择文件
                </Button>
                {form.file_name && (
                  <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300">
                    <Download className="mr-1 h-3 w-3" />
                    {form.file_name}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">支持 PDF / Word / 图片，最大 5MB</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave} disabled={!form.developer_name.trim()}>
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
              确定要删除与「{contracts.find(c => c.id === confirmDeleteId)?.developer_name}」的合同吗？此操作不可撤销。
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
