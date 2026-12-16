// ============================================================
// LoveLounge Shared Types & Domain Contracts
// Shared between Cloudflare Workers API & Cloudflare Pages Web
// ============================================================

export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
  timestamp: number
}

export interface PageResult<T = unknown> {
  current: number
  size: number
  total: number
  pages: number
  records: T[]
}

// ---------- Auth & RBAC ----------

export interface LoginRequest {
  username: string
  password: string
  captchaToken?: string
  'cf-turnstile-response'?: string
}

export interface SliderTrailPoint {
  x: number
  y: number
  t: number
}

export interface SliderCaptchaChallenge {
  captchaId: string
  backgroundImage: string
  pieceImage: string
  width: number
  height: number
  pieceSize: number
  y: number
  expiresIn: number
}

export interface SliderCaptchaVerifyRequest {
  captchaId: string
  x: number
  durationMs: number
  trail: SliderTrailPoint[]
}

export interface SliderCaptchaVerifyResponse {
  captchaToken: string
  expiresIn: number
}

export interface TurnstileStatusResponse {
  enabled: boolean
  verified: boolean
  sitekey: string
  expiresAt?: string | null
}

export interface LoginResponse {
  token: string
}

export interface MenuVO {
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
  children?: MenuVO[]
}

export interface LoginUserVO {
  userId: number
  username: string
  nickname: string
  avatar: string
  email?: string
  phone?: string
  bio?: string
  roles: string[]
  permissions: string[]
  menus: MenuVO[]
}

export interface SysUser {
  id: number
  username: string
  nickname: string
  avatar: string
  email: string
  phone: string
  bio?: string
  remark?: string
  status: number
  roles?: SysRole[]
  createTime: string
  updateTime: string
}

export interface SysRole {
  id: number
  name: string
  code: string
  description: string
  sort?: number
  status: number
  userCount?: number
  createTime: string
}

export type SysMenu = MenuVO

// ---------- Love Card ----------

export type LoveCardStyle = 'romantic' | 'cute' | 'elegant' | 'simple'
export type OptimizeMessageStyle =
  | 'ancient'
  | 'romantic'
  | 'sweet'
  | 'literary'
  | 'humorous'
  | 'poetic'

export interface LoveCard {
  id: number
  userId: number
  recipientName: string
  content: string
  cardStyle: LoveCardStyle
  backgroundColor: string
  fontStyle: string
  isAnonymous: number
  guestName?: string
  source?: 'admin' | 'public'
  likeCount: number
  viewCount: number
  status: number // 0-隐藏 1-公开 2-待审核
  createTime: string
  updateTime?: string
  senderNickname?: string
}

// ---------- Cocktail / Bar ----------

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

export interface IngredientItem {
  id: number
  amount: number
  unit: string
  name?: string
}

export interface CocktailCreation {
  id: number
  userId: number
  name: string
  description: string
  baseId: number
  baseName?: string
  baseNameEn?: string
  baseColor?: string
  alcoholContent?: number
  ingredients: IngredientItem[]
  imageUrl: string
  imagePrompt: string
  loveCardId?: number | null
  likeCount: number
  viewCount: number
  status: number
  createTime: string
  updateTime?: string
  creatorNickname?: string
}

// ---------- Files / Cloudflare R2 ----------

export type StorageType = 'r2'

export interface CmsFile {
  id: number
  name: string
  originalName: string
  path: string
  url: string
  thumbnailUrl?: string
  size: number
  sizeFormatted?: string
  type: string
  storageType: StorageType
  createTime: string
}

export interface FileUploadResult {
  id: number
  name: string
  originalName: string
  url: string
  size: number
  type: string
  storageType: StorageType
}

export interface FileStats {
  totalFiles: number
  totalSize: number
  totalSizeFormatted: string
  r2Files: number
  imageFiles: number
  videoFiles: number
  otherFiles: number
}

// ---------- AI Config & Logs ----------

export interface AIModelInfo {
  id: string
  name: string
  description?: string
}

export interface AIConfigItem {
  baseUrl: string
  apiKey: string
  model: string
  models: AIModelInfo[]
}

export interface AIConfigResponse {
  text: AIConfigItem
  image: AIConfigItem
}

export interface AIGenerationLog {
  id: number
  cocktailId?: number | null
  cocktailName?: string
  inputDescription?: string
  generatedPrompt?: string
  imageUrl?: string
  textModel?: string
  imageModel?: string
  generationTimeMs?: number
  status: number
  errorMessage?: string
  userId?: number
  createTime: string
}

export interface GeminiOAuthStatus {
  authorized: boolean
  email?: string
  name?: string
  picture?: string
  textModel?: string
  imageModel?: string
  expiresAt?: string
}

// ---------- System Settings ----------

export interface SysConfig {
  id: number
  configKey: string
  configValue: string
  description: string
  createTime?: string
}

export interface SysDictType {
  id: number
  name: string
  code: string
  description: string
  status: number
  createTime?: string
}

export interface SysDictData {
  id: number
  dictTypeId: number
  label: string
  value: string
  sort: number
  status: number
  createTime?: string
}

export interface SysLog {
  id: number
  userId?: number | null
  username?: string
  operation: string
  method: string
  params?: string
  ip?: string
  duration: number
  status: number
  errorMsg?: string
  createTime: string
}

// ---------- Public Portal (No Auth Required) ----------

export interface PairedCardPreview {
  id: number
  recipientName: string
  excerpt: string
  senderName: string
  cardStyle: LoveCardStyle
  backgroundColor: string
}

export interface PairedCocktailPreview {
  id: number
  name: string
  baseName: string
  baseColor: string
}

export interface PublicLoveCard {
  id: number
  recipientName: string
  content: string
  cardStyle: LoveCardStyle
  backgroundColor: string
  fontStyle: string
  isAnonymous: number
  likeCount: number
  viewCount: number
  senderName: string
  pairedCocktail?: PairedCocktailPreview | null
  createTime: string
}

export interface PublicCocktailCreation {
  id: number
  name: string
  description: string
  baseId: number
  baseName: string
  baseNameEn: string
  baseColor: string
  alcoholContent: number
  ingredients: IngredientItem[]
  imageUrl: string
  loveCardId?: number | null
  pairedCard?: PairedCardPreview | null
  likeCount: number
  viewCount: number
  creatorName: string
  createTime: string
}

export type MoodType = 'romantic' | 'healing' | 'passionate' | 'nostalgic'
export type FlavorType = 'citrus' | 'fruity' | 'sparkling' | 'rich'
export type StrengthType = 'light' | 'balanced' | 'strong'

export interface MoodMatchRequest {
  mood: MoodType
  flavor: FlavorType
  strength: StrengthType
}

export interface MoodMatchResponse {
  cocktail: PublicCocktailCreation | null
  loveCard: PublicLoveCard | null
  matchScore: number
  bartenderNote: string
  aiPowered: boolean
}

export interface PortalSiteInfo {
  name: string
  description: string
  allowPublicCardSubmit: boolean
  publicCardAutoApprove: boolean
}

export interface PublicLoveCardSubmitRequest {
  recipientName?: string
  content: string
  cardStyle?: LoveCardStyle
  backgroundColor?: string
  isAnonymous?: number
  guestName?: string
  website?: string // honeypot anti-bot field
  'cf-turnstile-response'?: string
}

export interface PublicLoveCardSubmitResponse {
  id: number
  status: number
  published: boolean
  card?: PublicLoveCard
}

export interface DashboardDailyPoint {
  date: string
  loveCards: number
  cocktails: number
  operations: number
}

export interface DashboardBaseShare {
  id: number
  name: string
  color: string
  count: number
}

export interface AdminDashboardOverview {
  loveCards: {
    total: number
    published: number
    pending: number
    hidden: number
    publicSubmitted: number
  }
  cocktails: {
    total: number
    published: number
    hidden: number
  }
  engagement: {
    totalLikes: number
    totalViews: number
  }
  users: {
    total: number
    active: number
  }
  storage: {
    totalFiles: number
    totalSize: number
    totalSizeFormatted: string
  }
  ai: {
    totalGenerations: number
    successGenerations: number
  }
  trend: DashboardDailyPoint[]
  baseDistribution: DashboardBaseShare[]
}

export interface PortalStats {
  loveCardCount: number
  cocktailCount: number
  totalLikes: number
  totalViews: number
  baseCount: number
}

export interface PortalOverview {
  site: PortalSiteInfo
  stats: PortalStats
  loveCards: PublicLoveCard[]
  cocktails: PublicCocktailCreation[]
  bases: CocktailBase[]
  ingredients: CocktailIngredient[]
}

export * from './galaxyEngine'
