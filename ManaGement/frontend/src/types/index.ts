// API 响应类型
export interface ApiResponse<T = any> {
    code: number
    message: string
    data: T
    timestamp: number
}

// 分页结果
export interface PageResult<T = any> {
    current: number
    size: number
    total: number
    pages: number
    records: T[]
}

// 登录请求
export interface LoginRequest {
    username: string
    password: string
    captcha?: string
    captchaKey?: string
}

// 登录响应
export interface LoginResponse {
    token: string
}

// 用户信息
export interface LoginUserVO {
    userId: number
    username: string
    nickname: string
    avatar: string
    roles: string[]
    permissions: string[]
    menus: MenuVO[]
}

// 菜单
export interface MenuVO {
    id: number
    parentId: number
    name: string
    path: string
    component: string
    icon: string
    type: number
    permission: string
    sort: number
    visible: number
    children?: MenuVO[]
}

// 用户
export interface SysUser {
    id: number
    username: string
    nickname: string
    avatar: string
    email: string
    phone: string
    status: number
    createTime: string
    updateTime: string
}

// 角色
export interface SysRole {
    id: number
    name: string
    code: string
    description: string
    status: number
    createTime: string
}

// 文章
export interface CmsArticle {
    id: number
    title: string
    summary: string
    content: string
    cover: string
    categoryId: number
    categoryName?: string
    authorId: number
    viewCount: number
    status: number
    isTop: number
    createTime: string
    updateTime: string
}

// 分类
export interface CmsCategory {
    id: number
    name: string
    parentId: number
    sort: number
    status: number
    children?: CmsCategory[]
}

// 标签
export interface CmsTag {
    id: number
    name: string
    color: string
}

// 文件
export interface CmsFile {
    id: number
    name: string
    originalName: string
    path: string
    url: string
    thumbnailUrl?: string
    size: number
    sizeFormatted?: string
    type: string
    storageType: string
    createTime: string
}

// 文件上传结果
export interface FileUploadResult {
    id: number
    name: string
    originalName: string
    url: string
    size: number
    type: string
    storageType: string
}

// 文件统计信息
export interface FileStats {
    totalFiles: number
    totalSize: number
    totalSizeFormatted: string
    localFiles: number
    bitifulFiles: number
    imageFiles: number
    videoFiles: number
    otherFiles: number
}

// 系统配置
export interface SysConfig {
    id: number
    configKey: string
    configValue: string
    description: string
}

// 字典类型
export interface SysDictType {
    id: number
    name: string
    code: string
    description: string
    status: number
}

// 字典数据
export interface SysDictData {
    id: number
    dictTypeId: number
    label: string
    value: string
    sort: number
    status: number
}

// 操作日志
export interface SysLog {
    id: number
    userId: number
    username: string
    operation: string
    method: string
    params: string
    ip: string
    duration: number
    status: number
    errorMsg: string
    createTime: string
}
