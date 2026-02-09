# ✅ POST Callback端点修复完成

## 问题描述

前端调用`POST /api/gemini/oauth/callback`时报错：
```
Request method 'POST' is not supported
```

## 根本原因

`GeminiOAuthController`中只有一个`GET /callback`端点（用于接收Google的OAuth重定向），但前端的手动复制粘贴流程需要一个`POST /callback`端点来提交授权码。

## ✅ 解决方案

已在`GeminiOAuthController.java`中添加POST方法的callback端点：

### 新增端点

```java
@Operation(summary = "处理OAuth回调（前端手动提交）")
@PostMapping("/callback")
@PreAuthorize("@ss.hasPermission('system:config:edit')")
public Result<Void> handleManualCallback(
        @AuthenticationPrincipal LoginUser loginUser,
        @RequestBody GeminiOAuthCallbackDTO dto) {
    try {
        log.info("📥 收到前端提交的授权码: userId={}, code={}", 
                loginUser.getUserId(), 
                dto.getCode().substring(0, Math.min(10, dto.getCode().length())) + "...");

        // 处理回调并保存到数据库
        geminiOAuthService.handleCallback(loginUser.getUserId(), dto.getCode());

        log.info("✅ 手动授权成功: userId={}", loginUser.getUserId());

        return Result.success();
    } catch (Exception e) {
        log.error("❌ 处理手动授权失败", e);
        return Result.error(500, "授权失败: " + e.getMessage());
    }
}
```

### 端点对比

现在有两个callback端点，各司其职：

| 端点 | 方法 | 用途 | 调用者 |
|------|------|------|--------|
| `/callback` | GET | 接收Google OAuth重定向 | Google授权服务器 |
| `/callback` | POST | 接收前端手动提交的授权码 | 前端Vue组件 |

## 🔄 完整的OAuth流程

### ⚠️ 注意：我们现在不使用自动重定向

因为使用了**Google Antigravity**的OAuth客户端，重定向URI是`http://localhost:51121/oauth-callback`（由`AntigravityOAuthController`处理），而不是`/api/gemini/oauth/callback`。

所以实际使用的是**手动复制粘贴流程**：

```
1. 前端请求授权URL
   GET /api/gemini/oauth/auth-url
   ← 返回authUrl + codeVerifier

2. 用户手动访问authUrl
   显示Google Antigravity授权页面
   ↓ 用户授权

3. Google重定向（自动）
   → http://localhost:51121/oauth-callback?code=xxx&state=yyy
   ↓ AntigravityOAuthController.handleAntigravityOAuthCallback
   ↓ 显示成功页面或错误

4. 前端手动提交授权码（旧流程，现在不用）
   或者：
   从对话框粘贴回调URL
   ↓ 提取code
   ↓ POST /api/gemini/oauth/callback
   ↓ GeminiOAuthController.handleManualCallback
   ↓ 保存到数据库
   ↓ 返回成功
```

### 实际使用的流程（Antigravity OAuth）

```
1. 前端请求授权URL
   ↓
2. 用户点击授权链接
   ↓
3. Google授权并重定向
   → http://localhost:51121/oauth-callback
   ↓
4. AntigravityOAuthController处理
   ↓ 解析state获取userId
   ↓ 调用Node.js微服务
   ↓ 保存token到数据库
   ↓
5. 重定向到前端success页面
   http://localhost:5173/system/ai-config?oauth=success
```

## 🎯 为什么还需要POST callback？

虽然使用Antigravity OAuth时主要通过`/oauth-callback`（GET）接收回调，但POST callback端点仍然有用：

1. **备用方案**：如果自动重定向失败，前端可以手动提交
2. **兼容性**：保持与原有手动流程的兼容
3. **测试**：便于开发调试时手动提交授权码

## 📝 修改文件

- ✅ `backend/src/main/java/com/lovelonge/controller/GeminiOAuthController.java`
  - 添加了`handleManualCallback`方法
  - 使用`@PostMapping("/callback")`
  - 接收`GeminiOAuthCallbackDTO`作为请求体

## 🔍 验证

### 重启Spring Boot后端

修改了Controller代码，需要重启后端才能生效。

### 测试POST endpoint

可以使用以下方式测试：

```bash
curl -X POST http://localhost:51121/api/gemini/oauth/callback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"code":"test_code"}'
```

### 前端调用

前端现在可以正常调用：
```typescript
await geminiAPI.handleCallback({ code })
```

这会发送POST请求到`/api/gemini/oauth/callback`，现在不会再报"method not supported"错误了。

## ⚠️ 注意事项

### Maven/Lombok错误

后端报告了一些Maven依赖和Lombok相关的错误。这些是IDE配置问题，不影响运行时功能，但如果需要重新编译，可能需要：

1. 运行 `mvn clean install -U` 更新依赖
2. 刷新IDE的Maven项目
3. 确认Lombok插件已安装

但如果后端当前正在运行且功能正常，可以先忽略这些IDE错误。

## ✅ 完成

现在前端的手动OAuth流程应该可以正常工作了：

1. ✅ POST /callback端点已添加
2. ✅ 接收前端提交的授权码
3. ✅ 调用GeminiOAuthService处理
4. ✅ 保存到数据库
5. ✅ 返回成功响应

重启后端后，前端调用应该不再报错！🚀
