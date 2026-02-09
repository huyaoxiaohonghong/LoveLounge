# 🔐 PKCE Implementation for LoveLounge

## ✅ 已完成的实现

### 1. PKCE辅助工具（Node.js微服务）

**文件**: `gemini-service/src/utils/pkce.js`

✅ 实现了以下功能：
- `generateCodeVerifier()` - 生成随机的code_verifier
- `generateCodeChallenge(codeVerifier)` - 计算code_challenge
- `generatePKCEPair()` - 同时生成verifier和challenge
- `verifyPKCE()` - 验证verifier和challenge是否匹配

### 2. OAuth配置更新

**文件**: `gemini-service/src/config/oauth.js`

✅ `generateAuthUrl`函数现在支持：
- 接受`codeChallenge`参数
- 自动添加`code_challenge`和`code_challenge_method=S256`到授权URL

### 3. 授权URL端点更新

**文件**: `gemini-service/src/routes/auth.js`

✅ `GET /api/gemini/auth/url`现在：
- 自动生成PKCE pair
- 在授权URL中包含code_challenge
- 返回codeVerifier供后续使用

**响应示例**：
```json
{
  "success": true,
  "authUrl": "https://accounts.google.com/o/oauth2/v2/auth?code_challenge=...",
  "redirectUri": "http://localhost:8080/api/gemini/oauth/callback",
  "codeVerifier": "xxx",  // 需要保存
  "codeChallenge": "yyy"   // 仅供调试
}
```

### 4. 前端更新

**文件**: `frontend/src/views/system/ai-config/index.vue`

✅ 已完成：
- 保存从后端返回的`codeVerifier`
- 添加调试日志输出PKCE信息

## 🔨 待完成的步骤

### Step 1: 更新handleCallback API

需要修改handleCallback以接受codeVerifier参数。

**前端修改**（`index.vue`）：
```typescript
// 在onOk中
await geminiAPI.handleCallback({
  code,
  codeVerifier  // 添加这个参数
})
```

**API修改**（`frontend/src/api/gemini.ts`）：
```typescript
export function handleCallback(data: { 
  code: string
  codeVerifier?: string  // 添加可选参数
}) {
  return request.post('/gemini/oauth/callback', data)
}
```

### Step2: 更新Spring Boot后端

**后端修改**（`GeminiOAuthService.java`）：
```java
public void handleCallback(Long userId, String code, String codeVerifier) {
    // 调用Node.js微服务时传入codeVerifier
    Map<String, String> request = new HashMap<>();
    request.put("code", code);
    if (codeVerifier != null) {
        request.put("codeVerifier", codeVerifier);
    }
    // ... rest of the code
}
```

### Step 3: 更新Node.js callback端点

**Node.js修改**（`gemini-service/src/routes/auth.js`）：
```javascript
router.post('/callback', async (req, res) => {
    const { code, codeVerifier } = req.body;
    
    // 如果提供了codeVerifier，使用PKCE流程
    if (codeVerifier) {
        // 需要将codeVerifier传递给OAuth2Client
        // google-auth-library的getToken方法支持code_verifier参数
        const { tokens } = await oauth2Client.getToken({
            code,
            code_verifier: codeVerifier
        });
    } else {
        // 传统流程（使用Client Secret）
        const tokens = await getTokenFromCode(code);
    }
    // ... rest of the code
});
```

## 📋 配置:  创建LoveLounge专属的Client ID

### 1. Google Cloud Console配置

访问：https://console.cloud.google.com/apis/credentials

#### 创建OAuth客户端ID时：

**重要设置**：
- 应用类型：**Web应用**
- 名称：`LoveLonge OAuth Client`
- 重定向URI：`http://localhost:8080/api/gemini/oauth/callback`

**不要添加Client Secret！**
- 在创建时，您仍会获得Client Secret
- 但我们不会在代码中使用它

### 2. 更新.env文件

```env
# Google OAuth2 Configuration（PKCE模式）
GOOGLE_CLIENT_ID=你的ClientID.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=不使用（但环境变量仍需设置）
OAUTH_REDIRECT_URI=http://localhost:8080/api/gemini/oauth/callback
```

⚠️ **注意**：即使使用PKCE，仍需要设置`GOOGLE_CLIENT_SECRET`环境变量（google-auth-library要求），但它不会被用于token交换。

## 🔄 完整的PKCE流程

### 流程图：

```
1. 前端请求授权 → Spring Boot → Node.js
   ← codeVerifier + authUrl ← codeChallenge

2. 用户点击授权链接
   authUrl包含：client_id + redirect_uri + code_challenge

3. Google授权页面
   用户登录并授权

4. Google重定向
   → http://localhost:8080/api/gemini/oauth/callback?code=xxx&state=yyy

5. 前端粘贴回调URL
   提取code → Spring Boot → Node.js
   同时传递：code + codeVerifier

6. Node.js交换Token
   发送到Google：code + codeVerifier (而不是Client Secret)
   Google验证：SHA256(codeVerifier) == code_challenge
   ← Access Token + Refresh Token

7. Token保存
   Node.js → Spring Boot → 数据库
```

## ✅ PKCE的优势

1. **无需保护Client Secret**
   - Client ID可以公开在代码中
   - codeVerifier每次都不同，且只在本地生成

2. **同样安全**
   - PKCE提供足够的安全保护
   - Google官方推荐的方式

3. **适合开源项目**
   - 用户无需配置secret
   - 降低了配置门槛

4. **灵活性**
   - 支持移动APP、桌面应用
   - 不依赖服务器端保密

## 🔍 调试和验证

### 检查授权URL

正确的PKCE授权URL应该包含：
```
https://accounts.google.com/o/oauth2/v2/auth?
  client_id=你的ClientID
  &redirect_uri=http%3A%2F%2Flocalhost%3A8080%2Fapi%2Fgemini%2Foauth%2Fcallback
  &code_challenge=随机字符串
  &code_challenge_method=S256
  &scope=...
  &access_type=offline
  &prompt=consent
```

### Node.js控制台输出

```
📋 OAuth配置信息（PKCE模式）:
  CLIENT_ID: 你的ClientID.apps.googleusercontent.com
  REDIRECT_URI: http://localhost:8080/api/gemini/oauth/callback
  Code Challenge: AbCdEfGhIjKlMnOpQr...
  生成的授权URL: https://accounts.google.com/...
```

### 前端控制台输出

```javascript
🔐 PKCE模式: {
  authUrl: "https://accounts.google.com/o/oauth2/v2/auth?code_challenge=...",
  codeVerifier: "随机字符串前20个字符...",
  codeChallenge: "SHA256哈希前20个字符..."
}
```

## 📚 参考文档

- **RFC 7636** - PKCE规范: https://tools.ietf.org/html/rfc7636
- **Google OAuth2文档**: https://developers.google.com/identity/protocols/oauth2/native-app#create-code-verifier
- **google-auth-library文档**: https://github.com/googleapis/google-auth-library-nodejs

## 🎉 总结

PKCE实现后，LoveLounge项目将：
- ✅ 不再需要保护Client Secret
- ✅ 可以安全地将Client ID公开在代码中
- ✅ 提供与传统OAuth2相同的安全级别
- ✅ 降低配置门槛，提升用户体验
