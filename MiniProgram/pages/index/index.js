// pages/index/index.js
const { isLogin, getUserInfo } = require('../../utils/storage')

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
            this.setData({
                isLogin: true,
                userInfo: getUserInfo()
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
    }
})
