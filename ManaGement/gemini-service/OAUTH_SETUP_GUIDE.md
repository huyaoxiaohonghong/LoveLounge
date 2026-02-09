# 🔐 Google OAuth2 配置指南

## 问题：Missing required parameter: client_id

**原因：** Node.js微服务缺少Google OAuth2凭据配置

**解决方案：** 需要在`.env`文件中配置Google OAuth2的`GOOGLE_CLIENT_ID`和`GOOGLE_CLIENT_SECRET`

---

## 📋 配置步骤

### 步骤 1：获取Google OAuth2凭据

1. **访问Google Cloud Console**
   - 打开：https://console.cloud.google.com/apis/credentials
   - 如果还没有项目，先创建一个新项目

2. **创建OAuth 2.0客户端ID**
   - 点击 "创建凭据" → "OAuth 2.0 客户端 ID"
   - 如果需要，先配置OAuth同意屏幕
   
3. **配置OAuth同意屏幕**（如果是首次配置）
   - 用户类型：选择"外部"（测试用）
   - 应用名称：填写您的应用名称（如：LoveLonge）
   - 用户支持电子邮件：填写您的邮箱
   - 授权域：可以留空（测试时）
   - 开发者联系信息：填写您的邮箱
   - 点击"保存并继续"
   
4. **配置作用域**（第二步）
   - 点击"添加或移除作用域"
   - 添加以下作用域（对于Gemini API）：
     - `https://www.googleapis.com/auth/userinfo.email`
     - `https://www.googleapis.com/auth/userinfo.profile`
     - `https://www.googleapis.com/auth/generative-language`（Gemini API）
   - 点击"保存并继续"

5. **测试用户**（第三步）
   - 添加您自己的Gmail地址作为测试用户
   - 点击"保存并继续"

6. **创建OAuth客户端ID**
   - 应用类型：选择 "Web应用"
   - 名称：填写应用名称（如：LoveLonge Backend）
   - **已获授权的重定向URI**（重要！）：
     ```
     http://localhost:8080/api/gemini/oauth/callback
     ```
   - 点击"创建"

7. **获取凭据**
   - 创建成功后会弹出窗口显示：
     - **客户端ID**（Client ID）
     - **客户端密钥**（Client Secret）
   - 复制这两个值（也可以稍后在凭据页面查看）

### 步骤 2：配置.env文件

1. **编辑 `gemini-service/.env` 文件**
   
2. **替换配置值：**
   ```env
   # Google OAuth2 Configuration
   GOOGLE_CLIENT_ID=你的客户端ID（类似：xxxxx.apps.googleusercontent.com）
   GOOGLE_CLIENT_SECRET=你的客户端密钥
   OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback
   ```

3. **示例（请用您自己的值替换）：**
   ```env
   GOOGLE_CLIENT_ID=1071006060591-abc123xyz.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-abcdefghijklmnopqrstuvwx
   OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback
   ```

### 步骤 3：重启Node.js微服务

配置完成后，需要重启微服务以加载新的环境变量：

```bash
cd g:\LoveLounge\ManaGement\gemini-service

# 停止当前运行的服务（如果在运行）
# 然后重新启动

npm start
```

### 步骤 4：验证配置

重启后，在浏览器中访问前端AI配置页面，点击"绑定Google账号"，应该能够成功跳转到Google授权页面。

---

## 🔍 常见问题

### Q1: 找不到客户端ID和密钥？
**A:** 在Google Cloud Console → API和服务 → 凭据页面，找到您创建的OAuth 2.0客户端ID，点击编辑图标即可查看。

### Q2: 授权后出现"redirect_uri_mismatch"错误？
**A:** 检查Google Cloud Console中配置的重定向URI是否与`.env`中的`OAUTH_REDIRECT_URI`完全一致：
```
http://localhost:8080/api/gemini/oauth/callback
```

### Q3: 仍然显示"Missing client_id"？
**A:** 
1. 确认`.env`文件在正确的位置：`gemini-service/.env`
2. 确认已重启Node.js微服务
3. 检查微服务启动日志，确认环境变量已加载

### Q4: 需要Gemini API Key吗？
**A:** 如果使用的是Gemini CLI OAuth认证方式，不需要单独的API Key。`GEMINI_API_KEY`可以留空或设置为`your_gemini_api_key_here`。

---

## 📝 完整的.env配置示例

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Google OAuth2 Configuration
GOOGLE_CLIENT_ID=1071006060591-abc123xyz456.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abc123xyz456def789
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback

# Gemini API Configuration (OAuth方式可以留空)
GEMINI_API_KEY=your_gemini_api_key_here

# CORS Configuration
CORS_ORIGIN=http://localhost:5173,http://localhost:8080
```

---

## ✅ 配置完成检查清单

- [ ] 已在Google Cloud Console创建OAuth 2.0客户端ID
- [ ] 已配置OAuth同意屏幕
- [ ] 已添加测试用户（您的Gmail地址）
- [ ] 已设置正确的重定向URI：`http://localhost:8080/api/gemini/oauth/callback`
- [ ] 已复制Client ID和Client Secret
- [ ] 已在`.env`文件中填写正确的凭据
- [ ] 已重启Node.js微服务
- [ ] 前端可以成功跳转到Google授权页面

完成这些步骤后，OAuth授权流程应该能够正常工作！🎉
