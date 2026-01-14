// pages/profile/edit.js
const { get, put } = require('../../utils/request')
const { getUserInfo, setUserInfo } = require('../../utils/storage')

Page({
    data: {
        userInfo: null,
        loading: false,
        avatarUploading: false,
        genderOptions: ['未知', '男', '女'],
        genderIndex: 0
    },

    onLoad() {
        this.loadUserInfo()
    },

    /**
     * 返回上一页
     */
    goBack() {
        wx.navigateBack()
    },

    /**
     * 加载用户信息
     */
    async loadUserInfo() {
        try {
            const userInfo = await get('/api/mp/auth/info')
            this.setData({
                userInfo,
                genderIndex: userInfo.gender || 0
            })
        } catch (err) {
            console.error('获取用户信息失败', err)
            // 使用本地缓存
            const localInfo = getUserInfo()
            if (localInfo) {
                this.setData({
                    userInfo: localInfo,
                    genderIndex: localInfo.gender || 0
                })
            }
        }
    },

    /**
     * 选择并上传头像
     */
    chooseAvatar() {
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sourceType: ['album', 'camera'],
            success: (res) => {
                const tempFilePath = res.tempFiles[0].tempFilePath
                this.uploadAvatar(tempFilePath)
            }
        })
    },

    /**
     * 上传头像到服务器
     */
    async uploadAvatar(filePath) {
        this.setData({ avatarUploading: true })

        try {
            const token = wx.getStorageSync('token')
            const uploadResult = await new Promise((resolve, reject) => {
                wx.uploadFile({
                    url: 'http://localhost:8080/api/mp/user/avatar',
                    filePath: filePath,
                    name: 'file',
                    header: {
                        'Authorization': `Bearer ${token}`
                    },
                    success: (res) => {
                        if (res.statusCode === 200) {
                            const data = JSON.parse(res.data)
                            if (data.code === 200) {
                                resolve(data.data)
                            } else {
                                reject(new Error(data.message))
                            }
                        } else {
                            reject(new Error('上传失败'))
                        }
                    },
                    fail: reject
                })
            })

            // 更新本地状态
            const newUserInfo = { ...this.data.userInfo, avatar: uploadResult.url }
            this.setData({ userInfo: newUserInfo })
            setUserInfo(newUserInfo)

            wx.showToast({ title: '头像更新成功', icon: 'success' })
        } catch (err) {
            console.error('上传头像失败', err)
            wx.showToast({ title: '上传失败', icon: 'none' })
        } finally {
            this.setData({ avatarUploading: false })
        }
    },

    /**
     * 输入昵称
     */
    onNicknameInput(e) {
        const nickname = e.detail.value
        this.setData({
            'userInfo.nickname': nickname
        })
    },

    /**
     * 选择性别
     */
    onGenderChange(e) {
        const index = parseInt(e.detail.value)
        this.setData({
            genderIndex: index,
            'userInfo.gender': index
        })
    },

    /**
     * 输入邮箱
     */
    onEmailInput(e) {
        const email = e.detail.value
        this.setData({
            'userInfo.email': email
        })
    },

    /**
     * 保存个人资料
     */
    async saveProfile() {
        const { userInfo } = this.data
        if (!userInfo.nickname || userInfo.nickname.trim() === '') {
            wx.showToast({ title: '请输入昵称', icon: 'none' })
            return
        }

        this.setData({ loading: true })

        try {
            await put('/api/mp/user/profile', {
                nickname: userInfo.nickname,
                gender: userInfo.gender,
                avatar: userInfo.avatar,
                email: userInfo.email || null
            })

            // 更新本地存储
            setUserInfo(userInfo)

            // 更新全局状态
            const app = getApp()
            app.globalData.userInfo = userInfo

            wx.showToast({ title: '保存成功', icon: 'success' })

            setTimeout(() => {
                wx.navigateBack()
            }, 1500)
        } catch (err) {
            console.error('保存失败', err)
            wx.showToast({ title: '保存失败', icon: 'none' })
        } finally {
            this.setData({ loading: false })
        }
    }
})
