import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { message } from 'ant-design-vue'
import type { ApiResponse } from '@/types'
import { useUserStore } from '@/stores/user'
import router from '@/router'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

/**
 * Resolve asset URLs returned by Workers R2 proxy (/api/r2/...) across same-origin or cross-origin Pages deployments
 */
export function resolveAssetUrl(url?: string): string {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  if (url.startsWith('/api/') && API_BASE_URL.startsWith('http')) {
    const origin = API_BASE_URL.replace(/\/api$/, '')
    return `${origin}${url}`
  }
  return url
}

const service: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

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
      message.error(res.message || '请求失败')
      if (res.code === 401 || res.code === 40101 || res.code === 40102) {
        const userStore = useUserStore()
        userStore.resetState()
        if (!router.currentRoute.value.meta?.public) {
          router.push('/login')
        }
      }
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res as any
  },
  (error) => {
    console.error('Response error:', error)
    if (error.response) {
      const status = error.response.status
      const errMsg = error.response.data?.message
      switch (status) {
        case 401: {
          message.error(errMsg || '未授权，请重新登录')
          const userStore = useUserStore()
          userStore.resetState()
          if (!router.currentRoute.value.meta?.public) {
            router.push('/login')
          }
          break
        }
        case 403:
          message.error(errMsg || '没有权限访问')
          break
        case 404:
          message.error(errMsg || '请求资源不存在')
          break
        case 500:
          message.error(errMsg || '服务器错误')
          break
        default:
          message.error(errMsg || '请求失败')
      }
    } else if (error.request) {
      message.error('网络异常，请检查网络连接')
    } else {
      message.error('请求配置错误')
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
