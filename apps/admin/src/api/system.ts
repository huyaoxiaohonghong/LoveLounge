import { get, post, put, del } from '@/utils/request'
import type {
  AdminDashboardOverview,
  AIGenerationLog,
  PageResult,
  SysConfig,
  SysDictData,
  SysDictType,
  SysLog
} from '@/types'

// ---------- Dashboard Overview ----------

export function getDashboardOverview() {
  return get<AdminDashboardOverview>('/system/overview')
}

// ---------- System Configs ----------

export function getSystemConfigs() {
  return get<SysConfig[]>('/system/configs')
}

export function saveSystemConfigs(configs: Array<{ configKey: string; configValue: string; description?: string }>) {
  return put('/system/configs', configs)
}

export function updateSystemConfig(key: string, configValue: string, description?: string) {
  return put(`/system/configs/${encodeURIComponent(key)}`, { configValue, description })
}

// ---------- Dictionaries ----------

export function getDictTypes() {
  return get<SysDictType[]>('/system/dict/types')
}

export function createDictType(data: Partial<SysDictType>) {
  return post('/system/dict/types', data)
}

export function updateDictType(id: number, data: Partial<SysDictType>) {
  return put(`/system/dict/types/${id}`, data)
}

export function deleteDictType(id: number) {
  return del(`/system/dict/types/${id}`)
}

export function getDictData(dictTypeId: number) {
  return get<SysDictData[]>('/system/dict/data', { dictTypeId })
}

export function createDictData(data: Partial<SysDictData>) {
  return post('/system/dict/data', data)
}

export function updateDictData(id: number, data: Partial<SysDictData>) {
  return put(`/system/dict/data/${id}`, data)
}

export function deleteDictData(id: number) {
  return del(`/system/dict/data/${id}`)
}

// ---------- Operation Logs ----------

export function getOperationLogs(params: {
  current?: number
  size?: number
  username?: string
  status?: number
  startDate?: string
  endDate?: string
}) {
  return get<PageResult<SysLog>>('/system/logs', params)
}

export function cleanOperationLogs() {
  return del('/system/logs/clean')
}

// ---------- AI Generation Logs ----------

export function getAIGenerationLogs(params?: { current?: number; size?: number }) {
  return get<PageResult<AIGenerationLog>>('/system/ai-config/logs', params)
}
