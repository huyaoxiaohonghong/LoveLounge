// pages/register/register.js
const { post } = require('../../utils/request')
const { setToken, setUserInfo } = require('../../utils/storage')

Page({
    data: {
        username: '',
        nickname: '',
        password: '',
        confirmPassword: '',
        loading: false,
        showPassword: false,
        showConfirmPassword: false
    },

    /**
     * 返回上一页
     */
    goBack() {
        wx.navigateBack()
    },

    /**
     * 跳转到登录页
     */
    goLogin() {
        wx.navigateBack()
    },

    /**
     * 输入用户名
     */
    onUsernameInput(e) {
        this.setData({ username: e.detail.value })
    },

    /**
     * 输入昵称
     */
    onNicknameInput(e) {
        this.setData({ nickname: e.detail.value })
    },

    /**
     * 输入密码
     */
    onPasswordInput(e) {
        this.setData({ password: e.detail.value })
    },

    /**
     * 输入确认密码
     */
    onConfirmPasswordInput(e) {
        this.setData({ confirmPassword: e.detail.value })
    },

    /**
     * 切换密码显示
     */
    togglePassword() {
        this.setData({ showPassword: !this.data.showPassword })
    },

    /**
     * 切换确认密码显示
     */
    toggleConfirmPassword() {
        this.setData({ showConfirmPassword: !this.data.showConfirmPassword })
    },

    /**
     * 验证表单
     */
    validateForm() {
        const { username, password, confirmPassword } = this.data

        if (!username || username.length < 4) {
            wx.showToast({ title: '用户名至少4个字符', icon: 'none' })
            return false
        }

        if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(username)) {
            wx.showToast({ title: '用户名需以字母开头', icon: 'none' })
            return false
        }

        if (!password || password.length < 6) {
            wx.showToast({ title: '密码至少6个字符', icon: 'none' })
            return false
        }

        if (password !== confirmPassword) {
            wx.showToast({ title: '两次密码不一致', icon: 'none' })
            return false
        }

        return true
    },

    /**
     * 提交注册
     */
    async handleRegister() {
        if (!this.validateForm()) return

        const { username, password, nickname } = this.data
        this.setData({ loading: true })

        try {
            const result = await post('/api/mp/auth/register', {
                username,
                password,
                nickname: nickname || username
            })

            // 保存登录信息
            setToken(result.token)
            setUserInfo(result.userInfo)

            // 更新全局状态
            const app = getApp()
            app.globalData.isLogin = true
            app.globalData.userInfo = result.userInfo

            wx.showToast({ title: '注册成功', icon: 'success' })

            setTimeout(() => {
                wx.switchTab({ url: '/pages/index/index' })
            }, 1500)
        } catch (err) {
            console.error('注册失败', err)
            wx.showToast({ title: err.message || '注册失败', icon: 'none' })
        } finally {
            this.setData({ loading: false })
        }
    }
})
