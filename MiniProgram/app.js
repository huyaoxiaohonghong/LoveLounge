// app.js
const { isLogin, getUserInfo } = require('./utils/storage')

App({
    onLaunch() {
        // 检查登录状态
        this.checkLoginStatus()
    },

    globalData: {
        userInfo: null,
        isLogin: false
    },

    /**
     * 检查登录状态
     */
    checkLoginStatus() {
        if (isLogin()) {
            this.globalData.isLogin = true
            this.globalData.userInfo = getUserInfo()
        } else {
            this.globalData.isLogin = false
            this.globalData.userInfo = null
        }
    },

    /**
     * 检查是否需要登录
     * @param {Boolean} redirect 是否跳转登录页
     * @returns {Boolean} 是否已登录
     */
    checkLogin(redirect = true) {
        if (!this.globalData.isLogin) {
            if (redirect) {
                wx.navigateTo({
                    url: '/pages/login/login'
                })
            }
            return false
        }
        return true
    }
})
