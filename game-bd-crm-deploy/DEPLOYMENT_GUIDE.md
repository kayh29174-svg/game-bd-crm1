# 游戏商务 CRM 系统 - Supabase + Vercel 部署指南

## 📋 部署步骤

### 第一步：创建 Supabase 项目

1. 访问 https://supabase.com 并注册/登录
2. 点击 "New Project"
3. 填写项目信息：
   - **Name**: `game-bd-crm`（或你喜欢的名字）
   - **Database Password**: 设置一个强密码（记住它！）
   - **Region**: 选择离你最近的地区（比如 Asia-Pacific 区域）
4. 点击 "Create new project"
5. 等待项目创建完成（约 2 分钟）

### 第二步：创建数据库表

1. 在 Supabase 仪表盘中，点击左侧菜单的 **SQL Editor**
2. 点击 "New query"
3. 复制 `supabase-schema.sql` 文件中的全部内容
4. 粘贴到 SQL Editor 中
5. 点击 "Run" 执行脚本
6. 确认 5 个表都已创建成功

### 第三步：获取 Supabase 配置信息

1. 在 Supabase 仪表盘中，点击左侧菜单的 **Settings** → **API**
2. 复制以下信息：
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public** key: `eyJhbGc...`（一长串字符）

### 第四步：部署到 Vercel

#### 方式 A：通过 Vercel 网站部署（推荐）

1. 访问 https://vercel.com 并注册/登录（建议用 GitHub 账号）
2. 点击 "Add New..." → "Project"
3. 导入你的 Git 仓库（如果没有，先把代码上传到 GitHub）
4. 配置环境变量：
   - `NEXT_PUBLIC_SUPABASE_URL`: 填入你的 Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: 填入你的 anon key
5. 点击 "Deploy"
6. 等待部署完成（约 2-3 分钟）
7. 部署成功后，Vercel 会给你一个 `.vercel.app` 的域名

#### 方式 B：通过 Vercel CLI 部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录 Vercel
vercel login

# 部署
cd game-bd-crm
vercel --prod
```

### 第五步：测试

1. 打开 Vercel 给你的域名
2. 尝试添加一些数据
3. 在另一个浏览器（或隐身模式）中打开同一个域名
4. 确认数据已经同步（都应该能看到刚才添加的数据）

---

## 🔧 环境变量说明

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL | `https://abc123.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 匿名密钥 | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |

---

## 📝 注意事项

1. **Supabase 免费额度**：
   - 500MB 数据库存储空间
   - 1GB 文件存储
   - 足够小团队使用

2. **Vercel 免费额度**：
   - 无限部署
   - 100GB 带宽/月
   - 足够个人/小团队使用

3. **数据安全**：
   - 当前配置允许公开访问（无需登录）
   - 如果后面需要权限管理，可以启用 Supabase Auth

---

## 🆘 常见问题

### Q: 构建失败怎么办？
A: 可能是内存不足。建议在 Vercel 上构建（Vercel 的构建环境内存更充足）

### Q: 数据没有同步？
A: 检查 Supabase 配置是否正确，查看浏览器控制台的报错信息

### Q: 如何备份数据？
A: 在 Supabase 仪表盘的 **Database** → **Backups** 中可以创建备份

---

## 📞 需要帮助？

如果遇到问题，可以：
1. 查看 Vercel 部署日志
2. 查看 Supabase 数据库日志
3. 联系我获取支持
