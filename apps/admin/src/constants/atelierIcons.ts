export type AtelierIconKey =
  | 'galaxy'
  | 'love-card'
  | 'cocktail'
  | 'user'
  | 'team'
  | 'role'
  | 'menu'
  | 'settings'
  | 'config'
  | 'ai'
  | 'file'
  | 'dict'
  | 'log'
  | 'folder'
  | 'storage'
  | 'archive'
  | 'oauth'
  | 'palette'

export interface AtelierMenuIconOption {
  value: string
  key: AtelierIconKey
  label: string
  source: 'Nano Banana 3'
}

const LEGACY_ICON_KEY_MAP: Record<string, AtelierIconKey> = {
  GlobalOutlined: 'galaxy',
  DashboardOutlined: 'galaxy',
  HeartOutlined: 'love-card',
  CoffeeOutlined: 'cocktail',
  UserOutlined: 'user',
  TeamOutlined: 'team',
  SafetyCertificateOutlined: 'role',
  MenuOutlined: 'menu',
  SettingOutlined: 'settings',
  SettingFilled: 'settings',
  ToolOutlined: 'config',
  RobotOutlined: 'ai',
  FileImageOutlined: 'file',
  PictureOutlined: 'file',
  BookOutlined: 'dict',
  ReadOutlined: 'dict',
  FileSearchOutlined: 'log',
  FileTextOutlined: 'log',
  FolderOutlined: 'folder',
  AppstoreOutlined: 'folder',
  TagsOutlined: 'folder',
  CloudOutlined: 'storage',
  CloudServerOutlined: 'storage',
  CloudUploadOutlined: 'archive',
  SkinOutlined: 'palette'
}

const VALID_SEMANTIC_KEYS = new Set<AtelierIconKey>([
  'galaxy',
  'love-card',
  'cocktail',
  'user',
  'team',
  'role',
  'menu',
  'settings',
  'config',
  'ai',
  'file',
  'dict',
  'log',
  'folder',
  'storage',
  'archive',
  'oauth',
  'palette'
])

export function resolveAtelierIconKey(name?: string | null): AtelierIconKey {
  if (!name) return 'galaxy'
  const trimmed = name.trim()
  if (LEGACY_ICON_KEY_MAP[trimmed]) return LEGACY_ICON_KEY_MAP[trimmed]
  if (VALID_SEMANTIC_KEYS.has(trimmed as AtelierIconKey)) {
    return trimmed as AtelierIconKey
  }
  return 'galaxy'
}

export const ATELIER_MENU_ICON_OPTIONS: AtelierMenuIconOption[] = [
  { value: 'GlobalOutlined', key: 'galaxy', label: '恋与酒歌 · 星河仪轨', source: 'Nano Banana 3' },
  { value: 'HeartOutlined', key: 'love-card', label: '恋爱卡片 · 宝石心印', source: 'Nano Banana 3' },
  { value: 'CoffeeOutlined', key: 'cocktail', label: '酒馆管理 · 水晶碟杯', source: 'Nano Banana 3' },
  { value: 'UserOutlined', key: 'user', label: '用户管理 · 勋章侧影', source: 'Nano Banana 3' },
  { value: 'TeamOutlined', key: 'team', label: '用户列表 · 双星策展', source: 'Nano Banana 3' },
  { value: 'SafetyCertificateOutlined', key: 'role', label: '角色管理 · 星辰纹章', source: 'Nano Banana 3' },
  { value: 'MenuOutlined', key: 'menu', label: '菜单管理 · 鎏金条目', source: 'Nano Banana 3' },
  { value: 'SettingOutlined', key: 'settings', label: '系统设置 · 精密星轮', source: 'Nano Banana 3' },
  { value: 'ToolOutlined', key: 'config', label: '系统配置 · 工坊卡尺', source: 'Nano Banana 3' },
  { value: 'RobotOutlined', key: 'ai', label: 'AI 配置 · 星芒棱镜', source: 'Nano Banana 3' },
  { value: 'FileImageOutlined', key: 'file', label: '文件管理 · 银盐胶片', source: 'Nano Banana 3' },
  { value: 'BookOutlined', key: 'dict', label: '数据字典 · 烫金典籍', source: 'Nano Banana 3' },
  { value: 'FileSearchOutlined', key: 'log', label: '操作日志 · 星盘检视', source: 'Nano Banana 3' }
]
