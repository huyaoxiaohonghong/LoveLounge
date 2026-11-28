# LoveLounge · 恋与酒歌 (Cloudflare Full-Stack Edition)

**LoveLounge（恋与酒歌）** 是一个运行于 **Cloudflare 边缘全栈平台**、**客户端与管理端彻底分离**的浪漫主题互动系统：
- **客户端门户（`apps/web`）**：独立 Cloudflare Pages 站点，免登录、免注册、SEO 友好，展示 3D 爱情星河、恋爱卡片墙、微醺酒单与基酒风味图鉴。
- **管理控制台（`apps/admin`）**：独立 Cloudflare Pages 站点，提供登录鉴权、恋爱卡片 AI 润色、鸡尾酒 AI 配图直存 R2、文件管理、AI API / Google OAuth PKCE 配置及完整 RBAC 与系统审计。
- **边缘 API 后端（`apps/api`）**：统一 Cloudflare Workers 服务，同时支撑客户端公开接口（`/api/public/*`）与管理端鉴权接口，底层接入 **D1 + Workers KV + R2**。

---

## 1. Cloudflare 全栈架构（客户端 / 管理端分离）

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                             Cloudflare Edge                                │
│                                                                            │
│  ┌──────────────────────────┐                                              │
│  │  客户端门户 (Pages)       │  GET /api/public/*                          │
│  │  apps/web · lovelounge-web│ ───────────────────┐                        │
│  │  Vue 3 + Three.js (轻量) │                     │                        │
│  └──────────────────────────┘                     ▼                        │
│                                      ┌───────────────────────────────┐     │
│  ┌──────────────────────────┐        │  Cloudflare Workers API       │     │
│  │  管理控制台 (Pages)       │ ─────► │  apps/api · lovelounge-api    │     │
│  │  apps/admin              │  JWT   │  Hono 4 + Zod + Web Crypto    │     │
│  │  Vue 3 + AntD + 3D       │        └──────┬────────┬────────┬──────┘     │
│  └──────────────────────────┘               │        │        │            │
│                                             ▼        ▼        ▼            │
│                                      ┌──────────┐┌────────┐┌──────────┐    │
│                                      │    D1    ││   KV   ││    R2    │    │
│                                      │  主数据库 ││缓存会话││ 对象存储  │    │
│                                      └──────────┘└────────┘└──────────┘    │
└────────────────────────────────────────────────────────────────────────────┘
```

### 技术栈与项目分工

| 应用 | 目录 / 包名 | Cloudflare 项目 | 职责 |
| :--- | :--- | :--- | :--- |
| **客户端门户** | `apps/web` (`@lovelounge/web`) | Pages `lovelounge-web` | 免登录公开门户、3D 爱情星河、恋爱卡片墙、特调酒单、基酒图鉴、SEO 收录（无 AntD/管理代码） |
| **管理控制台** | `apps/admin` (`@lovelounge/admin`) | Pages `lovelounge-admin` | 管理员登录、内容/酒馆/AI/R2/RBAC/系统日志管理（`robots.txt` 禁止搜索引擎收录） |
| **边缘后端** | `apps/api` (`@lovelounge/api`) | Workers `lovelounge-api` | 公开只读+限流点赞接口、PBKDF2+JWT+KV 会话、AES-GCM 密钥加密、R2 代理与原生 OAuth PKCE |
| **共享类型** | `packages/shared` (`@lovelounge/shared`) | — | 客户端、管理端、后端 100% 共享的领域模型与 API 契约 |

---

## 2. 本地开发

```bash
# 1. 安装依赖
npm install

# 2. 初始化本地 D1 数据库与开发密钥
cp apps/api/.dev.vars.example apps/api/.dev.vars
npm run db:migrate:local
npm run db:seed:local

# 3. 分别启动后端、客户端、管理端
npm run dev:api    # http://127.0.0.1:8787  (Workers 本地模拟 D1/KV/R2)
npm run dev:web    # http://localhost:5173  (客户端门户)
npm run dev:admin  # http://localhost:5174  (管理控制台)
```

- 管理端默认账号：`admin` / `admin123`（上线后请立即修改密码）

---

## 3. 测试、构建与部署

```bash
# 全仓库类型检查（shared + api + web + admin）
npm run typecheck

# Workers API 自动化集成测试
npm run test:api

# 构建客户端与管理端
npm run build

# 分别部署到 Cloudflare
npm run deploy:api    # 部署 Workers 后端 (lovelounge-api)
npm run deploy:web    # 部署客户端门户 Pages (lovelounge-web)
npm run deploy:admin  # 部署管理控制台 Pages (lovelounge-admin)
```
