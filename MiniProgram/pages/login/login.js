// pages/login/login.js
const { post } = require('../../utils/request')
const { setToken, setUserInfo } = require('../../utils/storage')

Page({
    data: {
        username: '',
        password: '',
        loading: false,
        showPassword: false
    },

    /**
     * 输入用户名
     */
    onUsernameInput(e) {
        this.setData({ username: e.detail.value })
    },

    /**
     * 输入密码
     */
    onPasswordInput(e) {
        this.setData({ password: e.detail.value })
    },

    /**
     * 切换密码显示
     */
    togglePassword() {
        this.setData({ showPassword: !this.data.showPassword })
    },

    /**
     * 跳转注册页
     */
    goRegister() {
        wx.navigateTo({
            url: '/pages/register/register'
        })
    },

    /**
     * 验证表单
     */
    validateForm() {
        const { username, password } = this.data

        if (!username || username.trim() === '') {
            wx.showToast({ title: '请输入用户名', icon: 'none' })
            return false
        }

        if (!password || password.length < 6) {
            wx.showToast({ title: '请输入密码', icon: 'none' })
            return false
        }

        return true
    },

    /**
     * 登录
     */
    async handleLogin() {
        if (this.data.loading) return
        if (!this.validateForm()) return

        const { username, password } = this.data
        this.setData({ loading: true })

        try {
            const result = await post('/api/mp/auth/login', {
                username,
                password
            })

            // 存储 token 和用户信息
            setToken(result.token)
            setUserInfo(result.userInfo)

            // 更新全局状态
            const app = getApp()
            app.globalData.isLogin = true
            app.globalData.userInfo = result.userInfo

            wx.showToast({
                title: '登录成功',
                icon: 'success'
            })

            // 跳转回首页
            setTimeout(() => {
                wx.switchTab({
                    url: '/pages/index/index'
                })
            }, 1500)

        } catch (err) {
            console.error('登录失败', err)
            wx.showToast({ title: err.message || '登录失败', icon: 'none' })
        } finally {
            this.setData({ loading: false })
        }
    }
})
