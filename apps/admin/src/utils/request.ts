import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipErrorToast?: boolean
  }
}
import { message } from 'ant-design-vue'
import { createResolveAssetUrl } from '@lovelounge/ui/assetUrl'
import type { ApiResponse } from '@/types'
import { useUserStore } from '@/stores/user'
import router from '@/router'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export const resolveAssetUrl = createResolveAssetUrl(API_BASE_URL)

const service: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  }
})

let isHandlingUnauthorized = false

function handleUnauthorized(errMsg?: string) {
  if (isHandlingUnauthorized) return
  isHandlingUnauthorized = true
  message.error(errMsg || '未授权，请重新登录')
  const userStore = useUserStore()
  userStore.resetState()
  const current = router.currentRoute.value
  if (!current.meta?.public && current.path !== '/login') {
    router.push({
      path: '/login',
      query: current.fullPath ? { redirect: current.fullPath } : undefined
    })
  }
  window.setTimeout(() => {
    isHandlingUnauthorized = false
  }, 1500)
}

service.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    return config
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

service.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    const res = response.data
    if (!res || typeof res !== 'object' || typeof res.code !== 'number') {
      message.error('服务器响应格式异常')
      return Promise.reject(new Error('服务器响应格式异常'))
    }
    if (res.code !== 200) {
      if (res.code === 401 || res.code === 40101 || res.code === 40102) {
        handleUnauthorized(res.message)
      } else if (!response.config?.skipErrorToast) {
        message.error(res.message || '请求失败')
      }
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res as any
  },
  (error) => {
    console.error('Response error:', error)
    const skipToast = Boolean(error.config?.skipErrorToast)
    if (error.response) {
      const status = error.response.status
      const errMsg = error.response.data?.message
      switch (status) {
        case 401:
          handleUnauthorized(errMsg)
          break
        case 403:
          if (!skipToast) message.error(errMsg || '没有权限访问')
          break
        case 404:
          if (!skipToast) message.error(errMsg || '请求资源不存在')
          break
        case 500:
          if (!skipToast) message.error(errMsg || '服务器错误')
          break
        default:
          if (!skipToast) message.error(errMsg || '请求失败')
      }
    } else if (!skipToast) {
      if (error.request) {
        message.error('网络异常，请检查网络连接')
      } else {
        message.error('请求配置错误')
      }
    }
    return Promise.reject(error)
  }
)

export function get<T = any>(url: string, params?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
  return service.get(url, { params, ...config })
}

export function post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
  return service.post(url, data, config)
}

export function put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
  return service.put(url, data, config)
}

export function del<T = any>(url: string, params?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
  return service.delete(url, { params, ...config })
}

export default service
