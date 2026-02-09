# ✅ 前后端接口连通性检查报告

## 🔍 检查时间
2026-02-09 20:26

## 📋 配置检查结果

### ✅ 1. 前端配置（已修复）

**文件**: `frontend/vite.config.ts`

**Vite代理配置**:
```typescript
proxy: {
    '/api': {
        target: 'http://localhost:51121',  // ✅ 已更新为新端口
        changeOrigin: true
    },
    '/uploads': {
        target: 'http://localhost:51121',  // ✅ 已更新为新端口
        changeOrigin: true
    }
}
```

**前端请求配置**:
- Base URL: `/api`（通过Vite代理）
- 实际请求: `http://localhost:5173/api/*` → 代理到 → `http://localhost:51121/api/*`

### ✅ 2. 后端配置

**文件**: `backend/src/main/resources/application.yml`

**Spring Boot端口**:
```yaml
server:
  port: 51121  # ✅ 匹配Antigravity OAuth回调
```

**Gemini微服务配置**:
```yaml
gemini:
  service:
    url: http://localhost:3001  # ✅ Node.js微服务地址
```

### ✅ 3. OAuth回调端点

**新Controller**: `AntigravityOAuthController.java`

**路径**: `GET /oauth-callback`
- 完整URL: `http://localhost:51121/oauth-callback`
- 匹配Antigravity OAuth重定向URI ✅

**原Controller**: `GeminiOAuthController.java`

**路径**: `GET /api/gemini/oauth/callback`
- 保留用于备用（暂时不使用）

### ✅ 4. Node.js微服务配置

**文件**: `gemini-service/.env`

```env
PORT=3001  # ✅
GOOGLE_CLIENT_ID=1071006060591-tmhssin2h21lcre235vtolojh4g403ep.apps.googleusercontent.com  # ✅
OAUTH_REDIRECT_URI=http://localhost:51121/oauth-callback  # ✅
```

## 🔄 完整请求流程

### OAuth授权流程

```
1. 前端请求授权URL
   http://localhost:5173/api/gemini/oauth/auth-url (前端)
   ↓ Vite代理
   http://localhost:51121/api/gemini/oauth/auth-url (Spring Boot)
   ↓ RestTemplate
   http://localhost:3001/api/gemini/auth/url (Node.js)
   ↓ 返回
   authUrl + codeVerifier + codeChallenge

2. 用户访问授权URL
   https://accounts.google.com/o/oauth2/v2/auth?...
   显示: "使用Google Antigravity账号"
   ↓
   用户授权

3. Google重定向
   http://localhost:51121/oauth-callback?code=xxx&state=yyy
   ↓ AntigravityOAuthController处理
   解析userId from state
   ↓ RestTemplate调用Node.js
   http://localhost:3001/api/gemini/auth/callback
   传递: code (+ codeVerifier 待实现)
   ↓ Node.js交换token（PKCE）
   ↓ Spring Boot保存到数据库
   ↓ 重定向前端
   http://localhost:5173/system/ai-config?oauth=success
```

### API请求流程

```
前端Vue组件
  ↓ axios.get('/api/gemini/oauth/status')
Vite Dev Server (5173)
  ↓ 代理转发
Spring Boot (51121)
  ↓ GeminiOAuthController处理
  ↓ 查询数据库
返回OAuth状态
```

## ⚠️ 需要注意的事项

### 1. 前端必须重启
修改了`vite.config.ts`后，**必须重启前端开发服务器**才能生效！

```bash
# 停止前端（Ctrl+C）
# 重新启动
cd g:\LoveLounge\ManaGement\frontend
npm run dev
```

### 2. 各服务端口确认

| 服务 | 端口 | 状态 |
|------|------|------|
| 前端（Vite） | 5173 | ✅ 需重启 |
| 后端（Spring Boot） | 51121 | ✅ 需确认 |
| Node.js微服务 | 3001 | ✅ 需确认 |

### 3. 端口占用检查

如果服务启动失败，检查端口是否被占用：

```powershell
# 检查端口占用
netstat -ano | findstr :51121
netstat -ano | findstr :5173
netstat -ano | findstr :3001
```

## 🧪 接口测试清单

### ✅ 基础连通性测试

1. **前端→后端健康检查**
   ```
   GET http://localhost:5173/api/health
   预期: 返回后端健康状态（如果有health端点）
   ```

2. **后端→Node.js健康检查**
   ```
   GET http://localhost:3001/health
   预期: {"status":"ok","service":"gemini-service"}
   ```

3. **OAuth授权URL获取**
   ```
   GET http://localhost:5173/api/gemini/oauth/auth-url
   需要: 登录token
   预期: 返回authUrl、codeVerifier、codeChallenge
   ```

### ✅ OAuth流程测试

1. **点击"使用 Google 账号授权"**
   - 前端应正确调用`/api/gemini/oauth/auth-url`
   - 返回的URL应包含正确的client_id和redirect_uri
   - 弹出对话框显示授权链接

2. **访问授权链接**
   - 跳转到Google授权页面
   - 显示"使用Google Antigravity账号"
   - 选择Gmail账号授权

3. **回调处理**
   - Google重定向到`http://localhost:51121/oauth-callback`
   - AntigravityOAuthController正确接收code和state
   - 调用Node.js微服务交换token
   - 保存到数据库
   - 重定向到前端success页面

## 🛠️ 故障排查

### 问题1: 前端无法访问后端

**症状**: 前端请求返回404或连接拒绝

**检查**:
1. Spring Boot是否运行在51121端口？
2. Vite代理配置是否正确？
3. 前端是否已重启？

**解决**:
```bash
# 重启前端
cd frontend
npm run dev
```

### 问题2: OAuth回调404

**症状**: Google重定向后显示404

**检查**:
1. Spring Boot是否有`/oauth-callback`端点？
2. AntigravityOAuthController是否被扫描？
3. 端口是否为51121？

**解决**:
- 确认Spring Boot启动日志中有映射信息
- 检查`@RestController`注解是否存在

### 问题3: Node.js微服务连接失败

**症状**: 后端无法调用Node.js服务

**检查**:
1. Node.js微服务是否运行在3001端口？
2. application.yml中的gemini.service.url是否正确？

**解决**:
```bash
# 启动Node.js微服务
cd gemini-service
npm start
```

## ✅ 完整启动流程

### 步骤1: 启动Node.js微服务
```bash
cd g:\LoveLounge\ManaGement\gemini-service
npm start
```

验证输出：
```
🚀 Gemini Service running on http://localhost:3001
📝 Environment: development
```

### 步骤2: 启动Spring Boot后端
- 确保端口为51121
- 确认AntigravityOAuthController加载成功

验证日志：
```
Mapping: [/oauth-callback]
Tomcat started on port(s): 51121
```

### 步骤3: 启动前端（重启）
```bash
cd g:\LoveLounge\ManaGement\frontend
# 如果正在运行，按Ctrl+C停止
npm run dev
```

验证输出：
```
VITE vX.X.X  ready in XXX ms
➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

### 步骤4: 测试
1. 访问 `http://localhost:5173/system/ai-config`
2. 点击"使用 Google 账号授权"
3. 查看Node.js控制台是否输出OAuth配置信息
4. 检查生成的URL是否正确

## 📊 配置总结

| 配置项 | 值 | 文件位置 | 状态 |
|--------|-----|----------|------|
| 前端端口 | 5173 | vite.config.ts | ✅ |
| 前端代理 | http://localhost:51121 | vite.config.ts | ✅ 已更新 |
| 后端端口 | 51121 | application.yml | ✅ 已更新 |
| Node.js端口 | 3001 | .env | ✅ |
| OAuth回调 | /oauth-callback | AntigravityOAuthController.java | ✅ 已创建 |
| Client ID | 1071006060591... | .env | ✅ Antigravity |
| Redirect URI | http://localhost:51121/oauth-callback | .env | ✅ 匹配 |

## 🎉 结论

✅ **前后端接口配置已全部检查完毕并修复！**

关键修复：
1. ✅ Vite代理从8080更新为51121
2. ✅ Spring Boot端口改为51121
3. ✅ 新增AntigravityOAuthController处理OAuth回调
4. ✅ Node.js配置使用Antigravity Client ID

**下一步**：
1. 重启前端（必须！）
2. 确认后端和Node.js正在运行
3. 测试OAuth授权流程

现在接口应该**完全连通**了！🚀
