'use client'

import { useState, useCallback, useRef } from 'react'
import * as XLSX from 'xlsx'
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertTriangle,
  Table2, ArrowRightLeft, Trash2, Download, Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCRM } from '@/lib/crm-store'

interface ParsedRow {
  [key: string]: string | number | undefined
}

interface ImportResult {
  created: number
  updated: number
  skipped: number
}

// 列名映射表（支持中英文列名自动识别）
const COLUMN_MAP: Record<string, string> = {
  'company name': 'company_name', '公司名称': 'company_name', 'company': 'company_name',
  'country': 'country', '国家': 'country',
  'website': 'website', '网站': 'website',
  'contact name': 'contact_name', '联系人': 'contact_name', 'contact': 'contact_name',
  'email': 'email', '邮箱': 'email',
  'wechat': 'wechat', '微信': 'wechat',
  'linkedin': 'linkedin', '领英': 'linkedin',
  'company size': 'company_size', '公司规模': 'company_size',
  'status': 'status', '状态': 'status',
  'notes': 'notes', '备注': 'notes', 'note': 'notes',

  // 游戏字段
  'game name': 'game_name', '游戏名称': 'game_name', 'game': 'game_name',
  'developer company': 'developer_company', '开发商': 'developer_company', 'developer': 'developer_company',
  'genre': 'genre', '品类': 'genre',
  'sub genre': 'sub_genre', '子品类': 'sub_genre',
  'platform': 'platform', '平台': 'platform',
  'current status': 'current_status', '游戏状态': 'current_status',

  // 游戏商务专属字段
  'phone': 'phone', '电话': 'phone', '手机': 'phone',
  'product type': 'product_type', '产品类型': 'product_type',
  'launch status': 'launch_status', '上线情况': 'launch_status', '上线状态': 'launch_status',
  'cooperation type': 'cooperation_type', '合作方式': 'cooperation_type', '合作模式': 'cooperation_type',
  'license status': 'license_status', '版号情况': 'license_status', '版号状态': 'license_status',
  'representative game': 'representative_game', '代表作': 'representative_game', '主推游戏': 'representative_game',
}

const STATUS_MAP: Record<string, string> = {
  'priority': 'priority', '优先': 'priority', '高优先': 'priority',
  'contacted': 'contacted', '已联系': 'contacted', '联系中': 'contacted',
  'negotiating': 'negotiating', '洽谈中': 'negotiating', '谈判中': 'negotiating',
  'cooperating': 'cooperating', '合作中': 'cooperating', '合作': 'cooperating',
  'inactive': 'inactive', '不活跃': 'inactive', '沉默': 'inactive',
}

// 上线情况映射
const LAUNCH_STATUS_MAP: Record<string, string> = {
  'live': 'live', '已上线': 'live', '上线': 'live', '正式上线': 'live', '运营中': 'live',
  'soft_launch': 'soft_launch', '软发行': 'soft_launch', '软发行中': 'soft_launch', '测试中': 'soft_launch',
  'beta': 'beta', '测试': 'beta', '内测': 'beta', '封测': 'beta',
  'development': 'development', '研发': 'development', '研发中': 'development', '开发中': 'development', '开发': 'development',
  'tbd': 'tbd', '待定': 'tbd', '未定': 'tbd', '未知': 'tbd', '-': 'tbd',
}

// 合作方式映射
const COOP_TYPE_MAP: Record<string, string> = {
  'exclusive': 'exclusive', '独家代理': 'exclusive', '独家': 'exclusive',
  'joint_publishing': 'joint_publishing', '联合发行': 'joint_publishing', '联运': 'joint_publishing',
  'cp_cooperation': 'cp_cooperation', 'CP合作': 'cp_cooperation', 'CP': 'cp_cooperation',
  'monetization': 'monetization', '广告变现': 'monetization', '变现': 'monetization', '广告': 'monetization',
  'hybrid': 'hybrid', '混合': 'hybrid', '混合模式': 'hybrid',
  'other': 'other', '其他': 'other', '其它': 'other', '-': 'other',
}

// 版号情况映射
const LICENSE_STATUS_MAP: Record<string, string> = {
  'licensed': 'licensed', '有版号': 'licensed', '已获版号': 'licensed', '版号齐全': 'licensed',
  'applying': 'applying', '申请中': 'applying', '审批中': 'applying', '办理中': 'applying',
  'not_needed': 'not_needed', '海外无需版号': 'not_needed', '无需版号': 'not_needed', '海外': 'not_needed',
  'no_license': 'no_license', '无版号': 'no_license', '暂无版号': 'no_license', '没有版号': 'no_license', '-': 'no_license',
}

// 游戏状态映射
const GAME_STATUS_MAP_IMPORT: Record<string, string> = {
  'live': 'live', '已上线': 'live', '上线': 'live', '正式运营': 'live', '运营中': 'live',
  'beta': 'beta', '开发中': 'beta', '研发中': 'beta', '未上线': 'beta', '内测': 'beta', '封测': 'beta',
  'testing': 'testing', '测试': 'testing', '软发行': 'testing', '公测': 'testing', '测试中': 'testing',
}

function normalizeColumn(header: string): string {
  const h = String(header).trim().toLowerCase()
  return COLUMN_MAP[h] || h.replace(/[\s_-]+/g, '_')
}

function normalizeStatus(val: string): string {
  if (!val) return 'contacted'
  const v = String(val).trim().toLowerCase()
  return STATUS_MAP[v] || v
}

function safeMap(val: string | undefined, map: Record<string, string>, fallback: string): string {
  if (!val) return fallback
  const v = String(val).trim()
  // 先精确匹配（不区分大小写）
  const lower = v.toLowerCase()
  if (map[lower]) return map[lower]
  // 再尝试原始值
  if (map[v]) return map[v]
  return fallback
}

// 安全获取行中某列的值
function getCol(row: ParsedRow, headersList: string[], colName: string): string | undefined {
  const key = headersList.find(h => normalizeColumn(h) === colName)
  if (!key) return undefined
  const val = row[key]
  if (val === undefined || val === null) return undefined
  const str = String(val).trim()
  return str === '' ? undefined : str
}

type ImportMode = 'developers' | 'games'

export default function ImportPage() {
  const { batchImportDevelopers, batchImportGames, loaded } = useCRM()
  const [file, setFile] = useState<File | null>(null)
  const [parsedData, setParsedData] = useState<ParsedRow[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [mode, setMode] = useState<ImportMode>('developers')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 解析 Excel/CSV 文件
  const parseFile = useCallback((f: File) => {
    setError(null)
    setResult(null)
    setFile(f)

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = e.target?.result
        if (!data) throw new Error('文件内容为空')

        const workbook = XLSX.read(data, { type: 'binary' })
        const sheetName = workbook.SheetNames[0]
        if (!sheetName) throw new Error('文件中没有工作表')
        
        const worksheet = workbook.Sheets[sheetName]
        const jsonData: ParsedRow[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' })

        if (jsonData.length === 0) {
          setError('文件中没有找到有效数据行，请检查 Excel 内容')
          setParsedData([])
          setHeaders([])
          return
        }

        // 获取所有列头并标准化
        const rawHeaders = Object.keys(jsonData[0])

        setHeaders(rawHeaders)
        setParsedData(jsonData)

        // 自动判断数据类型
        const hLower = rawHeaders.map(h => h.trim().toLowerCase())
        if (hLower.some(h => h.includes('game') || h.includes('游戏'))) {
          setMode('games')
        }
      } catch (err) {
        console.error('[导入解析失败]', err)
        setError(`文件解析失败：${err instanceof Error ? err.message : '未知错误'}`)
        setParsedData([])
        setHeaders([])
      }
    }
    reader.onerror = () => {
      setError('文件读取失败，请检查文件是否损坏或格式是否正确')
    }
    reader.readAsBinaryString(f)
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) parseFile(e.target.files[0])
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => setIsDragging(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) parseFile(f)
  }

  // 将解析的数据转换为 Developer 格式并导入
  const handleImportDevelopers = async () => {
    if (parsedData.length === 0) {
      setError('没有可导入的数据')
      return
    }

    if (!loaded) {
      setError('系统正在初始化，请稍后再试...')
      return
    }

    setImporting(true)
    setError(null)

    try {
      const devs = parsedData.map(row => ({
        company_name: getCol(row, headers, 'company_name') || '',
        country: getCol(row, headers, 'country'),
        website: getCol(row, headers, 'website'),
        contact_name: getCol(row, headers, 'contact_name'),
        email: getCol(row, headers, 'email'),
        wechat: getCol(row, headers, 'wechat'),
        phone: getCol(row, headers, 'phone'),
        linkedin: getCol(row, headers, 'linkedin'),
        company_size: getCol(row, headers, 'company_size'),
        status: normalizeStatus(getCol(row, headers, 'status') || ''),
        // 商务字段（中英文自动映射）
        product_type: getCol(row, headers, 'product_type') || getCol(row, headers, '产品类型') || '',
        launch_status: safeMap(getCol(row, headers, 'launch_status'), LAUNCH_STATUS_MAP, 'tbd'),
        cooperation_type: safeMap(getCol(row, headers, 'cooperation_type'), COOP_TYPE_MAP, 'other'),
        license_status: safeMap(getCol(row, headers, 'license_status'), LICENSE_STATUS_MAP, 'no_license'),
        representative_game: getCol(row, headers, 'representative_game') || '',
        notes: getCol(row, headers, 'notes'),
      })).filter(d => d.company_name.length > 0)

      if (devs.length === 0) {
        setError('未找到有效的「公司名称」数据，请检查 Excel 中是否包含公司名称列')
        setImporting(false)
        return
      }

      console.log(`[导入] 准备导入 ${devs.length} 条开发商数据...`)

      const res = await batchImportDevelopers(devs as any)
      console.log(`[导入] 结果:`, res)

      setResult({ created: res.created, updated: res.updated, skipped: res.skipped ?? 0 })
    } catch (err) {
      console.error('[导入异常]', err)
      setError(`导入失败：${err instanceof Error ? err.message : '未知异常'}`)
    } finally {
      setImporting(false)
    }
  }

  // 将解析的数据转换为 Game 格式并导入
  const handleImportGames = async () => {
    if (parsedData.length === 0) {
      setError('没有可导入的数据')
      return
    }

    if (!loaded) {
      setError('系统正在初始化，请稍后再试...')
      return
    }

    setImporting(true)
    setError(null)

    try {
      const gameList = parsedData.map(row => ({
        game_name: getCol(row, headers, 'game_name') || '',
        developer_company: getCol(row, headers, 'developer_company') || '',
        genre: getCol(row, headers, 'genre'),
        sub_genre: getCol(row, headers, 'sub_genre'),
        platform: getCol(row, headers, 'platform') || '',
        current_status: safeMap(getCol(row, headers, 'current_status'), GAME_STATUS_MAP_IMPORT, 'beta'),
        notes: getCol(row, headers, 'notes'),
      })).filter(g => g.game_name.length > 0)

      if (gameList.length === 0) {
        setError('未找到有效的「游戏名称」数据，请检查 Excel 中是否包含游戏名称列')
        setImporting(false)
        return
      }

      console.log(`[导入] 准备导入 ${gameList.length} 条游戏数据...`)

      const res = await batchImportGames(gameList as any)
      console.log(`[导入] 结果:`, res)

      setResult({ created: res.created, updated: res.updated, skipped: res.skipped ?? 0 })
    } catch (err) {
      console.error('[导入异常]', err)
      setError(`导入失败：${err instanceof Error ? err.message : '未知异常'}`)
    } finally {
      setImporting(false)
    }
  }

  // 导出示例模板
  const downloadTemplate = (type: 'dev' | 'game') => {
    if (type === 'dev') {
      const data = [
        { '公司名称': '示例游戏公司A', '国家': '韩国', '联系人': '张三', '邮箱': 'zhang@example.com', '微信': 'wx123', '状态': '已联系' },
        { '公司名称': '示例游戏公司B', '国家': '日本', '联系人': '李四', '邮箱': 'li@example.com', '状态': '洽谈中' },
      ]
      const ws = XLSX.utils.json_to_sheet(data)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, '开发商')
      XLSX.writeFile(wb, '开发商导入模板.xlsx')
    } else {
      const data = [
        { '游戏名称': '超级冒险', '开发商': '示例游戏公司A', '品类': 'RPG', '子品类': '动作 RPG', '平台': 'Both', '游戏状态': 'beta' },
        { '游戏名称': '消除之星', '开发商': '示例游戏公司B', '品类': '休闲', '平台': 'App Store', '游戏状态': 'live' },
      ]
      const ws = XLSX.utils.json_to_sheet(data)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, '游戏')
      XLSX.writeFile(wb, '游戏导入模板.xlsx')
    }
  }

  // 清除当前文件和数据
  const clearFile = () => {
    setFile(null)
    setParsedData([])
    setHeaders([])
    setResult(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">导入数据</h2>
          <p className="mt-1 text-muted-foreground">
            上传 Excel / CSV 文件，自动解析后一键导入到看板
          </p>
        </div>
        {parsedData.length > 0 && (
          <Button variant="outline" onClick={clearFile}>
            <Trash2 className="mr-2 h-4 w-4" />
            清除重选
          </Button>
        )}
      </div>

      {/* 上传区域 */}
      {!parsedData.length && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              上传文件
            </CardTitle>
            <CardDescription>
              支持 .xlsx、.xls、.csv 格式 · 支持拖拽上传
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* 拖拽上传区域 */}
            <div
              className={`flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors ${
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="text-center">
                <Upload className={`mx-auto h-12 w-12 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                <p className="mt-4 text-sm font-medium">将文件拖到此处，或 <span className="text-primary hover:underline">点击选择</span></p>
                <p className="mt-1 text-xs text-muted-foreground">.xlsx / .xls / .csv</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {/* 模板下载 */}
            <div className="mt-4 flex gap-3">
              <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); downloadTemplate('dev') }}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                下载开发商模板
              </Button>
              <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); downloadTemplate('game') }}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                下载游戏模板
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 数据预览 + 导入区域 */}
      {parsedData.length > 0 && (
        <div className="space-y-4">
          {/* 文件信息 */}
          <Card>
            <CardContent className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="font-medium">{file?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    共 {parsedData.length} 条数据 · {headers.length} 个字段
                  </p>
                </div>
              </div>
              <Badge variant="secondary">解析成功</Badge>
            </CardContent>
          </Card>

          {/* 模式切换按钮 + 导入按钮 */}
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setMode('developers')}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  mode === 'developers'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Table2 className="mr-2 inline h-3.5 w-3.5" />
                作为开发商导入 ({parsedData.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('games')}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  mode === 'games'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Table2 className="mr-2 inline h-3.5 w-3.5" />
                作为游戏导入 ({parsedData.length})
              </button>
            </div>

            <Button
              onClick={mode === 'developers' ? handleImportDevelopers : handleImportGames}
              disabled={importing}
            >
              {importing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRightLeft className="mr-2 h-4 w-4" />
              )}
              {importing ? '导入中...' : '确认导入'}
            </Button>
          </div>

          {/* 开发商预览 */}
          {mode === 'developers' && (
            <div className="space-y-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">数据预览 - 开发商</CardTitle>
                  <CardDescription>
                    系统会按「公司名称」自动去重，已存在的记录将被更新
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        {headers.map((h, i) => (
                          <TableHead key={i}>
                            {h}
                            {normalizeColumn(h) !== h.toLowerCase().replace(/[\s_-]+/g, '_') && (
                              <span className="ml-1 text-xs text-muted-foreground">
                                → {normalizeColumn(h)}
                              </span>
                            )}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedData.slice(0, 20).map((row, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                          {headers.map((h, j) => (
                            <TableCell key={j} className="max-w-[200px] truncate">
                              {String(row[h] ?? '')}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {parsedData.length > 20 && (
                    <p className="mt-3 text-center text-sm text-muted-foreground">
                      仅显示前 20 条，共 {parsedData.length} 条数据
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* 字段映射说明 */}
              <Card className="bg-muted/40">
                <CardContent className="py-3">
                  <p className="text-xs text-muted-foreground">
                    <strong>字段映射：</strong>
                    {headers.map(h => (
                      <span key={h} className="mr-3 inline-block">
                        「{h}」→ <code className="rounded bg-background px-1 py-0.5 text-[11px]">{normalizeColumn(h)}</code>
                      </span>
                    ))}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 游戏预览 */}
          {mode === 'games' && (
            <div className="space-y-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">数据预览 - 游戏</CardTitle>
                  <CardDescription>
                    系统会按「游戏名称」自动去重，已存在的记录将被更新
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        {headers.map((h, i) => (
                          <TableHead key={i}>{h}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedData.slice(0, 20).map((row, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                          {headers.map((h, j) => (
                            <TableCell key={j} className="max-w-[200px] truncate">
                              {String(row[h] ?? '')}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {parsedData.length > 20 && (
                    <p className="mt-3 text-center text-sm text-muted-foreground">
                      仅显示前 20 条，共 {parsedData.length} 条数据
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* 错误提示（导入后显示） */}
          {error && result === null && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* 导入结果 */}
          {result && (
            <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20">
              <CardContent className="flex items-center gap-4 py-4">
                <CheckCircle2 className="h-8 w-8 shrink-0 text-green-600" />
                <div>
                  <p className="font-medium text-green-900 dark:text-green-100">导入完成！</p>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    新增 {result.created} 条 · 更新 {result.updated} 条
                  </p>
                </div>
                <Button variant="outline" size="sm" className="ml-auto"
                  onClick={() => window.location.href = mode === 'developers' ? '/developers' : '/games'}>
                  前往查看 →
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
