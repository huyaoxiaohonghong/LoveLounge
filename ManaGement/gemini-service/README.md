# Gemini Service

Node.js微服务，用于处理Google OAuth2认证和Gemini API调用。

## 功能

- ✅ Google OAuth2认证
- ✅ 获取Gemini可用模型列表
- ✅ 文本生成（Gemini Chat API）
- ✅ 图片生成（Gemini Imagen API）
- ✅ Token管理和刷新

## 环境要求

- Node.js 18+
- npm 9+

## 安装

```bash
npm install
```

## 配置

复制`.env.example`为`.env`并配置：

```bash
cp .env.example .env
```

编辑`.env`文件，填入实际的配置值。

## 运行

```bash
# 开发模式（带热重载）
npm run dev

# 生产模式
npm start
```

## API端点

### OAuth认证

- `GET /api/gemini/auth/url` - 获取OAuth授权URL
- `POST /api/gemini/auth/callback` - 处理OAuth回调
- `POST /api/gemini/auth/refresh` - 刷新Access Token

### 模型管理

- `GET /api/gemini/models` - 获取可用模型列表

### AI调用

- `POST /api/gemini/chat` - 文本生成
- `POST /api/gemini/image` - 图片生成

## 使用示例

### 获取授权URL

```bash
curl http://localhost:3001/api/gemini/auth/url
```

### 处理回调

```bash
curl -X POST http://localhost:3001/api/gemini/auth/callback \
  -H "Content-Type: application/json" \
  -d '{"code": "your_auth_code"}'
```

### 获取模型列表

```bash
curl http://localhost:3001/api/gemini/models \
  -H "Authorization: Bearer your_access_token"
```
