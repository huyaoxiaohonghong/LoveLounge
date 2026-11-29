import { get, post, put, del } from '@/utils/request'
import type { LoveCard, PageResult } from '@/types'

export type { LoveCard }

export function getLoveCardList(params: {
  current?: number
  size?: number
  content?: string
  status?: number
  source?: 'public' | 'admin'
  scope?: 'all' | 'mine'
}) {
  return get<PageResult<LoveCard>>('/love-cards', params)
}

export function updateLoveCardStatus(id: number, status: number) {
  return put<{ status: number }>(`/love-cards/${id}/status`, { status })
}

export function getLoveCardDetail(id: number) {
  return get<LoveCard>(`/love-cards/${id}`)
}

export function createLoveCard(data: Partial<LoveCard>) {
  return post('/love-cards', data)
}

export function updateLoveCard(id: number, data: Partial<LoveCard>) {
  return put(`/love-cards/${id}`, data)
}

export function deleteLoveCard(id: number) {
  return del(`/love-cards/${id}`)
}

export function likeLoveCard(id: number) {
  return post(`/love-cards/${id}/like`)
}

export function getLoveCardGalaxyData() {
  return get<LoveCard[]>('/love-cards/galaxy')
}

export function optimizeLoveMessage(message: string, style: string) {
  return post<{ optimizedMessage: string; originalMessage: string }>('/love-cards/optimize-message', {
    message,
    style
  })
}
