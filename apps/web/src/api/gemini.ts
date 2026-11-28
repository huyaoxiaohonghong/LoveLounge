import request from '@/utils/request'

/**
 * Gemini OAuth API
 */

// 获取OAuth授权URL
export function getAuthUrl() {
    return request.get('/gemini/oauth/auth-url')
}

// 处理OAuth回调
export function handleCallback(data: { code: string; codeVerifier?: string }) {
    return request.post('/gemini/oauth/callback', data)
}

// 获取可用模型列表
export function getModels() {
    return request.get('/gemini/oauth/models')
}

// 保存模型配置
export function saveModels(data: { textModel: string; imageModel: string }) {
    return request.post('/gemini/oauth/save-models', data)
}

// 获取OAuth状态
export function getOAuthStatus() {
    return request.get('/gemini/oauth/status')
}

// 撤销授权
export function revokeAuth() {
    return request.delete('/gemini/oauth/revoke')
}

