import { get, post, put, del } from '@/utils/request'
import type { CmsTag } from '@/types'

/**
 * 获取标签列表
 */
export function getTagList() {
    return get<CmsTag[]>('/tags')
}

/**
 * 创建标签
 */
export function createTag(data: Partial<CmsTag>) {
    return post('/tags', data)
}

/**
 * 更新标签
 */
export function updateTag(id: number, data: Partial<CmsTag>) {
    return put(`/tags/${id}`, data)
}

/**
 * 删除标签
 */
export function deleteTag(id: number) {
    return del(`/tags/${id}`)
}
