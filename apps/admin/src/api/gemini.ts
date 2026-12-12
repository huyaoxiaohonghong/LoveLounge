import { get, post, del } from '@/utils/request'

/**
 * Gemini OAuth API
 */

export interface GeminiAuthUrlResult {
  authUrl: string
  codeVerifier?: string
}

export interface GeminiModelsResult {
  text?: string[]
  image?: string[]
}

export interface GeminiOAuthStatusResult {
  authorized: boolean
  email?: string
  name?: string
  picture?: string
  textModel?: string
  imageModel?: string
}

// 获取OAuth授权URL
export function getAuthUrl() {
  return get<GeminiAuthUrlResult>('/gemini/oauth/auth-url')
}

// 处理OAuth回调
export function handleCallback(data: { code: string; codeVerifier?: string }) {
  return post('/gemini/oauth/callback', data)
}

// 获取可用模型列表
export function getModels() {
  return get<GeminiModelsResult>('/gemini/oauth/models')
}

// 保存模型配置
export function saveModels(data: { textModel: string; imageModel: string }) {
  return post('/gemini/oauth/save-models', data)
}

// 获取OAuth状态
export function getOAuthStatus() {
  return get<GeminiOAuthStatusResult>('/gemini/oauth/status')
}

// 撤销授权
export function revokeAuth() {
  return del('/gemini/oauth/revoke')
}

