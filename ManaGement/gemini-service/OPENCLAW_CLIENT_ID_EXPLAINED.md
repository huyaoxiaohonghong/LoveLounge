# OpenClaw Client ID配置（临时快速方案）

## 🎯 使用OpenClaw的公开Client ID

如果您想快速开始测试，可以使用OpenClaw项目公开的Client ID，无需自己配置Google Cloud Console。

## ⚙️ 配置步骤

### 1. 更新.env文件

编辑 `gemini-service/.env`：

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Google OAuth2 Configuration（使用OpenClaw的公开Client ID）
GOOGLE_CLIENT_ID=1071006060591-tmhssin2h21lcre235vtolojh4g403ep.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=使用PKCE不需要Secret
OAUTH_REDIRECT_URI=http://localhost:51121/oauth-callback

# Gemini API Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# CORS Configuration
CORS_ORIGIN=http://localhost:5173,http://localhost:8080
```

### 2. 修改后端回调端点

因为OpenClaw的重定向URI是`http://localhost:51121/oauth-callback`，我们需要修改Spring Boot后端：

#### 选项A: 修改端口为51121（推荐）

编辑 `backend/src/main/resources/application.yml`：
```yaml
server:
  port: 51121  # 改为51121
```

并更新回调路径为 `/oauth-callback`

#### 选项B: 添加端口转发

保持后端端口8080，但添加一个转发规则（需要额外配置）

### 3. 实现PKCE流程

需要修改Node.js微服务以支持PKCE。

## ⚠️ 重要说明

### 优点
- ✅ 无需配置Google Cloud Console
- ✅ 立即可用
- ✅ 适合快速测试

### 缺点  
- ⚠️ **依赖OpenClaw项目**：如果他们修改或删除这个Client ID，您的应用会失效
- ⚠️ **重定向URI限制**：必须使用`http://localhost:51121/oauth-callback`
- ⚠️ **不适合生产环境**：应该使用您自己的OAuth凭据

## 🔄 从OpenClaw迁移到自己的Client ID

当您准备好后，建议创建自己的OAuth凭据：

1. 按照 `QUICK_OAUTH_SETUP.md` 创建您自己的Client ID
2. 使用您想要的重定向URI（如`http://localhost:8080/api/gemini/oauth/callback`）
3. 更新`.env`文件使用您自己的凭据
4. 重启服务

## 📝 技术细节：PKCE vs 传统OAuth2

### 传统OAuth2（需要Client Secret）
```
客户端 → 授权服务器（带Client ID）
      ← 授权码（code）
      → 换取token（code + Client Secret）
      ← Access Token
```

### PKCE（不需要Client Secret）
```
客户端生成: code_verifier（随机字符串）
客户端计算: code_challenge = SHA256(code_verifier)

客户端 → 授权服务器（带Client ID + code_challenge）
      ← 授权码（code）
      → 换取token（code + code_verifier）★验证SHA256(code_verifier)==code_challenge
      ← Access Token
```

**关键点**：
- code_verifier只在本地生成，从不通过网络传输到授权服务器
- 授权服务器只看到code_challenge（SHA256哈希）
- 攻击者即使截获code也无法使用，因为不知道code_verifier
- 因此不需要Client Secret

## 🎓 为什么开源项目喜欢用PKCE

1. **无需保密Client Secret**：可以把Client ID直接放在代码中
2. **用户无需配置**：下载即用
3. **同样安全**：PKCE提供了足够的安全保护
4. **适合桌面/移动应用**：这些应用无法安全存储Secret

## 💡 推荐做法

### 测试/开发阶段
- 使用OpenClaw的Client ID（快速开始）

### 生产环境
- **必须**创建您自己的OAuth凭据
- **必须**使用您自己的域名和重定向URI
- 考虑实现PKCE流程（更安全，无需暴露Client Secret）

---

**结论**：OpenClaw可以直接使用是因为他们：
1. 使用了公开的Client ID（允许）
2. 实现了PKCE流程（不需要Client Secret）
3. 在他们的Google Cloud项目中配置了重定向URI

您也可以这样做，但长期来说还是建议使用自己的OAuth凭据。
