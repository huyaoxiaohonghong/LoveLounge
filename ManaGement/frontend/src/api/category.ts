import { get, post, put, del } from '@/utils/request'
import type { CmsCategory } from '@/types'

/**
 * 获取分类列表（树形）
 */
export function getCategoryList() {
    return get<CmsCategory[]>('/categories')
}

/**
 * 获取分类详情
 */
export function getCategoryDetail(id: number) {
    return get<CmsCategory>(`/categories/${id}`)
}

/**
 * 创建分类
 */
export function createCategory(data: Partial<CmsCategory>) {
    return post('/categories', data)
}

/**
 * 更新分类
 */
export function updateCategory(id: number, data: Partial<CmsCategory>) {
    return put(`/categories/${id}`, data)
}

/**
 * 删除分类
 */
export function deleteCategory(id: number) {
    return del(`/categories/${id}`)
}
