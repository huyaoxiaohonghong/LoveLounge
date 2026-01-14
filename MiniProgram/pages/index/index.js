// pages/index/index.js
const { isLogin, getUserInfo } = require('../../utils/storage')
const { getRecommendArticles } = require('../../utils/content')

Page({
    data: {
        userInfo: null,
        isLogin: false,
        recommendArticles: [],
        recommendLoading: false
    },

    onLoad() {
        this.checkLoginStatus()
        this.loadRecommendArticles()
    },

    onShow() {
        this.checkLoginStatus()
    },

    /**
     * 下拉刷新
     */
    async onPullDownRefresh() {
        await this.loadRecommendArticles(true)
        wx.stopPullDownRefresh()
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
     * 加载推荐文章
     */
    async loadRecommendArticles(force = false) {
        this.setData({ recommendLoading: true })

        try {
            const articles = await getRecommendArticles(5, force)
            this.setData({ recommendArticles: articles })
        } catch (err) {
            console.error('加载推荐文章失败', err)
        } finally {
            this.setData({ recommendLoading: false })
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
     * 跳转文章列表
     */
    goArticleList() {
        wx.navigateTo({
            url: '/pages/article/list'
        })
    },

    /**
     * 跳转文章详情
     */
    onArticleTap(e) {
        const id = e.currentTarget.dataset.id
        wx.navigateTo({
            url: `/pages/article/detail?id=${id}`
        })
    }
})
