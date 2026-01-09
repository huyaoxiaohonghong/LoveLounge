// pages/login/login.js
const { post } = require('../../utils/request')
const { setToken, setUserInfo } = require('../../utils/storage')

Page({
    data: {
        loading: false
    },

    /**
     * 微信登录
     */
    handleLogin() {
        if (this.data.loading) return

        this.setData({ loading: true })

        // 1. 调用 wx.login 获取 code
        wx.login({
            success: (res) => {
                if (res.code) {
                    // 2. 将 code 发送到后端换取 token
                    this.loginToServer(res.code)
                } else {
                    this.setData({ loading: false })
                    wx.showToast({
                        title: '获取登录凭证失败',
                        icon: 'none'
                    })
                }
            },
            fail: () => {
                this.setData({ loading: false })
                wx.showToast({
                    title: '微信登录失败',
                    icon: 'none'
                })
            }
        })
    },

    /**
     * 调用后端登录接口
     */
    async loginToServer(code) {
        try {
            const result = await post('/api/mp/auth/login', { code })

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
        } finally {
            this.setData({ loading: false })
        }
    }
})
