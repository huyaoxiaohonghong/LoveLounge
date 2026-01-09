import { get, post, put, del } from '@/utils/request'
import type { PageResult, CmsArticle } from '@/types'

/**
 * 获取文章列表
 */
export function getArticleList(params: {
    current?: number
    size?: number
    title?: string
    categoryId?: number
    status?: number
}) {
    return get<PageResult<CmsArticle>>('/articles', params)
}

/**
 * 获取文章详情
 */
export function getArticleDetail(id: number) {
    return get<CmsArticle>(`/articles/${id}`)
}

/**
 * 创建文章
 */
export function createArticle(data: Partial<CmsArticle> & { tagIds?: number[] }) {
    return post('/articles', data)
}

/**
 * 更新文章
 */
export function updateArticle(id: number, data: Partial<CmsArticle> & { tagIds?: number[] }) {
    return put(`/articles/${id}`, data)
}

/**
 * 删除文章
 */
export function deleteArticle(id: number) {
    return del(`/articles/${id}`)
}

/**
 * 发布文章
 */
export function publishArticle(id: number) {
    return put(`/articles/${id}/publish`)
}
