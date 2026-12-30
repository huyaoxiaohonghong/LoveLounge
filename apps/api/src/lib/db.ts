import type {
  CmsFile,
  CocktailBase,
  CocktailCreation,
  CocktailIngredient,
  IngredientItem,
  LoveCard,
  MenuVO,
  SysConfig,
  SysDictData,
  SysDictType,
  SysLog,
  SysRole,
  SysUser
} from '@lovelounge/shared'
import { formatFileSize } from './crypto'
import { formatShanghaiDateTime } from './time'

export function parsePagination(query: Record<string, string | undefined>) {
  const rawCurrent = Number(query.current)
  const rawSize = Number(query.size)
  const current =
    Number.isFinite(rawCurrent) && rawCurrent >= 1
      ? Math.min(10_000, Math.trunc(rawCurrent))
      : 1
  const size =
    Number.isFinite(rawSize) && rawSize >= 1
      ? Math.min(100, Math.trunc(rawSize))
      : 10
  const offset = (current - 1) * size
  return { current, size, offset }
}

export function parsePositiveId(raw: string | undefined): number | null {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : null
}

export function escapeLike(raw: string): string {
  return raw.slice(0, 100).replace(/[\\%_]/g, '\\$&')
}

export function mapUser(row: Record<string, unknown>, roles?: SysRole[]): SysUser {
  return {
    id: Number(row.id),
    username: String(row.username ?? ''),
    nickname: String(row.nickname ?? ''),
    avatar: String(row.avatar ?? ''),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    bio: String(row.bio ?? ''),
    remark: String(row.remark ?? ''),
    status: Number(row.status ?? 1),
    ...(roles ? { roles } : {}),
    createTime: formatShanghaiDateTime(row.create_time),
    updateTime: formatShanghaiDateTime(row.update_time)
  }
}

export function mapRole(row: Record<string, unknown>): SysRole {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    code: String(row.code ?? ''),
    description: String(row.description ?? ''),
    sort: Number(row.sort ?? 0),
    status: Number(row.status ?? 1),
    userCount: row.user_count !== undefined ? Number(row.user_count) : undefined,
    createTime: formatShanghaiDateTime(row.create_time)
  }
}

export function mapMenu(row: Record<string, unknown>): MenuVO {
  return {
    id: Number(row.id),
    parentId: Number(row.parent_id ?? 0),
    name: String(row.name ?? ''),
    path: row.path ? String(row.path) : undefined,
    component: row.component ? String(row.component) : undefined,
    icon: row.icon ? String(row.icon) : undefined,
    type: Number(row.type ?? 0),
    permission: row.permission ? String(row.permission) : undefined,
    sort: Number(row.sort ?? 0),
    visible: Number(row.visible ?? 1)
  }
}

export function buildMenuTree(menus: MenuVO[]): MenuVO[] {
  const map = new Map<number, MenuVO>()
  const sorted = [...menus].sort((a, b) => a.sort - b.sort)
  for (const m of sorted) {
    map.set(m.id, { ...m, children: [] })
  }
  const roots: MenuVO[] = []
  for (const m of sorted) {
    const node = map.get(m.id)!
    if (!m.parentId || m.parentId === 0) {
      roots.push(node)
    } else {
      const parent = map.get(m.parentId)
      if (parent) {
        parent.children = parent.children ?? []
        parent.children.push(node)
      } else {
        roots.push(node)
      }
    }
  }
  // Remove empty children arrays for clean tree rendering
  const stripEmpty = (nodes: MenuVO[]): MenuVO[] =>
    nodes.map((n) => {
      if (n.children && n.children.length > 0) {
        return { ...n, children: stripEmpty(n.children) }
      }
      const { children: _ignored, ...rest } = n
      return rest
    })
  return stripEmpty(roots)
}

export function mapLoveCard(row: Record<string, unknown>): LoveCard {
  const source = String(row.source ?? 'admin') === 'public' ? 'public' : 'admin'
  const guestName = String(row.guest_name ?? '')
  const senderNickname =
    source === 'public'
      ? guestName || undefined
      : row.sender_nickname
        ? String(row.sender_nickname)
        : undefined

  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    recipientName: String(row.recipient_name ?? ''),
    content: String(row.content ?? ''),
    cardStyle: (row.card_style as LoveCard['cardStyle']) ?? 'romantic',
    backgroundColor: String(row.background_color ?? '#FF6B9D'),
    fontStyle: String(row.font_style ?? 'default'),
    isAnonymous: Number(row.is_anonymous ?? 0),
    guestName,
    source,
    likeCount: Number(row.like_count ?? 0),
    viewCount: Number(row.view_count ?? 0),
    status: Number(row.status ?? 1),
    createTime: formatShanghaiDateTime(row.create_time),
    updateTime: formatShanghaiDateTime(row.update_time),
    senderNickname
  }
}

export function mapCocktailBase(row: Record<string, unknown>): CocktailBase {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    nameEn: String(row.name_en ?? ''),
    type: String(row.type ?? ''),
    description: String(row.description ?? ''),
    icon: String(row.icon ?? ''),
    color: String(row.color ?? '#FFFFFF'),
    alcoholContent: Number(row.alcohol_content ?? 0),
    sort: Number(row.sort ?? 0),
    status: Number(row.status ?? 1)
  }
}

export function mapCocktailIngredient(row: Record<string, unknown>): CocktailIngredient {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    nameEn: String(row.name_en ?? ''),
    type: String(row.type ?? ''),
    description: String(row.description ?? ''),
    color: String(row.color ?? '#FFFFFF'),
    icon: String(row.icon ?? ''),
    sort: Number(row.sort ?? 0),
    status: Number(row.status ?? 1)
  }
}

export function mapCocktailCreation(row: Record<string, unknown>): CocktailCreation {
  let ingredients: IngredientItem[] = []
  if (typeof row.ingredients === 'string') {
    try {
      const parsed = JSON.parse(row.ingredients)
      if (Array.isArray(parsed)) ingredients = parsed
    } catch {
      ingredients = []
    }
  } else if (Array.isArray(row.ingredients)) {
    ingredients = row.ingredients as IngredientItem[]
  }

  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    baseId: Number(row.base_id ?? 0),
    baseName: row.base_name ? String(row.base_name) : undefined,
    ingredients,
    imageUrl: String(row.image_url ?? ''),
    imagePrompt: String(row.image_prompt ?? ''),
    loveCardId: row.love_card_id != null ? Number(row.love_card_id) : null,
    likeCount: Number(row.like_count ?? 0),
    viewCount: Number(row.view_count ?? 0),
    status: Number(row.status ?? 1),
    createTime: formatShanghaiDateTime(row.create_time),
    updateTime: formatShanghaiDateTime(row.update_time),
    creatorNickname: row.creator_nickname ? String(row.creator_nickname) : undefined
  }
}

export function mapCmsFile(row: Record<string, unknown>): CmsFile {
  const size = Number(row.size ?? 0)
  const url = String(row.url ?? '')
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    originalName: String(row.original_name ?? row.name ?? ''),
    path: String(row.path ?? ''),
    url,
    thumbnailUrl: String(row.type ?? '').startsWith('image/') ? url : undefined,
    size,
    sizeFormatted: formatFileSize(size),
    type: String(row.type ?? 'application/octet-stream'),
    storageType: 'r2',
    createTime: formatShanghaiDateTime(row.create_time)
  }
}

export function mapSysConfig(row: Record<string, unknown>): SysConfig {
  return {
    id: Number(row.id),
    configKey: String(row.config_key ?? ''),
    configValue: String(row.config_value ?? ''),
    description: String(row.description ?? ''),
    createTime: formatShanghaiDateTime(row.create_time)
  }
}

export function mapDictType(row: Record<string, unknown>): SysDictType {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    code: String(row.code ?? ''),
    description: String(row.description ?? ''),
    status: Number(row.status ?? 1),
    createTime: formatShanghaiDateTime(row.create_time)
  }
}

export function mapDictData(row: Record<string, unknown>): SysDictData {
  return {
    id: Number(row.id),
    dictTypeId: Number(row.dict_type_id),
    label: String(row.label ?? ''),
    value: String(row.value ?? ''),
    sort: Number(row.sort ?? 0),
    status: Number(row.status ?? 1),
    createTime: formatShanghaiDateTime(row.create_time)
  }
}

export function mapSysLog(row: Record<string, unknown>): SysLog {
  return {
    id: Number(row.id),
    userId: row.user_id != null ? Number(row.user_id) : null,
    username: String(row.username ?? ''),
    operation: String(row.operation ?? ''),
    method: String(row.method ?? ''),
    params: String(row.params ?? ''),
    ip: String(row.ip ?? ''),
    duration: Number(row.duration ?? 0),
    status: Number(row.status ?? 1),
    errorMsg: String(row.error_msg ?? ''),
    createTime: formatShanghaiDateTime(row.create_time)
  }
}
