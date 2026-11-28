import { get, post, put, del } from '@/utils/request'
import type { PageResult, SysMenu, SysRole, SysUser } from '@/types'

export type { SysMenu, SysRole, SysUser }

// ========== Users ==========

export function getUserList(params: {
  current?: number
  size?: number
  username?: string
  phone?: string
  status?: number
  roleId?: number
}) {
  return get<PageResult<SysUser>>('/users', params)
}

export function getUserDetail(id: number) {
  return get<SysUser>(`/users/${id}`)
}

export function createUser(data: Partial<SysUser> & { password?: string; roleIds?: number[] }) {
  return post('/users', data)
}

export function updateUser(id: number, data: Partial<SysUser> & { roleIds?: number[] }) {
  return put(`/users/${id}`, data)
}

export function deleteUser(id: number) {
  return del(`/users/${id}`)
}

export function batchDeleteUsers(ids: number[]) {
  return del('/users/batch', { ids: ids.join(',') })
}

export function updateUserStatus(id: number, status: number) {
  return put(`/users/${id}/status`, { status })
}

export function resetPassword(id: number, password: string) {
  return put(`/users/${id}/password`, { password })
}

export function assignUserRoles(userId: number, roleIds: number[]) {
  return put(`/users/${userId}/roles`, { roleIds })
}

export function getUserRoles(userId: number) {
  return get<SysRole[]>(`/users/${userId}/roles`)
}

// ========== Roles ==========

export function getRoleList(params?: {
  current?: number
  size?: number
  name?: string
  code?: string
  status?: number
}) {
  return get<PageResult<SysRole>>('/roles', params)
}

export function getAllRoles() {
  return get<SysRole[]>('/roles/all')
}

export function getRoleDetail(id: number) {
  return get<SysRole>(`/roles/${id}`)
}

export function createRole(data: Partial<SysRole>) {
  return post('/roles', data)
}

export function updateRole(id: number, data: Partial<SysRole>) {
  return put(`/roles/${id}`, data)
}

export function deleteRole(id: number) {
  return del(`/roles/${id}`)
}

export function updateRoleStatus(id: number, status: number) {
  return put(`/roles/${id}/status`, { status })
}

export function getRoleMenus(roleId: number) {
  return get<number[]>(`/roles/${roleId}/menus`)
}

export function assignRoleMenus(roleId: number, menuIds: number[]) {
  return put(`/roles/${roleId}/menus`, { menuIds })
}

// ========== Menus ==========

export function getMenuTree() {
  return get<SysMenu[]>('/menus/tree')
}

export function getMenuList(params?: { name?: string; status?: number }) {
  return get<SysMenu[]>('/menus', params)
}

export function getMenuDetail(id: number) {
  return get<SysMenu>(`/menus/${id}`)
}

export function createMenu(data: Partial<SysMenu>) {
  return post('/menus', data)
}

export function updateMenu(id: number, data: Partial<SysMenu>) {
  return put(`/menus/${id}`, data)
}

export function deleteMenu(id: number) {
  return del(`/menus/${id}`)
}

export function updateMenuVisible(id: number, visible: number) {
  return put(`/menus/${id}/visible`, { visible })
}
