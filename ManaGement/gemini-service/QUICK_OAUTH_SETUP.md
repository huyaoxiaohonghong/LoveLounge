# 🚀 快速配置Google OAuth2凭据

## 📋 步骤1: 创建Google Cloud项目和OAuth凭据

### 1. 访问Google Cloud Console
打开浏览器，访问：
```
https://console.cloud.google.com/apis/credentials
```

### 2. 创建或选择项目
- 如果没有项目，点击"创建项目"
- 项目名称：`LoveLonge`（或任意名称）
- 点击"创建"

### 3. 配置OAuth同意屏幕（首次配置需要）

点击左侧"OAuth同意屏幕"：

**基本信息：**
- 用户类型：选择"外部"
- 点击"创建"

**应用信息：**
- 应用名称：`LoveLonge` 或您的应用名称
- 用户支持电子邮件：选择您的Gmail邮箱
- 应用首页：可以留空或填写 `http://localhost:5173`
- 应用隐私权政策链接：可以留空（测试阶段）
- 应用服务条款链接：可以留空（测试阶段）
- 授权网域：留空
- 开发者联系信息：填写您的Gmail邮箱

点击"保存并继续"

**作用域（第2步）：**
- 点击"添加或移除作用域"
- 搜索并添加以下作用域：
  - `userinfo.email`
  - `userinfo.profile`
  - `cloud-platform`（用于访问Gemini API）
- 点击"更新"
- 点击"保存并继续"

**测试用户（第3步）：**
- 点击"添加用户"
- 输入您的Gmail地址（例如：`xiaoliangliang1030@gmail.com`）
- 点击"添加"
- 点击"保存并继续"

**摘要（第4步）：**
- 检查信息
- 点击"返回控制台"

### 4. 创建OAuth 2.0客户端ID

返回"凭据"页面，点击顶部"+ 创建凭据" → "OAuth 2.0客户端ID"

**配置OAuth客户端：**
- 应用类型：选择"**Web应用**"
- 名称：`LoveLonge Backend`

**已获授权的重定向URI（最重要！）：**
点击"+ 添加URI"，输入：
```
http://localhost:8080/api/gemini/oauth/callback
```

⚠️ **注意**：这个URI必须完全准确，包括：
- 协议：`http://`（本地开发）
- 域名和端口：`localhost:8080`
- 路径：`/api/gemini/oauth/callback`

点击"创建"

### 5. 获取凭据

创建成功后会弹出窗口显示：
- **客户端ID**（Client ID）：格式类似 `123456789-abc123.apps.googleusercontent.com`
- **客户端密钥**（Client Secret）：格式类似 `GOCSPX-xxxxxx`

**重要**：
- ✅ 复制这两个值（也可以稍后在凭据列表中查看）
- ✅ 点击"下载JSON"保存（可选，备份用）

---

## 📋 步骤2: 配置.env文件

### 1. 编辑配置文件

打开文件：`g:\LoveLounge\ManaGement\gemini-service\.env`

### 2. 替换OAuth凭据

将以下两行：
```env
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
```

替换为您刚才获取的真实值：
```env
GOOGLE_CLIENT_ID=你的ClientID（粘贴在这里）
GOOGLE_CLIENT_SECRET=你的ClientSecret（粘贴在这里）
```

### 3. 完整的.env示例

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Google OAuth2 Configuration
GOOGLE_CLIENT_ID=123456789-abc123xyz456.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-AbCdEfGhIjKlMnOp
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback

# Gemini API Configuration  
GEMINI_API_KEY=your_gemini_api_key_here

# CORS Configuration
CORS_ORIGIN=http://localhost:5173,http://localhost:8080
```

⚠️ **注意**：请用您自己的真实值替换示例中的ID和Secret！

### 4. 保存文件

按 `Ctrl+S` 保存文件

---

## 📋 步骤3: 重启Node.js服务

### 1. 停止当前服务
在运行Node.js服务的终端窗口，按 `Ctrl+C` 停止服务

### 2. 重新启动服务
```bash
cd g:\LoveLounge\ManaGement\gemini-service
npm start
```

### 3. 检查启动日志

应该看到：
```
🚀 Gemini Service running on http://localhost:3001
📝 Environment: development
```

---

## 📋 步骤4: 测试OAuth授权

### 1. 刷新前端页面
打开浏览器，访问：`http://localhost:5173/system/ai-config`

### 2. 点击"使用 Google 账号授权"

### 3. 检查授权URL

在弹出的对话框中，检查授权链接是否包含：
- ✅ `client_id=你的ClientID`（不再为空）
- ✅ `redirect_uri=http%3A%2F%2Flocalhost%3A8080%2Fapi%2Fgemini%2Foauth%2Fcallback`

### 4. 复制链接并授权

- 复制授权链接到浏览器
- 使用您的Google账号登录
- 同意授权
- 复制回调URL并粘贴回对话框
- 点击"确认授权"

### 5. 验证成功

如果一切正常，您应该看到：
- ✅ "🎉 授权成功！"提示
- ✅ 显示您的邮箱和用户名
- ✅ 加载可用的Gemini模型列表

---

## ✅ 验证检查清单

完成以上步骤后，请确认：

- [ ] 已在Google Cloud Console创建项目
- [ ] 已配置OAuth同意屏幕
- [ ] 已添加测试用户（您的Gmail）
- [ ] 已创建OAuth 2.0客户端ID
- [ ] 重定向URI为：`http://localhost:8080/api/gemini/oauth/callback`
- [ ] 已复制Client ID 和 Client Secret
- [ ] 已在`.env`文件中填写真实凭据
- [ ] 已重启Node.js服务
- [ ] 控制台显示CLIENT_ID不再是`your_google_client_id_here`
- [ ] 生成的授权URL包含正确的client_id和redirect_uri

---

## ❓ 常见问题

### Q: 找不到客户端ID在哪里？
**A**: Google Cloud Console → API和服务 → 凭据页面，在"OAuth 2.0客户端ID"列表中找到您创建的凭据，点击名称即可查看详情。

### Q: Client ID的格式是什么？
**A**: 
- Client ID: `数字-随机字符.apps.googleusercontent.com`
- Client Secret: `GOCSPX-随机字符`

### Q: 授权时提示"未验证的应用"？
**A**: 这是正常的，因为应用还在测试模式。点击"高级" → "转至 LoveLonge（不安全）"继续。

### Q: 授权后重定向出错？
**A**: 检查以下三处的URI是否完全一致：
1. Google Cloud Console中的重定向URI
2. `.env`文件中的`OAUTH_REDIRECT_URI`
3. Spring Boot后端的回调端点路径

### Q: 还是显示client_id为空？
**A**: 
1. 确认`.env`文件已保存
2. 确认已重启Node.js服务（仅重新加载页面不够）
3. 检查`.env`文件是否在`gemini-service`目录的根目录下

---

## 🎉 完成！

配置完成后，您就可以使用Google OAuth2授权访问Gemini API了！

如果遇到任何问题，请提供：
1. Node.js服务的控制台输出
2. `.env`文件的内容（隐藏敏感信息）
3. 具体的错误信息
