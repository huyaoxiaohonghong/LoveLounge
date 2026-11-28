# LoveLounge · 恋与酒歌 (Cloudflare Full-Stack Edition)

**LoveLounge（恋与酒歌）** 是一个完全运行在 **Cloudflare 边缘全栈平台**上的浪漫主题互动管理系统，集成了 **3D 恋与酒歌星球大屏**、**恋爱卡片（含 AI 6 种风格润色）**、**酒馆调酒（含 AI 生成鸡尾酒图直存 R2）**、**R2 文件管理**、**动态 AI 配置 / Google OAuth PKCE** 及完整的 **RBAC 权限与系统审计**。

---

## 1. Cloudflare 全栈架构

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         Cloudflare Edge                              │
│                                                                      │
│   ┌────────────────────────┐         ┌────────────────────────────┐  │
│   │   Cloudflare Pages     │  HTTPS  │     Cloudflare Workers     │  │
│   │   apps/web             │ ──────► │     apps/api (Hono + TS)   │  │
│   │   Vue 3 + AntD + 3D    │  /api/* │     Web Crypto / Zod       │  │
│   └────────────────────────┘         └──────┬───────┬───────┬─────┘  │
│                                             │       │       │        │
│                    ┌────────────────────────┘       │       └───────┐│
│                    ▼                                ▼               ▼│
│           ┌─────────────────┐              ┌────────────────┐  ┌────────┐
│           │  Cloudflare D1  │              │  Workers KV    │  │   R2   │
│           │  SQLite 主数据库 │              │ 会话 & 热点缓存  │  │对象存储 │
│           └─────────────────┘              └────────────────┘  └────────┘
└──────────────────────────────────────────────────────────────────────┘
```

### 技术栈与存储分工

| 层级 | 技术选型 | 职责 |
| :--- | :--- | :--- |
| **前端 (`apps/web`)** | Cloudflare Pages + Vue 3.5 + TypeScript + Vite 6 + Ant Design Vue 4 + Pinia + Three.js | SPA 路由 (`public/_redirects`)、3D Love Galaxy 星球大屏、全部业务与系统管理页面 |
| **后端 (`apps/api`)** | Cloudflare Workers + Hono 4 + TypeScript + Zod + Web Crypto API | 边缘无服务器 REST API、PBKDF2 密码哈希、HS256 JWT、AES-GCM 密钥加密、原生 Google OAuth2 PKCE |
| **数据库 (`DB`)** | Cloudflare D1 (SQLite) | 持久化存储用户/角色/菜单、恋爱卡片、基酒/配料/鸡尾酒创作、R2 文件元数据、AI 配置与日志、系统配置/字典/审计日志 |
| **缓存 (`CACHE`)** | Cloudflare Workers KV | 登录 Session 校验与即时登出失效、3D 星球 Galaxy 聚合缓存、基酒/配料/系统配置缓存、AI 模型列表缓存、OAuth PKCE `code_verifier` 暂存 |
| **对象存储 (`BUCKET`)** | Cloudflare R2 | 图片/文件上传与删除、用户头像存储、AI 生成鸡尾酒图片自动转存、内置 `/api/r2/*` 边缘代理分发（亦支持绑定自定义 R2 公开域名） |
| **共享包 (`packages/shared`)** | TypeScript | 前后端 100% 共享的实体与 API 契约类型定义 |

---

## 2. 目录结构

```text
LoveLounge/
├── package.json                 # npm workspaces 根配置与统一脚本
├── packages/
│   └── shared/                  # @lovelounge/shared 共享类型定义
└── apps/
    ├── api/                     # @lovelounge/api (Cloudflare Workers)
    │   ├── wrangler.toml        # Workers + D1 + KV + R2 绑定配置
    │   ├── .dev.vars.example    # 本地开发 Secret 模板
    │   ├── migrations/
    │   │   ├── 0001_init.sql    # D1 建表迁移脚本
    │   │   └── seed.sql         # 默认管理员与初始业务数据
    │   ├── src/
    │   │   ├── index.ts         # Hono 入口、CORS、健康检查、R2 代理
    │   │   ├── lib/             # Web Crypto、KV 缓存、响应封装、行映射
    │   │   ├── middleware/      # JWT+KV 鉴权、权限通配符、D1 审计日志
    │   │   ├── services/        # R2 存储服务、AI 文本/图片生成服务
    │   │   └── routes/          # auth/users/roles/menus/loveCards/cocktail/files/aiConfig/geminiOAuth/system
    │   └── tests/               # Vitest + SQLite D1/KV/R2 集成测试
    └── web/                     # @lovelounge/web (Cloudflare Pages)
        ├── public/
        │   ├── _redirects       # Cloudflare Pages SPA fallback
        │   └── _headers         # 安全与静态资源缓存响应头
        ├── vite.config.ts       # 本地代理 /api -> http://127.0.0.1:8787
        └── src/                 # Vue 3 + Ant Design Vue + Three.js 3D 星球
```

---

## 3. 本地开发快速启动

### 环境要求
- Node.js >= 20（推荐 22/24）
- npm >= 10

### 1. 安装依赖
```bash
npm install
```

### 2. 配置本地环境变量
```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars
```
按需修改 `apps/api/.dev.vars` 中的 `JWT_SECRET` 与 `ENCRYPTION_KEY`。

### 3. 初始化本地 D1 数据库
```bash
npm run db:migrate:local
npm run db:seed:local
```

### 4. 启动前后端开发服务
```bash
# 终端 1：启动 Cloudflare Workers 本地模拟器（含本地 D1 / KV / R2）
npm run dev:api

# 终端 2：启动 Vite 前端开发服务器 (http://localhost:5173)
npm run dev:web
```

- 默认管理员账号：`admin` / `admin123`（上线前请务必修改密码）

---

## 4. Cloudflare 生产部署指南

### 1. 创建 Cloudflare 云端资源
```bash
npx wrangler login

# 创建 D1 数据库
npx wrangler d1 create lovelounge-db

# 创建 Workers KV 命名空间
npx wrangler kv namespace create CACHE

# 创建 R2 对象存储桶
npx wrangler r2 bucket create lovelounge-storage
```
将返回的 `database_id` 与 KV `id` 填入 `apps/api/wrangler.toml`。

### 2. 注入生产 Secrets 并执行远程迁移
```bash
cd apps/api
npx wrangler secret put JWT_SECRET
npx wrangler secret put ENCRYPTION_KEY

# 可选：启用 Google Gemini OAuth PKCE 登录
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET

cd ../..
npm run db:migrate:remote
npm run db:seed:remote
```

### 3. 部署 Workers API 与 Pages 前端
```bash
# 部署后端 Workers
npm run deploy:api

# 配置前端 API 地址（若与 Pages 不同域，设置 VITE_API_BASE_URL=https://lovelounge-api.<your-subdomain>.workers.dev/api）
npm run deploy:web
```

---

## 5. 测试与类型检查

```bash
# 全仓库 TypeScript 类型检查
npm run typecheck

# 运行 Workers API 自动化集成测试（覆盖 D1/KV/R2/加密/防越权/登出失效）
npm run test:api

# 构建 Cloudflare Pages 生产产物
npm run build
```
