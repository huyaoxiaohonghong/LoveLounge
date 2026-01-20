import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { message } from 'ant-design-vue'
import type { ApiResponse } from '@/types'
import { useUserStore } from '@/stores/user'
import router from '@/router'

// 创建 axios 实例
const service: AxiosInstance = axios.create({
    baseURL: '/api',
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json'
    }
})

// 请求拦截器
service.interceptors.request.use(
    (config) => {
        const userStore = useUserStore()
        if (userStore.token) {
            config.headers.Authorization = `Bearer ${userStore.token}`
        }

        // 如果是 FormData，删除 Content-Type 让浏览器自动设置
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

// 响应拦截器
service.interceptors.response.use(
    (response: AxiosResponse<ApiResponse>) => {
        const res = response.data

        // 业务错误
        if (res.code !== 200) {
            message.error(res.message || '请求失败')

            // Token 过期或无效
            if (res.code === 401 || res.code === 40101 || res.code === 40102) {
                const userStore = useUserStore()
                userStore.resetState()
                router.push('/login')
            }

            return Promise.reject(new Error(res.message || '请求失败'))
        }

        return res
    },
    (error) => {
        console.error('Response error:', error)

        // 网络错误
        if (error.response) {
            const status = error.response.status
            switch (status) {
                case 401:
                    message.error('未授权，请重新登录')
                    const userStore = useUserStore()
                    userStore.resetState()
                    router.push('/login')
                    break
                case 403:
                    message.error('没有权限访问')
                    break
                case 404:
                    message.error('请求资源不存在')
                    break
                case 500:
                    message.error('服务器错误')
                    break
                default:
                    message.error(error.response.data?.message || '请求失败')
            }
        } else if (error.request) {
            message.error('网络异常，请检查网络连接')
        } else {
            message.error('请求配置错误')
        }

        return Promise.reject(error)
    }
)

// 封装请求方法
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
