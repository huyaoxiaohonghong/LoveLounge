import { get, post, put, del } from '@/utils/request'
import type { PageResult } from '@/types'

/**
 * 恋爱卡片类型
 */
export interface LoveCard {
    id: number
    userId: number
    recipientName: string
    content: string
    cardStyle: 'romantic' | 'cute' | 'elegant' | 'simple'
    backgroundColor: string
    fontStyle: string
    isAnonymous: number
    likeCount: number
    viewCount: number
    status: number
    createTime: string
    senderNickname?: string
}

/**
 * 获取卡片列表
 */
export function getLoveCardList(params: {
    current?: number
    size?: number
    content?: string
    status?: number
}) {
    return get<PageResult<LoveCard>>('/love-cards', params)
}

/**
 * 获取卡片详情
 */
export function getLoveCardDetail(id: number) {
    return get<LoveCard>(`/love-cards/${id}`)
}

/**
 * 创建卡片
 */
export function createLoveCard(data: Partial<LoveCard>) {
    return post('/love-cards', data)
}

/**
 * 更新卡片
 */
export function updateLoveCard(id: number, data: Partial<LoveCard>) {
    return put(`/love-cards/${id}`, data)
}

/**
 * 删除卡片
 */
export function deleteLoveCard(id: number) {
    return del(`/love-cards/${id}`)
}

/**
 * 点赞卡片
 */
export function likeLoveCard(id: number) {
    return post(`/love-cards/${id}/like`)
}

/**
 * 获取3D星球数据
 */
export function getLoveCardGalaxyData() {
    return get<LoveCard[]>('/love-cards/galaxy')
}

/**
 * AI 优化留言风格
 */
export function optimizeLoveMessage(message: string, style: string) {
    return post<{ optimizedMessage: string; originalMessage: string }>('/love-cards/optimize-message', {
        message,
        style
    })
}
