import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { LoginUserVO } from '@/types'
import { login, getUserInfo, logout } from '@/api/auth'

const SESSION_HINT_KEY = 'll_session_active'
const IS_CROSS_ORIGIN_API = /^https?:\/\//i.test(import.meta.env.VITE_API_BASE_URL || '')

function bootstrapSessionState(): { initialToken: string | null; initialHint: boolean } {
  if (!IS_CROSS_ORIGIN_API) {
    // Migrate legacy plaintext token flags to HttpOnly-cookie session hint and scrub raw JWTs
    const hadLocalToken = Boolean(localStorage.getItem('token'))
    const hadSessionToken = Boolean(sessionStorage.getItem('token'))
    if (hadLocalToken) {
      localStorage.setItem(SESSION_HINT_KEY, '1')
      localStorage.removeItem('token')
    }
    if (hadSessionToken) {
      sessionStorage.setItem(SESSION_HINT_KEY, '1')
      sessionStorage.removeItem('token')
    }
    return {
      initialToken: null,
      initialHint: Boolean(
        localStorage.getItem(SESSION_HINT_KEY) || sessionStorage.getItem(SESSION_HINT_KEY)
      )
    }
  }

  return {
    initialToken: sessionStorage.getItem('token') || localStorage.getItem('token'),
    initialHint: false
  }
}

export const useUserStore = defineStore('user', () => {
    const { initialToken, initialHint } = bootstrapSessionState()
    // 状态：同源模式下依赖 HttpOnly Cookie 认证，不在 Web Storage 持久化明文 JWT
    const token = ref<string | null>(initialToken)
    const sessionHint = ref<boolean>(initialHint)
    const userInfo = ref<LoginUserVO | null>(null)

    // 计算属性
    const isLogin = computed(() => Boolean(token.value || sessionHint.value))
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

        if (!IS_CROSS_ORIGIN_API) {
            token.value = null
            sessionHint.value = true
            localStorage.removeItem('token')
            sessionStorage.removeItem('token')
            if (rememberMe) {
                localStorage.setItem(SESSION_HINT_KEY, '1')
                sessionStorage.removeItem(SESSION_HINT_KEY)
            } else {
                sessionStorage.setItem(SESSION_HINT_KEY, '1')
                localStorage.removeItem(SESSION_HINT_KEY)
            }
        } else {
            token.value = res.data.token
            sessionHint.value = false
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
        sessionHint.value = false
        userInfo.value = null
        localStorage.removeItem('token')
        sessionStorage.removeItem('token')
        localStorage.removeItem(SESSION_HINT_KEY)
        sessionStorage.removeItem(SESSION_HINT_KEY)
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
