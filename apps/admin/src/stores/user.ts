import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { LoginUserVO } from '@/types'
import { login, getUserInfo, logout } from '@/api/auth'

export const useUserStore = defineStore('user', () => {
    // 状态
    const token = ref<string | null>(
        localStorage.getItem('token') || sessionStorage.getItem('token')
    )
    const userInfo = ref<LoginUserVO | null>(null)

    // 计算属性
    const isLogin = computed(() => !!token.value)
    const username = computed(() => userInfo.value?.username || '')
    const nickname = computed(() => userInfo.value?.nickname || userInfo.value?.username || '')
    const avatar = computed(() => userInfo.value?.avatar || '')
    const roles = computed(() => userInfo.value?.roles || [])
    const permissions = computed(() => userInfo.value?.permissions || [])

    // 登录
    async function doLogin(
        username: string,
        password: string,
        turnstileToken?: string,
        rememberMe = true,
        captchaToken?: string
    ) {
        const res = await login({
            username,
            password,
            rememberMe,
            ...(captchaToken ? { captchaToken } : {}),
            ...(turnstileToken ? { 'cf-turnstile-response': turnstileToken } : {})
        })
        token.value = res.data.token
        if (rememberMe) {
            localStorage.setItem('token', res.data.token)
            sessionStorage.removeItem('token')
        } else {
            sessionStorage.setItem('token', res.data.token)
            localStorage.removeItem('token')
        }
    }

    // 获取用户信息
    async function getUserInfoAction() {
        const res = await getUserInfo()
        userInfo.value = res.data
        return res.data
    }

    // 登出
    async function doLogout() {
        try {
            await logout()
        } finally {
            resetState()
        }
    }

    // 重置状态
    function resetState() {
        token.value = null
        userInfo.value = null
        localStorage.removeItem('token')
        sessionStorage.removeItem('token')
    }

    // 检查权限（支持模块通配符与超级管理员）
    function hasPermission(permission?: string): boolean {
        if (!permission) return true
        if (!permissions.value || permissions.value.length === 0) return false
        if (roles.value.includes('admin') || permissions.value.includes('*:*:*')) return true
        if (permissions.value.includes(permission)) return true
        const parts = permission.split(':')
        for (let i = parts.length - 1; i > 0; i--) {
            if (permissions.value.includes([...parts.slice(0, i), '*'].join(':'))) {
                return true
            }
        }
        return false
    }

    // 检查角色
    function hasRole(role: string): boolean {
        if (!roles.value) return false
        return roles.value.includes(role)
    }

    return {
        // 状态
        token,
        userInfo,
        // 计算属性
        isLogin,
        username,
        nickname,
        avatar,
        roles,
        permissions,
        // 方法
        login: doLogin,
        getUserInfo: getUserInfoAction,
        logout: doLogout,
        resetState,
        hasPermission,
        hasRole
    }
})
