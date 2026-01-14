/**
 * 数据同步工具
 */

/**
 * 同步策略枚举
 */
const SyncStrategy = {
    REALTIME: 'realtime',      // 实时拉取
    CACHED: 'cached',          // 缓存优先
    BACKGROUND: 'background'   // 后台刷新
}

/**
 * 缓存过期时间（毫秒）
 */
const CACHE_TTL = {
    SHORT: 1 * 60 * 1000,      // 1分钟
    MEDIUM: 5 * 60 * 1000,     // 5分钟
    LONG: 30 * 60 * 1000       // 30分钟
}

/**
 * 获取数据（带缓存策略）
 * @param {String} key 缓存键
 * @param {Function} fetchFn 获取数据的函数
 * @param {Number} ttl 缓存过期时间（毫秒）
 * @returns {Promise} 数据
 */
async function fetchWithCache(key, fetchFn, ttl = CACHE_TTL.MEDIUM) {
    const cached = wx.getStorageSync(key)
    const now = Date.now()

    // 如果缓存存在且未过期，直接返回
    if (cached && cached.timestamp && (now - cached.timestamp) < ttl) {
        console.log(`[Sync] Cache hit: ${key}`)
        return cached.data
    }

    // 否则重新获取
    console.log(`[Sync] Cache miss: ${key}, fetching...`)
    try {
        const data = await fetchFn()
        wx.setStorageSync(key, { data, timestamp: now })
        return data
    } catch (err) {
        // 如果获取失败但有过期缓存，返回过期缓存
        if (cached && cached.data) {
            console.warn(`[Sync] Fetch failed, using stale cache: ${key}`)
            return cached.data
        }
        throw err
    }
}

/**
 * 强制刷新数据
 * @param {String} key 缓存键
 * @param {Function} fetchFn 获取数据的函数
 * @returns {Promise} 数据
 */
async function forceRefresh(key, fetchFn) {
    console.log(`[Sync] Force refresh: ${key}`)
    wx.removeStorageSync(key)
    const data = await fetchFn()
    wx.setStorageSync(key, { data, timestamp: Date.now() })
    return data
}

/**
 * 清除指定前缀的所有缓存
 * @param {String} prefix 缓存键前缀
 */
function clearCacheByPrefix(prefix) {
    try {
        const res = wx.getStorageInfoSync()
        res.keys.forEach(key => {
            if (key.startsWith(prefix)) {
                wx.removeStorageSync(key)
                console.log(`[Sync] Cleared cache: ${key}`)
            }
        })
    } catch (err) {
        console.error('[Sync] Clear cache error:', err)
    }
}

/**
 * 清除所有内容缓存
 */
function clearContentCache() {
    clearCacheByPrefix('content_')
}

/**
 * 缓存键常量
 */
const CacheKeys = {
    CATEGORIES: 'content_categories',
    ARTICLES_PAGE: (page) => `content_articles_${page}`,
    ARTICLE_DETAIL: (id) => `content_article_${id}`,
    RECOMMEND_ARTICLES: 'content_recommend',
    CONFIG: 'app_config'
}

module.exports = {
    SyncStrategy,
    CACHE_TTL,
    CacheKeys,
    fetchWithCache,
    forceRefresh,
    clearCacheByPrefix,
    clearContentCache
}
