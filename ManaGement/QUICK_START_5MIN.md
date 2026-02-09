# 🚀 5分钟快速配置 - LoveLounge OAuth2

## 步骤1: 创建OAuth客户端ID（3分钟）

### 1.1 打开Google Cloud Console
直接访问：https://console.cloud.google.com/apis/credentials

**如果没有项目**：
- 点击顶部项目下拉菜单
- 点击"新建项目"
- 项目名称：`LoveLounge`
- 点击"创建"
- 等待项目创建完成（约10秒）

### 1.2 配置OAuth同意屏幕（首次必须）

点击左侧"OAuth同意屏幕"：

1. **用户类型**：选择"外部" → 点击"创建"

2. **应用信息**（第1步）：
   - 应用名称：`LoveLounge`
   - 用户支持电子邮件：选择您的Gmail
   - 应用首页：留空
   - 应用隐私权政策链接：留空
   - 应用服务条款链接：留空
   - 开发者联系信息：填写您的Gmail
   - 点击"保存并继续"

3. **作用域**（第2步）：
   - 直接点击"保存并继续"（使用默认作用域）

4. **测试用户**（第3步）：
   - 点击"+ 添加用户"
   - 输入您的Gmail地址
   - 点击"添加"
   - 点击"保存并继续"

5. **摘要**（第4步）：
   - 点击"返回控制台"

### 1.3 创建OAuth 2.0客户端ID

返回"凭据"页面：

1. 点击顶部"+ 创建凭据" → "OAuth 2.0客户端ID"

2. **配置OAuth客户端**：
   - 应用类型：选择"**Web应用**"
   - 名称：`LoveLounge OAuth Client`

3. **已获授权的重定向URI**（⚠️ 重要！）：
   - 点击"+ 添加URI"
   - 输入：`http://localhost:8080/api/gemini/oauth/callback`
   - 确保没有多余的空格

4. 点击"创建"

5. **获取Client ID**：
   - 弹出窗口会显示Client ID
   - **复制Client ID**（格式类似：`123456789-abc.apps.googleusercontent.com`）
   - Client Secret可以忽略（PKCE不需要）

---

## 步骤2: 配置.env文件（1分钟）

### 2.1 打开文件
编辑：`g:\LoveLounge\ManaGement\gemini-service\.env`

### 2.2 粘贴Client ID
```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Google OAuth2 Configuration（PKCE模式）
GOOGLE_CLIENT_ID=粘贴您刚才复制的ClientID
GOOGLE_CLIENT_SECRET=随便填写（PKCE模式不使用）
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback

# Gemini API Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# CORS Configuration
CORS_ORIGIN=http://localhost:5173,http://localhost:8080
```

### 2.3 示例（用您的真实值替换）
```env
GOOGLE_CLIENT_ID=123456789-abc123xyz.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=not_used_in_pkce_mode
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback
```

### 2.4 保存文件
按 `Ctrl+S` 保存

---

## 步骤3: 重启Node.js服务（30秒）

### 3.1 停止当前服务
在运行Node.js的终端窗口，按 `Ctrl+C`

### 3.2 重新启动
```bash
cd g:\LoveLounge\ManaGement\gemini-service
npm start
```

### 3.3 验证启动成功
应该看到：
```
🚀 Gemini Service running on http://localhost:3001
📝 Environment: development
```

---

## ✅ 完成！测试授权

### 1. 访问前端
打开浏览器：`http://localhost:5173/system/ai-config`

### 2. 点击授权按钮
点击"使用 Google 账号授权"

### 3. 检查Node.js控制台
应该显示：
```
📋 OAuth配置信息（PKCE模式）:
  CLIENT_ID: 123456789-abc123xyz.apps.googleusercontent.com
  REDIRECT_URI: http://localhost:8080/api/gemini/oauth/callback
  Code Challenge: Vt7qHCIiR3j2wEfW...
  生成的授权URL: https://accounts.google.com/...
```

### 4. 检查授权URL
在前端对话框中，授权URL应该包含：
- ✅ `client_id=您的ClientID`（不再为空）
- ✅ `redirect_uri=http%3A%2F%2Flocalhost%3A8080%2Fapi%2Fgemini%2Foauth%2Fcallback`
- ✅ `code_challenge=随机字符串`
- ✅ `code_challenge_method=S256`

### 5. 进行授权
- 复制授权链接到浏览器
- 使用Gmail登录
- 同意授权
- 复制回调URL
- 粘贴到对话框
- 点击"确认授权"

### 6. 成功！
应该看到："🎉 授权成功！"

---

## 🎯 重点提醒

### ✅ 必须正确的配置
1. **重定向URI** 必须完全一致（包括协议、端口、路径）：
   ```
   http://localhost:8080/api/gemini/oauth/callback
   ```

2. **测试用户** 必须添加您的Gmail地址

3. **Client ID** 必须粘贴完整（包括`.apps.googleusercontent.com`）

### ⚠️ 常见错误

**错误1: "redirect_uri_mismatch"**
- 检查Google Console中的重定向URI是否完全一致

**错误2: "未验证的应用"**
- 这是正常的！点击"高级" → "转至 LoveLounge（不安全）"

**错误3: "client_id仍为空"**
- 确认已保存`.env`文件
- 确认已重启Node.js服务

---

## 📞 需要帮助？

如果遇到问题，请提供：
1. Node.js控制台的完整输出
2. 生成的授权URL
3. 具体的错误信息

---

## 🎉 配置成功后

您的LoveLounge项目将：
- ✅ 使用PKCE安全流程
- ✅ 拥有专属的OAuth配置
- ✅ 不依赖任何第三方
- ✅ 可以安全地公开Client ID

享受OAuth授权带来的便利吧！🚀
