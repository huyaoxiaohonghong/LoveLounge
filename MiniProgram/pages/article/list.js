// pages/article/list.js
const { getArticles, getCategories } = require('../../utils/content')

Page({
    data: {
        articles: [],
        categories: [],
        currentCategory: null,
        loading: false,
        refreshing: false,
        page: 1,
        hasMore: true
    },

    onLoad() {
        this.loadCategories()
        this.loadArticles()
    },

    /**
     * 返回上一页
     */
    goBack() {
        wx.navigateBack({
            fail: () => {
                wx.switchTab({ url: '/pages/index/index' })
            }
        })
    },

    onShow() {
        // 页面显示时检查是否需要刷新
    },

    /**
     * 下拉刷新
     */
    async onPullDownRefresh() {
        this.setData({
            refreshing: true,
            page: 1,
            articles: [],
            hasMore: true
        })
        await this.loadArticles(true)
        wx.stopPullDownRefresh()
        this.setData({ refreshing: false })
    },

    /**
     * 上拉加载更多
     */
    onReachBottom() {
        if (this.data.hasMore && !this.data.loading) {
            this.loadArticles()
        }
    },

    /**
     * 加载分类列表
     */
    async loadCategories() {
        try {
            const categories = await getCategories()
            this.setData({
                categories: [{ id: null, name: '全部', articleCount: 0 }, ...categories]
            })
        } catch (err) {
            console.error('加载分类失败', err)
        }
    },

    /**
     * 加载文章列表
     */
    async loadArticles(force = false) {
        if (this.data.loading || (!this.data.hasMore && !force)) return

        this.setData({ loading: true })

        try {
            const result = await getArticles(
                this.data.page,
                10,
                this.data.currentCategory,
                force
            )

            const newArticles = force
                ? result.records
                : [...this.data.articles, ...result.records]

            this.setData({
                articles: newArticles,
                hasMore: result.records.length === 10,
                page: this.data.page + 1
            })
        } catch (err) {
            console.error('加载文章失败', err)
            wx.showToast({ title: '加载失败', icon: 'none' })
        } finally {
            this.setData({ loading: false })
        }
    },

    /**
     * 切换分类
     */
    onCategoryChange(e) {
        const categoryId = e.currentTarget.dataset.id
        if (categoryId === this.data.currentCategory) return

        this.setData({
            currentCategory: categoryId,
            articles: [],
            page: 1,
            hasMore: true
        })
        this.loadArticles(true)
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
