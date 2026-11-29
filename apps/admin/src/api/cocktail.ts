import { get, post, put, del } from '@/utils/request'
import type {
  CocktailBase,
  CocktailCreation,
  CocktailIngredient,
  IngredientItem,
  PageResult
} from '@/types'

export type { CocktailBase, CocktailCreation, CocktailIngredient, IngredientItem }

export function getCocktailBases(includeAll = false) {
  return get<CocktailBase[]>('/cocktail/bases', includeAll ? { includeAll: 1 } : undefined)
}

export function createCocktailBase(data: Partial<CocktailBase>) {
  return post<{ id: number }>('/cocktail/bases', data)
}

export function updateCocktailBase(id: number, data: Partial<CocktailBase>) {
  return put(`/cocktail/bases/${id}`, data)
}

export function deleteCocktailBase(id: number) {
  return del(`/cocktail/bases/${id}`)
}

export function getCocktailIngredients(includeAll = false) {
  return get<CocktailIngredient[]>('/cocktail/ingredients', includeAll ? { includeAll: 1 } : undefined)
}

export function createCocktailIngredient(data: Partial<CocktailIngredient>) {
  return post<{ id: number }>('/cocktail/ingredients', data)
}

export function updateCocktailIngredient(id: number, data: Partial<CocktailIngredient>) {
  return put(`/cocktail/ingredients/${id}`, data)
}

export function deleteCocktailIngredient(id: number) {
  return del(`/cocktail/ingredients/${id}`)
}

export function getCocktailCreationList(params: {
  current?: number
  size?: number
  name?: string
  baseId?: number
  status?: number
  scope?: 'all' | 'mine'
}) {
  return get<PageResult<CocktailCreation>>('/cocktail/creations', params)
}

export function updateCocktailStatus(id: number, status: number) {
  return put<{ status: number }>(`/cocktail/creations/${id}/status`, { status })
}

export function getCocktailCreationDetail(id: number) {
  return get<CocktailCreation>(`/cocktail/creations/${id}`)
}

export function createCocktailCreation(data: Partial<CocktailCreation>) {
  return post<CocktailCreation>('/cocktail/creations', data)
}

export function updateCocktailCreation(id: number, data: Partial<CocktailCreation>) {
  return put(`/cocktail/creations/${id}`, data)
}

export function deleteCocktailCreation(id: number) {
  return del(`/cocktail/creations/${id}`)
}

export function likeCocktailCreation(id: number) {
  return post(`/cocktail/creations/${id}/like`)
}

export function generateCocktailImage(data: Partial<CocktailCreation>) {
  return post<{ imageUrl: string; prompt: string }>('/cocktail/generate-image', data)
}

export function getCocktailGalaxyData() {
  return get<CocktailCreation[]>('/cocktail/galaxy')
}
