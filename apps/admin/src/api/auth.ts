import { get, post, put } from '@/utils/request'
import type { LoginRequest, LoginResponse, LoginUserVO, SysLog } from '@/types'

export function login(data: LoginRequest & { rememberMe?: boolean }) {
  return post<LoginResponse>('/auth/login', data)
}

export function getUserInfo() {
  return get<LoginUserVO>('/auth/info')
}

export function logout() {
  return post('/auth/logout')
}

export function updateProfile(data: {
  nickname?: string
  email?: string
  phone?: string
  bio?: string
  avatar?: string
}) {
  return put('/auth/profile', data)
}

export function uploadAvatar(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return post<{ url: string }>('/auth/avatar', formData)
}

export function changePassword(data: { oldPassword: string; newPassword: string }) {
  return put('/auth/password', data)
}

export interface PersonalStats {
  loveCardCount: number
  cocktailCount: number
  totalLikes: number
  totalViews: number
  joinedDays: number
  recentLogs: SysLog[]
}

export function getPersonalStats() {
  return get<PersonalStats>('/auth/stats')
}
