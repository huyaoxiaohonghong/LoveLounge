/**
 * 内容 API 封装
 */
const { get } = require('./request')
const { fetchWithCache, forceRefresh, CacheKeys, CACHE_TTL } = require('./sync')

/**
 * 获取文章列表
 * @param {Number} current 当前页
 * @param {Number} size 每页大小
 * @param {Number} categoryId 分类ID（可选）
 * @param {Boolean} force 是否强制刷新
 */
async function getArticles(current = 1, size = 10, categoryId = null, force = false) {
    const fetchFn = () => {
        const params = { current, size }
        if (categoryId) params.categoryId = categoryId
        return get('/api/mp/content/articles', params)
    }

    const cacheKey = CacheKeys.ARTICLES_PAGE(current)

    if (force) {
        return forceRefresh(cacheKey, fetchFn)
    }
    return fetchWithCache(cacheKey, fetchFn, CACHE_TTL.SHORT)
}

/**
 * 获取文章详情
 * @param {Number} id 文章ID
 */
async function getArticleDetail(id) {
    const fetchFn = () => get(`/api/mp/content/articles/${id}`)
    const cacheKey = CacheKeys.ARTICLE_DETAIL(id)
    // 详情页不缓存，因为需要实时更新浏览量
    return fetchFn()
}

/**
 * 获取分类列表
 * @param {Boolean} force 是否强制刷新
 */
async function getCategories(force = false) {
    const fetchFn = () => get('/api/mp/content/categories')

    if (force) {
        return forceRefresh(CacheKeys.CATEGORIES, fetchFn)
    }
    return fetchWithCache(CacheKeys.CATEGORIES, fetchFn, CACHE_TTL.LONG)
}

/**
 * 获取推荐文章
 * @param {Number} limit 数量限制
 * @param {Boolean} force 是否强制刷新
 */
async function getRecommendArticles(limit = 5, force = false) {
    const fetchFn = () => get('/api/mp/content/articles/recommend', { limit })

    if (force) {
        return forceRefresh(CacheKeys.RECOMMEND_ARTICLES, fetchFn)
    }
    return fetchWithCache(CacheKeys.RECOMMEND_ARTICLES, fetchFn, CACHE_TTL.MEDIUM)
}

module.exports = {
    getArticles,
    getArticleDetail,
    getCategories,
    getRecommendArticles
}
