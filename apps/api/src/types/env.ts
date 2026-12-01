export interface Bindings {
  DB: D1Database
  CACHE: KVNamespace
  BUCKET: R2Bucket

  // Vars (wrangler.toml)
  APP_ENV?: string
  CORS_ORIGIN?: string
  R2_PUBLIC_URL?: string
  FRONTEND_URL?: string
  GOOGLE_REDIRECT_URI?: string
  TURNSTILE_SITEKEY?: string
  TURNSTILE_HOSTNAMES?: string
  TURNSTILE_WEB_HOSTNAMES?: string
  TURNSTILE_ADMIN_HOSTNAMES?: string

  // Secrets (wrangler secret put / .dev.vars)
  JWT_SECRET?: string
  ENCRYPTION_KEY?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  TURNSTILE_SECRET?: string
}

export interface AuthContextUser {
  userId: number
  username: string
  nickname: string
  avatar: string
  email: string
  phone: string
  bio: string
  roles: string[]
  permissions: string[]
  jti: string
}

export interface AppVariables {
  user?: AuthContextUser
}

export interface AppEnv {
  Bindings: Bindings
  Variables: AppVariables
}
