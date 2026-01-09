/**
 * HTTP 请求封装
 */

// 后端接口基础地址
const BASE_URL = 'http://localhost:8080'

/**
 * 封装的请求方法
 * @param {Object} options 请求配置
 * @returns {Promise}
 */
const request = (options) => {
    return new Promise((resolve, reject) => {
        // 获取 token
        const token = wx.getStorageSync('token')

        // 构建请求头
        const header = {
            'Content-Type': 'application/json',
            ...options.header
        }

        // 如果有 token，添加到请求头
        if (token) {
            header['Authorization'] = `Bearer ${token}`
        }

        wx.request({
            url: BASE_URL + options.url,
            method: options.method || 'GET',
            data: options.data,
            header: header,
            success: (res) => {
                // 请求成功
                if (res.statusCode === 200) {
                    const data = res.data
                    if (data.code === 200) {
                        resolve(data.data)
                    } else {
                        // 业务错误
                        wx.showToast({
                            title: data.message || '请求失败',
                            icon: 'none'
                        })
                        reject(data)
                    }
                } else if (res.statusCode === 401) {
                    // 未授权，清除 token 跳转登录
                    wx.removeStorageSync('token')
                    wx.removeStorageSync('userInfo')
                    wx.navigateTo({
                        url: '/pages/login/login'
                    })
                    reject({ message: '请先登录' })
                } else {
                    wx.showToast({
                        title: '网络错误',
                        icon: 'none'
                    })
                    reject({ message: '网络错误' })
                }
            },
            fail: (err) => {
                wx.showToast({
                    title: '网络连接失败',
                    icon: 'none'
                })
                reject(err)
            }
        })
    })
}

/**
 * GET 请求
 */
const get = (url, data) => {
    return request({ url, method: 'GET', data })
}

/**
 * POST 请求
 */
const post = (url, data) => {
    return request({ url, method: 'POST', data })
}

/**
 * PUT 请求
 */
const put = (url, data) => {
    return request({ url, method: 'PUT', data })
}

/**
 * DELETE 请求
 */
const del = (url, data) => {
    return request({ url, method: 'DELETE', data })
}

module.exports = {
    request,
    get,
    post,
    put,
    del,
    BASE_URL
}
