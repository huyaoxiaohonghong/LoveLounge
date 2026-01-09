import { get, post, put, del } from '@/utils/request'
import type { PageResult, SysUser, SysRole } from '@/types'

/**
 * 获取用户列表
 */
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

/**
 * 获取用户详情
 */
export function getUserDetail(id: number) {
    return get<SysUser>(`/users/${id}`)
}

/**
 * 创建用户
 */
export function createUser(data: Partial<SysUser> & { password?: string; roleIds?: number[] }) {
    return post('/users', data)
}

/**
 * 更新用户
 */
export function updateUser(id: number, data: Partial<SysUser> & { roleIds?: number[] }) {
    return put(`/users/${id}`, data)
}

/**
 * 删除用户
 */
export function deleteUser(id: number) {
    return del(`/users/${id}`)
}

/**
 * 批量删除用户
 */
export function batchDeleteUsers(ids: number[]) {
    return del('/users/batch', { ids })
}

/**
 * 修改用户状态
 */
export function updateUserStatus(id: number, status: number) {
    return put(`/users/${id}/status`, { status })
}

/**
 * 重置密码
 */
export function resetPassword(id: number, password: string) {
    return put(`/users/${id}/password`, { password })
}

/**
 * 分配用户角色
 */
export function assignUserRoles(userId: number, roleIds: number[]) {
    return put(`/users/${userId}/roles`, { roleIds })
}

/**
 * 获取用户角色
 */
export function getUserRoles(userId: number) {
    return get<SysRole[]>(`/users/${userId}/roles`)
}

// ========== 角色管理 ==========

/**
 * 获取角色列表
 */
export function getRoleList(params?: {
    current?: number
    size?: number
    name?: string
    code?: string
    status?: number
}) {
    return get<PageResult<SysRole>>('/roles', params)
}

/**
 * 获取所有角色（下拉选项用）
 */
export function getAllRoles() {
    return get<SysRole[]>('/roles/all')
}

/**
 * 获取角色详情
 */
export function getRoleDetail(id: number) {
    return get<SysRole>(`/roles/${id}`)
}

/**
 * 创建角色
 */
export function createRole(data: Partial<SysRole>) {
    return post('/roles', data)
}

/**
 * 更新角色
 */
export function updateRole(id: number, data: Partial<SysRole>) {
    return put(`/roles/${id}`, data)
}

/**
 * 删除角色
 */
export function deleteRole(id: number) {
    return del(`/roles/${id}`)
}

/**
 * 修改角色状态
 */
export function updateRoleStatus(id: number, status: number) {
    return put(`/roles/${id}/status`, { status })
}

/**
 * 获取角色权限
 */
export function getRoleMenus(roleId: number) {
    return get<number[]>(`/roles/${roleId}/menus`)
}

/**
 * 分配角色权限
 */
export function assignRoleMenus(roleId: number, menuIds: number[]) {
    return put(`/roles/${roleId}/menus`, { menuIds })
}

// ========== 菜单管理 ==========

export interface SysMenu {
    id: number
    parentId: number
    name: string
    path?: string
    component?: string
    icon?: string
    type: number // 0-目录 1-菜单 2-按钮
    permission?: string
    sort: number
    visible: number
    children?: SysMenu[]
}

/**
 * 获取菜单树
 */
export function getMenuTree() {
    return get<SysMenu[]>('/menus/tree')
}

/**
 * 获取菜单列表
 */
export function getMenuList(params?: { name?: string; status?: number }) {
    return get<SysMenu[]>('/menus', params)
}

/**
 * 获取菜单详情
 */
export function getMenuDetail(id: number) {
    return get<SysMenu>(`/menus/${id}`)
}

/**
 * 创建菜单
 */
export function createMenu(data: Partial<SysMenu>) {
    return post('/menus', data)
}

/**
 * 更新菜单
 */
export function updateMenu(id: number, data: Partial<SysMenu>) {
    return put(`/menus/${id}`, data)
}

/**
 * 删除菜单
 */
export function deleteMenu(id: number) {
    return del(`/menus/${id}`)
}

/**
 * 修改菜单可见性
 */
export function updateMenuVisible(id: number, visible: number) {
    return put(`/menus/${id}/visible`, { visible })
}
