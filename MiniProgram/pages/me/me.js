// pages/me/me.js
const { get } = require('../../utils/request')
const { getUserInfo, clearLoginInfo, isLogin } = require('../../utils/storage')

Page({
    data: {
        userInfo: null,
        isLogin: false
    },

    onLoad() {
        this.checkLoginStatus()
    },

    onShow() {
        this.checkLoginStatus()
    },

    /**
     * 检查登录状态
     */
    checkLoginStatus() {
        const loginStatus = isLogin()
        if (loginStatus) {
            const userInfo = getUserInfo()
            this.setData({
                isLogin: true,
                userInfo: userInfo
            })
        } else {
            this.setData({
                isLogin: false,
                userInfo: null
            })
        }
    },

    /**
     * 跳转登录页
     */
    goLogin() {
        wx.navigateTo({
            url: '/pages/login/login'
        })
    },

    /**
     * 刷新用户信息
     */
    async refreshUserInfo() {
        if (!this.data.isLogin) return

        try {
            const userInfo = await get('/api/mp/auth/info')
            this.setData({ userInfo })
        } catch (err) {
            console.error('获取用户信息失败', err)
        }
    },

    /**
     * 退出登录
     */
    handleLogout() {
        wx.showModal({
            title: '提示',
            content: '确定要退出登录吗？',
            success: (res) => {
                if (res.confirm) {
                    // 清除登录信息
                    clearLoginInfo()

                    // 更新全局状态
                    const app = getApp()
                    app.globalData.isLogin = false
                    app.globalData.userInfo = null

                    // 更新页面状态
                    this.setData({
                        isLogin: false,
                        userInfo: null
                    })

                    wx.showToast({
                        title: '已退出登录',
                        icon: 'success'
                    })
                }
            }
        })
    },

    /**
     * 菜单点击处理
     */
    handleMenuTap(e) {
        const type = e.currentTarget.dataset.type

        if (!this.data.isLogin) {
            wx.showToast({
                title: '请先登录',
                icon: 'none'
            })
            return
        }

        switch (type) {
            case 'profile':
                wx.navigateTo({
                    url: '/pages/profile/edit'
                })
                break
            case 'settings':
                wx.showToast({ title: '设置', icon: 'none' })
                break
            case 'feedback':
                wx.showToast({ title: '意见反馈', icon: 'none' })
                break
            case 'about':
                wx.showToast({ title: '关于我们', icon: 'none' })
                break
        }
    }
})
