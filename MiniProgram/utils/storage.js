/**
 * 本地存储工具
 */

const TOKEN_KEY = 'token'
const USER_INFO_KEY = 'userInfo'

/**
 * 存储 Token
 */
const setToken = (token) => {
    wx.setStorageSync(TOKEN_KEY, token)
}

/**
 * 获取 Token
 */
const getToken = () => {
    return wx.getStorageSync(TOKEN_KEY)
}

/**
 * 移除 Token
 */
const removeToken = () => {
    wx.removeStorageSync(TOKEN_KEY)
}

/**
 * 存储用户信息
 */
const setUserInfo = (userInfo) => {
    wx.setStorageSync(USER_INFO_KEY, userInfo)
}

/**
 * 获取用户信息
 */
const getUserInfo = () => {
    return wx.getStorageSync(USER_INFO_KEY)
}

/**
 * 移除用户信息
 */
const removeUserInfo = () => {
    wx.removeStorageSync(USER_INFO_KEY)
}

/**
 * 清除所有登录信息
 */
const clearLoginInfo = () => {
    removeToken()
    removeUserInfo()
}

/**
 * 检查是否已登录
 */
const isLogin = () => {
    return !!getToken()
}

module.exports = {
    setToken,
    getToken,
    removeToken,
    setUserInfo,
    getUserInfo,
    removeUserInfo,
    clearLoginInfo,
    isLogin
}
