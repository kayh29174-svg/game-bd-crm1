'use client'

import { useState, useMemo, useRef } from 'react'
import { Plus, Search, Filter, Gamepad2, Edit2, Trash2, ExternalLink, ImageUp, PackageOpen, X, Download } from 'lucide-react'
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
import type { Game, GameStatus } from '@/types'

const GAME_STATUS_MAP: Record<string, { label: string; color: string }> = {
  beta: { label: '测试中', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  live: { label: '已上线', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  testing: { label: '开发中', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
}

// 图片上传大小限制 (5MB)
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
// Demo 包大小限制 (50MB，base64 会膨胀约 33%，localStorage 通常 5-10MB，所以实际限制要小一些)
const MAX_DEMO_SIZE = 6 * 1024 * 1024

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}

function downloadBase64(base64Data: string, fileName: string) {
  try {
    const link = document.createElement('a')
    link.href = base64Data
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } catch (e) {
    console.error('下载失败:', e)
    alert('下载失败，文件可能已损坏')
  }
}

interface GameFormType extends Omit<Game, 'id' | 'created_at' | 'updated_at'> {}

const emptyGameForm = (): GameFormType => ({
  game_name: '', developer_company: '', genre: '', sub_genre: '',
  platform: '', app_store_url: '', google_play_url: '',
  soft_launch_country: '', current_status: 'beta', notes: '',
  cover_image: undefined,
  demo_package_name: undefined,
  demo_package_data: undefined,
  demo_package_url: '',
})

export default function GamesPage() {
  const { games, addGame, updateGame, deleteGame, developers } = useCRM()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<GameFormType>(emptyGameForm())
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // 文件上传 ref
  const imageInputRef = useRef<HTMLInputElement>(null)
  const demoInputRef = useRef<HTMLInputElement>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [demoError, setDemoError] = useState<string | null>(null)

  // 图片预览（用于新选择的图片，未保存前）
  const [previewImage, setPreviewImage] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return games.filter(g => {
      const matchSearch = !search || (
        g.game_name.toLowerCase().includes(search.toLowerCase()) ||
        (g.developer_company || '').toLowerCase().includes(search.toLowerCase()) ||
        (g.genre || '').toLowerCase().includes(search.toLowerCase())
      )
      const matchStatus = statusFilter === 'all' || g.current_status === statusFilter
      return matchSearch && matchStatus
    })
  }, [games, search, statusFilter])

  // 分页
  const {
    currentPage,
    totalPages,
    totalItems,
    paginatedData,
    goToPage,
  } = usePagination(filtered, 20)

  // 处理封面图上传
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImageError(null)
    setPreviewImage(null)

    // 检查类型
    if (!file.type.startsWith('image/')) {
      setImageError('请选择图片文件（支持 JPG、PNG、WebP）')
      return
    }

    // 检查大小
    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('图片大小不能超过 5MB')
      return
    }

    try {
      const base64 = await fileToBase64(file)
      setForm(f => ({ ...f, cover_image: base64 }))
      setPreviewImage(base64)
      if (imageInputRef.current) imageInputRef.current.value = ''
    } catch {
      setImageError('图片读取失败，请重试')
    }
  }

  // 处理 Demo 包上传
  const handleDemoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setDemoError(null)

    // 检查大小
    if (file.size > MAX_DEMO_SIZE) {
      setDemoError(`文件大小超过限制（${(MAX_DEMO_SIZE / 1024 / 1024).toFixed(0)}MB），请选择更小的包体或使用网盘链接`)
      return
    }

    try {
      const base64 = await fileToBase64(file)
      setForm(f => ({
        ...f,
        demo_package_name: file.name,
        demo_package_data: base64,
      }))
      if (demoInputRef.current) demoInputRef.current.value = ''
    } catch {
      setDemoError('文件读取失败，请重试')
    }
  }

  // 清除封面图
  const clearImage = () => {
    setForm(f => ({ ...f, cover_image: undefined }))
    setPreviewImage(null)
    setImageError(null)
  }

  // 清除 Demo 包
  const clearDemo = () => {
    setForm(f => ({ ...f, demo_package_name: undefined, demo_package_data: undefined }))
    setDemoError(null)
  }

  const handleAdd = () => {
    setEditingId(null)
    setForm(emptyGameForm())
    setPreviewImage(null)
    setImageError(null)
    setDemoError(null)
    setDialogOpen(true)
  }

  const handleEdit = (game: Game) => {
    setEditingId(game.id)
    setForm({
      game_name: game.game_name, developer_company: game.developer_company,
      genre: game.genre || '', sub_genre: game.sub_genre || '',
      platform: game.platform || 'Both', app_store_url: game.app_store_url || '',
      google_play_url: game.google_play_url || '', soft_launch_country: game.soft_launch_country || '',
      current_status: game.current_status, notes: game.notes || '',
      cover_image: game.cover_image,
      demo_package_name: game.demo_package_name,
      demo_package_data: game.demo_package_data,
      demo_package_url: game.demo_package_url || '',
    })
    setPreviewImage(null)
    setImageError(null)
    setDemoError(null)
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.game_name.trim()) return
    
    // 确保 demo_package_url 有正确的前缀
    let formData = { ...form }
    if (formData.demo_package_url && !formData.demo_package_url.startsWith('http')) {
      formData.demo_package_url = `https://${formData.demo_package_url}`
    }
    
    if (editingId) {
      updateGame(editingId, formData)
    } else {
      addGame(formData)
    }
    setDialogOpen(false)
  }

  const handleDelete = () => {
    if (confirmDeleteId) {
      deleteGame(confirmDeleteId)
      setConfirmDeleteId(null)
    }
  }

  // 获取所有开发商名称（用于下拉选择）
  const devCompanyNames = [...new Set(developers.map(d => d.company_name))]

  return (
    <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">游戏</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              共 {games.length} 款游戏 · 筛选后 {filtered.length} 条
            </p>
          </div>
          <Button onClick={handleAdd}>
            <Plus className="mr-2 h-4 w-4" />
            添加游戏
          </Button>
        </div>

        {/* 搜索和筛选 */}
        <Card>
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="搜索游戏名、开发商、品类..."
                value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={(v: string | null) => setStatusFilter(v || '')}>
              <SelectTrigger className="w-[150px]">
                <Filter className="mr-2 h-3.5 w-3.5" />
                <SelectValue placeholder="状态筛选" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="beta">测试中</SelectItem>
                <SelectItem value="live">已上线</SelectItem>
                <SelectItem value="testing">开发中</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* 表格 */}
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Gamepad2 className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">
                {games.length === 0 ? '暂无游戏数据' : '没有匹配的结果'}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {games.length === 0 ? '前往「导入 Excel」上传数据，或手动添加' : '尝试调整搜索条件'}
              </p>
              {games.length === 0 && (
                <Button className="mt-4" onClick={() => window.location.href = '/import'}>
                  前往导入 Excel
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">封面</TableHead>
                    <TableHead>游戏名称</TableHead>
                    <TableHead>开发商</TableHead>
                    <TableHead className="hidden md:table-cell">品类</TableHead>
                    <TableHead className="hidden lg:table-cell">平台</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>Demo</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.map(game => {
                    const st = GAME_STATUS_MAP[game.current_status] || GAME_STATUS_MAP.beta
                    return (
                      <TableRow key={game.id}>
                        {/* 封面图缩略 */}
                        <TableCell>
                          {game.cover_image ? (
                            <img
                              src={game.cover_image}
                              alt={game.game_name}
                              className="h-10 w-10 rounded-md object-cover border"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-md border bg-muted flex items-center justify-center">
                              <ImageUp className="h-4 w-4 text-muted-foreground/40" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{game.game_name}</TableCell>
                        <TableCell>{game.developer_company || '-'}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          {game.genre ? (
                            <span>{game.genre}{game.sub_genre ? ` / ${game.sub_genre}` : ''}</span>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <Badge variant="outline">{game.platform || '-'}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`${st.color} border-0`}>
                            {st.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {game.demo_package_data ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              onClick={() => downloadBase64(
                                game.demo_package_data!,
                                game.demo_package_name || 'demo.zip'
                              )}
                            >
                              <Download className="h-3 w-3" />
                              {game.demo_package_name || 'Demo'}
                            </Button>
                          ) : game.demo_package_url ? (
                            (() => {
                              // 确保 URL 有正确的前缀
                              const url = game.demo_package_url!.startsWith('http') 
                                ? game.demo_package_url 
                                : `https://${game.demo_package_url}`
                              return (
                                <a 
                                  href={url} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 h-7 rounded-md px-2 text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                                  onClick={(e) => {
                                    // 确保链接能正常打开
                                    e.stopPropagation()
                                    window.open(url, '_blank')
                                  }}
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  网盘下载
                                </a>
                              )
                            })()
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {(game.app_store_url || game.google_play_url) && (
                              <a href={game.app_store_url || game.google_play_url} target="_blank" rel="noreferrer" title="访问商店">
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                              </a>
                            )}
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(game)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"
                              onClick={() => setConfirmDeleteId(game.id)}>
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
              <DialogTitle>{editingId ? '编辑游戏' : '添加游戏'}</DialogTitle>
              <DialogDescription>{editingId ? '修改游戏信息' : '填写新游戏的基本信息'}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              {/* 基本信息 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>游戏名称 *</Label>
                  <Input value={form.game_name}
                    onChange={e => setForm(f => ({ ...f, game_name: e.target.value }))} placeholder="例：部落冲突" />
                </div>
                <div className="space-y-2">
                  <Label>开发商</Label>
                  <Select value={form.developer_company}
                    onValueChange={(v: string | null) => setForm(f => ({ ...f, developer_company: v || '' }))}>
                    <SelectTrigger><SelectValue placeholder="选择或输入开发商" /></SelectTrigger>
                    <SelectContent>
                      {devCompanyNames.map(name => (
                        <SelectItem key={name} value={name}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>品类</Label>
                  <Input value={form.genre}
                    onChange={e => setForm(f => ({ ...f, genre: e.target.value }))} placeholder="例：SLG" />
                </div>
                <div className="space-y-2">
                  <Label>子品类</Label>
                  <Input value={form.sub_genre}
                    onChange={e => setForm(f => ({ ...f, sub_genre: e.target.value }))} placeholder="例：4X" />
                </div>
                <div className="space-y-2">
                  <Label>平台</Label>
                  <Input value={form.platform}
                    onChange={e => setForm(f => ({ ...f, platform: e.target.value }))} placeholder="例：TapTap / 华为 / OPPO / 小米 / iOS" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>iOS / 国际商店链接</Label>
                  <Input value={form.app_store_url}
                    onChange={e => setForm(f => ({ ...f, app_store_url: e.target.value }))} placeholder="App Store 或其他商店地址" />
                </div>
                <div className="space-y-2">
                  <Label>安卓 / 国内商店链接</Label>
                  <Input value={form.google_play_url}
                    onChange={e => setForm(f => ({ ...f, google_play_url: e.target.value }))} placeholder="TapTap / 华为 / 应用宝 等" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>软上线地区</Label>
                  <Input value={form.soft_launch_country}
                    onChange={e => setForm(f => ({ ...f, soft_launch_country: e.target.value }))} placeholder="例：加拿大、澳大利亚" />
                </div>
                <div className="space-y-2">
                  <Label>当前状态</Label>
                  <Select value={form.current_status}
                    onValueChange={(v: string | null) => setForm(f => ({ ...f, current_status: (v || '') as GameStatus }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beta">测试中</SelectItem>
                      <SelectItem value="testing">开发中</SelectItem>
                      <SelectItem value="live">已上线</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* 封面图上传 */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <ImageUp className="h-4 w-4" />
                  封面图片
                </Label>
                <div className="flex items-start gap-4">
                  {/* 预览区域 */}
                  {(form.cover_image || previewImage) ? (
                    <div className="relative group">
                      <img
                        src={previewImage || form.cover_image}
                        alt="封面预览"
                        className="h-24 w-24 rounded-lg object-cover border"
                      />
                      <button
                        type="button"
                        onClick={clearImage}
                        className="absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="移除图片"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 hover:border-primary/50 transition-colors"
                    >
                      <ImageUp className="h-6 w-6 text-muted-foreground/40" />
                      <span className="mt-1 text-[11px] text-muted-foreground">上传</span>
                    </button>
                  )}

                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  <div className="flex-1 space-y-1">
                    <p className="text-xs text-muted-foreground">
                      支持 JPG / PNG / WebP 格式，最大 5MB
                    </p>
                    {imageError && (
                      <p className="text-xs text-destructive">{imageError}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Demo 包上传 */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <PackageOpen className="h-4 w-4" />
                  游戏 Demo 包
                </Label>
                <div className="space-y-3">
                  {/* 文件上传 */}
                  <div className="flex items-center gap-3">
                    {form.demo_package_data ? (
                      <div className="flex items-center gap-2 rounded-lg border px-3 py-2 bg-muted/50">
                        <PackageOpen className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium max-w-[200px] truncate">{form.demo_package_name}</span>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={clearDemo}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Button variant="outline" size="sm" type="button" onClick={() => demoInputRef.current?.click()}>
                          <PackageOpen className="mr-1.5 h-3.5 w-3.5" />
                          选择文件
                        </Button>
                        <input
                          ref={demoInputRef}
                          type="file"
                          onChange={handleDemoUpload}
                          className="hidden"
                        />
                      </>
                    )}

                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">
                        支持 APK / IPA / ZIP 等格式，最大 6MB（建议使用网盘链接替代大文件）
                      </p>
                      {demoError && (
                        <p className="text-xs text-destructive">{demoError}</p>
                      )}
                    </div>
                  </div>

                  {/* 网盘链接 */}
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Download className="h-3 w-3" />
                      或填写网盘链接
                    </Label>
                    <Input
                      value={form.demo_package_url || ''}
                      onChange={e => setForm(f => ({ ...f, demo_package_url: e.target.value }))}
                      placeholder="例：https://pan.baidu.com/s/xxxxx（百度网盘、阿里云盘、Google Drive 等）"
                      className="text-sm"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      填写后，Demo 列将显示「下载」按钮，点击可跳转到网盘页面
                    </p>
                  </div>
                </div>
              </div>

              {/* 备注 */}
              <div className="space-y-2">
                <Label>备注</Label>
                <Input value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="备注信息..." />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
              <Button onClick={handleSave} disabled={!form.game_name.trim()}>
                {editingId ? '保存修改' : '确认添加'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除确认 */}
        <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
              <DialogDescription>
                确定要删除「{games.find(g => g.id === confirmDeleteId)?.game_name}」吗？此操作不可撤销。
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
