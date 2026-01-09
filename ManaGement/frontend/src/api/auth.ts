import { get, post } from '@/utils/request'
import type { LoginRequest, LoginResponse, LoginUserVO } from '@/types'

/**
 * 用户登录
 */
export function login(data: LoginRequest) {
    return post<LoginResponse>('/auth/login', data)
}

/**
 * 获取当前用户信息
 */
export function getUserInfo() {
    return get<LoginUserVO>('/auth/info')
}

/**
 * 用户登出
 */
export function logout() {
    return post('/auth/logout')
}
