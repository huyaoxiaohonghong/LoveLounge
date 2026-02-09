# 🔍 OAuth链接生成错误诊断

## 问题现象

生成的OAuth授权链接不正确，redirect_uri指向了错误的地址：
```
错误的: http://localhost:51121/oauth-callback
正确的: http://localhost:8080/api/gemini/oauth/callback
```

## 🎯 根本原因

`.env`文件中的Google OAuth2凭据配置为占位符，未填写真实值：

```env
# 当前配置（错误）
GOOGLE_CLIENT_ID=your_google_client_id_here  ❌
GOOGLE_CLIENT_SECRET=your_google_client_secret_here  ❌
```

## ✅ 解决方案

### 方案1: 使用自己的Google OAuth2凭据（推荐）

#### 步骤1: 获取Google OAuth2凭据

1. 访问 **Google Cloud Console**: https://console.cloud.google.com/apis/credentials

2. 创建新项目或选择现有项目

3. 配置OAuth同意屏幕：
   - 用户类型：外部
   - 应用名称：LoveLonge（或您的应用名称）
   - 用户支持电子邮件：您的Gmail
   - 添加测试用户：您的Gmail地址

4. 创建OAuth 2.0客户端ID：
   - 应用类型：Web应用
   - 名称：LoveLonge Backend
   - **已获授权的重定向URI**（重要！）：
     ```
     http://localhost:8080/api/gemini/oauth/callback
     ```

5. 获取凭据：
   - 创建成功后会显示Client ID和Client Secret
   - 复制这两个值

#### 步骤2: 配置.env文件

编辑 `gemini-service/.env` 文件：

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Google OAuth2 Configuration
GOOGLE_CLIENT_ID=你的ClientID（格式：xxxxx-yyy.apps.googleusercontent.com）
GOOGLE_CLIENT_SECRET=你的ClientSecret（格式：GOCSPX-xxxxx）
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback

# Gemini API Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# CORS Configuration
CORS_ORIGIN=http://localhost:5173,http://localhost:8080
```

**示例（请替换为您自己的值）：**
```env
GOOGLE_CLIENT_ID=123456789-abc123xyz.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-AbCdEfGhIjKlMnOpQrStUvWx
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback
```

#### 步骤3: 重启Node.js微服务

```bash
# 停止当前运行的Node.js服务
# 然后重新启动

cd g:\LoveLounge\ManaGement\gemini-service
npm start
```

#### 步骤4: 验证配置

重新访问前端AI配置页面，点击"使用 Google 账号授权"。

Node.js服务的控制台会输出：
```
📋 OAuth配置信息:
  CLIENT_ID: 你的ClientID
  REDIRECT_URI: http://localhost:8080/api/gemini/oauth/callback
  生成的授权URL: https://accounts.google.com/o/oauth2/v2/auth?...
```

检查生成的URL中的`redirect_uri`参数是否正确。

### 方案2: 临时测试（不推荐）

如果只是想快速测试，可以临时使用示例中的Client ID，但是：

⚠️ **警告**：
- 这个Client ID可能属于他人
- 无法保证其可用性和安全性  
- **强烈建议创建您自己的OAuth凭据**

## 🔧 调试步骤

### 1. 检查环境变量是否加载

启动Node.js服务时，查看控制台输出是否包含OAuth配置信息。

### 2. 测试/health端点

```bash
curl http://localhost:3001/health
```

应该返回:
```json
{
  "status": "ok",
  "service": "gemini-service",
  "timestamp": "..."
}
```

### 3. 测试/auth/url端点

```bash
curl http://localhost:3001/api/gemini/auth/url
```

应该返回包含authUrl的JSON，并在Node.js控制台看到配置信息。

### 4. 检查生成的授权URL

正确的授权URL应该包含：
- `client_id=你的ClientID`
- `redirect_uri=http%3A%2F%2Flocalhost%3A8080%2Fapi%2Fgemini%2Foauth%2Fcallback`（URL编码后的）

## 📋 检查清单

- [ ] 已在Google Cloud Console创建OAuth 2.0客户端ID
- [ ] 重定向URI配置为：`http://localhost:8080/api/gemini/oauth/callback`
- [ ] 已复制Client ID和Client Secret
- [ ] 已在`.env`文件中填写真实的凭据
- [ ] 已重启Node.js微服务
- [ ] 控制台输出显示正确的配置信息
- [ ] 生成的授权URL包含正确的redirect_uri

## ❓ 常见问题

### Q: 为什么会出现"Google Antigravity OAuth"？

A: 这可能是因为：
1. `.env`文件未正确加载
2. 使用了默认的或错误的OAuth配置
3. 环境变量被其他配置覆盖

### Q: 如何确认.env文件被正确加载？

A: 
1. 检查Node.js服务是否在`gemini-service`目录启动
2. 确认`.env`文件在`gemini-service`目录下（不是子目录）
3. 查看控制台的调试日志输出

### Q: redirect_uri不匹配怎么办？

A: 确保以下三处的URI完全一致：
1. Google Cloud Console中的重定向URI
2. `.env`文件中的`OAUTH_REDIRECT_URI`
3. 生成的授权URL中的`redirect_uri`参数

### Q: 还是不行怎么办？

A: 请提供以下信息：
1. Node.js服务的完整控制台输出
2. 生成的授权URL
3. `.env`文件的内容（隐去敏感信息）

## 📖 相关文档

- Google Cloud Console: https://console.cloud.google.com/apis/credentials
- Google OAuth2文档: https://developers.google.com/identity/protocols/oauth2
- 完整配置指南: `gemini-service/OAUTH_SETUP_GUIDE.md`
