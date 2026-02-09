# 🔧 PKCE Code Verifier修复方案

## 问题诊断

### 错误信息
```
GaxiosError: invalid_client
error: 'invalid_client'
error_description: 'Unauthorized'
status: 401
```

### 根本原因

在PKCE流程中，交换authorization code获取token时，**必须提供code_verifier**。

当前问题：
1. ✅ 生成授权URL时正确生成了`code_challenge`和`code_verifier`
2. ✅ 前端正确接收了`codeVerifier`
3. ❌ **前端调用callback时没有传递`codeVerifier`**
4. ❌ **Node.js接收callback时也不接受`codeVerifier`参数**

## ✅ 已完成的修复（Node.js）

### 1. 修改`oauth.js`的`getTokenFromCode`函数

```javascript
// 通过授权码获取Token（支持PKCE）
export async function getTokenFromCode(code, codeVerifier = null) {
    const client = getOAuth2Client();
    
    const options = { code };
    
    // 如果提供了code_verifier，使用PKCE流程
    if (codeVerifier) {
        options.codeVerifier = codeVerifier;
        console.log('🔐 使用PKCE验证器交换token');
    }
    
    const { tokens } = await client.getToken(options);
    return tokens;
}
```

### 2. 修改`auth.js`的POST `/callback`路由

```javascript
router.post('/callback', async (req, res) => {
    try {
        const { code, codeVerifier } = req.body;  // ✅ 接收codeVerifier

        if (!code) {
            return res.status(400).json({
                success: false,
                error: '缺少授权码'
            });
        }

        console.log('📥 收到授权码回调:', {
            code: code.substring(0, 10) + '...',
            hasVerifier: !!codeVerifier  // ✅ 记录是否有verifier
        });

        // 获取Token（PKCE模式）
        const tokens = await getTokenFromCode(code, codeVerifier);  // ✅ 传递verifier
        // ...
    }
});
```

## 🔄 仍需修复的部分

###  1️⃣ 前端：保存并传递codeVerifier

#### 修改 `frontend/src/views/system/ai-config/index.vue`

当前代码：
```typescript
const handleGoogleAuth = async () => {
  // ...
  const codeVerifier = urlData.codeVerifier  // ✅ 已接收
  // 但没有保存！❌
}

const handleConfirmAuth = async () => {
  // ...
  await geminiAPI.handleCallback({ code })  // ❌ 没有传递codeVerifier
}
```

**需要修改**：

```typescript
// 在data中添加
const codeVerifier = ref<string>('')

const handleGoogleAuth = async () => {
  authLoading.value = true
  try {
    const urlRes = await geminiAPI.getAuthUrl()
    const urlData = (urlRes as any).data || urlRes
    const authUrl = urlData.authUrl
    
    // ✅ 保存codeVerifier
    codeVerifier.value = urlData.codeVerifier
    
    // ...显示对话框
  }
}

const handleConfirmAuth = async () => {
  confirmLoading.value = true
  try {
    // 从回调URL中提取code
    const code = extractCodeFromCallbackUrl(callbackUrl.value)
    
    if (!code) {
      message.error('无效的回调URL')
      return
    }

    // ✅ 传递codeVerifier
    const res = await geminiAPI.handleCallback({ 
      code,
      codeVerifier: codeVerifier.value  // ✅ 添加这个
    })
    
    // ...
  }
}
```

### 2️⃣ 前端API：更新接口定义

#### 修改 `frontend/src/api/gemini.ts`

当前：
```typescript
export function handleCallback(data: { code: string }) {
    return request.post('/gemini/oauth/callback', data)
}
```

修改为：
```typescript
export function handleCallback(data: { code: string; codeVerifier?: string }) {
    return request.post('/gemini/oauth/callback', data)
}
```

### 3️⃣ Spring Boot：更新DTO和Service

#### 修改 `backend/src/main/java/com/lovelonge/dto/GeminiOAuthCallbackDTO.java`

```java
@Data
public class GeminiOAuthCallbackDTO {
    /** 授权码 */
    private String code;
    
    /** PKCE验证器 */
    private String codeVerifier;  // ✅ 添加这个字段
}
```

#### 修改 `backend/src/main/java/com/lovelonge/controller/GeminiOAuthController.java`

```java
@PostMapping("/callback")
@PreAuthorize("@ss.hasPermission('system:config:edit')")
public Result<Void> handleManualCallback(
        @AuthenticationPrincipal LoginUser loginUser,
        @RequestBody GeminiOAuthCallbackDTO dto) {
    try {
        // ...
        // 传递codeVerifier
        geminiOAuthService.handleCallback(loginUser.getUserId(), dto.getCode(), dto.getCodeVerifier());
        // ...
    }
}
```

#### 修改 `backend/src/main/java/com/lovelonge/service/GeminiOAuthService.java`

```java
public void handleCallback(Long userId, String code, String codeVerifier) {  // ✅ 添加codeVerifier参数
    try {
        // 1. 调用Node.js微服务换取Token
        String url = geminiServiceUrl + "/api/gemini/auth/callback";
        Map<String, String> request = new HashMap<>();
        request.put("code", code);
        
        // ✅ 添加codeVerifier
        if (codeVerifier != null && !codeVerifier.isEmpty()) {
            request.put("codeVerifier", codeVerifier);
        }

        ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);
        // ... 其余代码
    }
}
```

## 🔄 完整的PKCE流程

修复后的完整流程：

```
1. 前端请求授权URL
   GET /api/gemini/oauth/auth-url
   ← 返回: { authUrl, codeVerifier, code Challenge }
   
2. 前端保存codeVerifier
   codeVerifier.value = urlData.codeVerifier  ✅

3. 用户访问authUrl并授权
   → Google授权页面
   ↓ 用户授权
   
4. Google重定向（两种方式）
   
   方式A: 自动重定向（Antigravity）
   → http://localhost:51121/oauth-callback?code=xxx&state=yyy
   ↓ AntigravityOAuthController处理
   ↓ TODO: 需要找到codeVerifier!
   
   方式B: 手动提交（当前使用）
   → 用户复制回调URL
   ↓ 粘贴到对话框
   ↓ 前端提取code
   ↓ POST /api/gemini/oauth/callback
      { code: "xxx", codeVerifier: "yyy" }  ✅
   ↓ Spring Boot转发到Node.js
   ↓ POST http://localhost:3001/api/gemini/auth/callback
      { code: "xxx", codeVerifier: "yyy" }  ✅
   ↓ Node.js调用Google
      POST https://oauth2.googleapis.com/token
      {
        code: "xxx",
        code_verifier: "yyy",  ✅ 这是关键！
        client_id: "...",
        redirect_uri: "...",
        grant_type: "authorization_code"
      }
   ↓ Google返回token  ✅
   ↓ 保存到数据库
   ↓ SUCCESS!
```

## ⚠️ Antigravity自动重定向的问题

使用Antigravity OAuth时，Google会自动重定向到`/oauth-callback`（GET），但这时：
- ❌ 前端保存的`codeVerifier`无法传递给后端
- ❌ `state`参数中也没有包含`codeVerifier`

**解决方案**：

### 方案1: 在state中编码codeVerifier（推荐）

修改`/auth-url`端点：

```javascript
router.get('/url', (req, res) => {
    const { codeVerifier, codeChallenge } = generatePKCEPair();
    const state = req.query.state || '';
    
    // ✅ 在state中同时编码userId和codeVerifier
    const stateData = {
        userId: parseUserId(state),  // 从Spring Boot传来的state中提取
        codeVerifier: codeVerifier
    };
    const encodedState = Buffer.from(JSON.stringify(stateData)).toString('base64');
    
    const authUrl = generateAuthUrl({ 
        codeChallenge, 
        state: encodedState  // ✅ 包含codeVerifier的state
    });
    
    res.json({
        authUrl,
        redirectUri: process.env.OAUTH_REDIRECT_URI,
        codeVerifier,  // 仍返回给前端（用于手动流程）
        codeChallenge
    });
});
```

然后在`/oauth-callback` (Antigravity)中：

```java
@GetMapping("/oauth-callback")
public void handleAntigravityOAuthCallback(
        @RequestParam("code") String code,
        @RequestParam(value = "state", required = false) String state,
        HttpServletResponse response) throws IOException {
    try {
        // ✅ 从state中解析userId和codeVerifier
        String decodedState = new String(Base64.getDecoder().decode(state));
        JSONObject stateData = new JSONObject(decodedState);
        Long userId = stateData.getLong("userId");
        String codeVerifier = stateData.getString("codeVerifier");  // ✅ 获取verifier

        // 处理回调并保存到数据库（传递codeVerifier）
        geminiOAuthService.handleCallback(userId, code, codeVerifier);  // ✅
        
        response.sendRedirect("http://localhost:5173/system/ai-config?oauth=success");
    } catch (Exception e) {
        // ...
    }
}
```

### 方案2: 使用Session/Redis存储

在生成授权URL时：
- 将`codeVerifier`存储在Redis中，key为`state`
- 在回调时从Redis中根据`state`获取`codeVerifier`

但这更复杂，方案1更简单直接。

## 📝 修复清单

- [x] ✅ Node.js: 修改`getTokenFromCode`支持`codeVerifier`
- [x] ✅ Node.js: 修改`POST /callback`接收`codeVerifier`
- [ ] ⬜ 前端: 保存`codeVerifier`到ref
- [ ] ⬜ 前端: 提交callback时传递`codeVerifier`
- [ ] ⬜ 前端API: 更新`handleCallback`接口定义
- [ ] ⬜ Spring Boot DTO: 添加`codeVerifier`字段
- [ ] ⬜ Spring Boot Controller: 传递`codeVerifier`给Service
- [ ] ⬜ Spring Boot Service: 转发`codeVerifier`给Node.js
- [ ] ⬜ （可选）修复Antigravity自动重定向流程

## 🚀 立即可以做的测试

### 测试步骤

1. **重启Node.js微服务**（因为修改了代码）
   ```bash
   cd gemini-service
   npm start
   ```

2. **手动测试Node.js endpoint**
   ```bash
   curl -X POST http://localhost:3001/api/gemini/auth/callback \
     -H "Content-Type: application/json" \
     -d '{
       "code": "your_real_code_here",
       "codeVerifier": "your_code_verifier_here"
     }'
   ```

如果提供了正确的code和codeVerifier，应该能成功获取token！

## 📖 下一步

完成上述前端和Spring Boot的修改后，整个PKCE流程就完整了！

祝顺利！🚀
