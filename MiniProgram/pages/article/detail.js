// pages/article/detail.js
const { getArticleDetail } = require('../../utils/content')

Page({
    data: {
        article: null,
        loading: true
    },

    onLoad(options) {
        const { id } = options
        if (id) {
            this.loadArticle(id)
        } else {
            wx.showToast({ title: '参数错误', icon: 'none' })
            setTimeout(() => wx.navigateBack(), 1500)
        }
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

    /**
     * 分享
     */
    onShareAppMessage() {
        const { article } = this.data
        return {
            title: article?.title || 'LoveLounge',
            path: `/pages/article/detail?id=${article?.id}`
        }
    },

    /**
     * 加载文章详情
     */
    async loadArticle(id) {
        this.setData({ loading: true })

        try {
            const article = await getArticleDetail(id)
            this.setData({ article })

            // 设置页面标题
            wx.setNavigationBarTitle({
                title: article.title || '文章详情'
            })
        } catch (err) {
            console.error('加载文章失败', err)
            wx.showToast({ title: '文章不存在', icon: 'none' })
            setTimeout(() => wx.navigateBack(), 1500)
        } finally {
            this.setData({ loading: false })
        }
    }
})
