import { get, post, put, del } from '@/utils/request'
import type { PageResult } from '@/types'

/**
 * 基酒类型
 */
export interface CocktailBase {
    id: number
    name: string
    nameEn: string
    type: string
    description: string
    icon: string
    color: string
    alcoholContent: number
    sort: number
    status: number
}

/**
 * 配料类型
 */
export interface CocktailIngredient {
    id: number
    name: string
    nameEn: string
    type: string
    description: string
    color: string
    icon: string
    sort: number
    status: number
}

/**
 * 配料项
 */
export interface IngredientItem {
    id: number
    amount: number
    unit: string
    name?: string
}

/**
 * 鸡尾酒创作类型
 */
export interface CocktailCreation {
    id: number
    userId: number
    name: string
    description: string
    baseId: number
    baseName?: string
    ingredients: IngredientItem[]
    imageUrl: string
    imagePrompt: string
    loveCardId?: number
    likeCount: number
    viewCount: number
    status: number
    createTime: string
    creatorNickname?: string
}

/**
 * 获取所有基酒
 */
export function getCocktailBases() {
    return get<CocktailBase[]>('/cocktail/bases')
}

/**
 * 获取所有配料
 */
export function getCocktailIngredients() {
    return get<CocktailIngredient[]>('/cocktail/ingredients')
}

/**
 * 获取创作列表
 */
export function getCocktailCreationList(params: {
    current?: number
    size?: number
    name?: string
    baseId?: number
}) {
    return get<PageResult<CocktailCreation>>('/cocktail/creations', params)
}

/**
 * 获取创作详情
 */
export function getCocktailCreationDetail(id: number) {
    return get<CocktailCreation>(`/cocktail/creations/${id}`)
}

/**
 * 创建鸡尾酒
 */
export function createCocktailCreation(data: Partial<CocktailCreation>) {
    return post<CocktailCreation>('/cocktail/creations', data)
}

/**
 * 更新鸡尾酒
 */
export function updateCocktailCreation(id: number, data: Partial<CocktailCreation>) {
    return put(`/cocktail/creations/${id}`, data)
}

/**
 * 删除鸡尾酒
 */
export function deleteCocktailCreation(id: number) {
    return del(`/cocktail/creations/${id}`)
}

/**
 * 点赞鸡尾酒
 */
export function likeCocktailCreation(id: number) {
    return post(`/cocktail/creations/${id}/like`)
}

/**
 * AI生成鸡尾酒图片
 */
export function generateCocktailImage(data: Partial<CocktailCreation>) {
    return post<{ imageUrl: string; prompt: string }>('/cocktail/generate-image', data)
}

/**
 * 获取3D星球数据
 */
export function getCocktailGalaxyData() {
    return get<CocktailCreation[]>('/cocktail/galaxy')
}
