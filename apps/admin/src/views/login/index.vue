<template>
  <div class="login-container">
    <!-- Velvet Nebula Ambient Backdrop -->
    <div class="glow-orbs" aria-hidden="true">
      <div class="orb orb-rose"></div>
      <div class="orb orb-champagne"></div>
      <div class="orb orb-plum"></div>
      <div class="star-grid"></div>
    </div>

    <!-- Split Architectural Atelier Card -->
    <div class="login-shell">
      <!-- Left Editorial Brand Panel -->
      <aside class="brand-panel">
        <div class="brand-top">
          <div class="brand-badge">
            <span class="dot"></span>
            <span>STARLIT ATELIER · ADMIN</span>
          </div>
          <div class="logo-row">
            <div class="logo-wrapper">
              <img src="@/assets/logo.png" alt="LoveLounge Logo" class="logo" />
            </div>
            <div class="wordmark-stack">
              <h1 class="sr-only">LoveLounge</h1>
              <img src="@/assets/wordmark-lovelounge.png" alt="LoveLounge" class="brand-wordmark-img" />
              <p class="en-sub">Velvet Speakeasy &amp; Observatory</p>
            </div>
          </div>
          <h2 class="brand-headline">
            幕后策展，<br />
            <span>雕琢每一份星夜浪漫</span>
          </h2>
          <p class="brand-copy">
            恋与酒歌星夜策展管理台，统一管理恋爱信笺、微醺特调与 3D 星河内容，所有公开更新实时同步至客户端门户。
          </p>
        </div>

        <div class="brand-features">
          <div class="feat-item">
            <span class="feat-num">01</span>
            <div>
              <strong>恋爱卡片 &amp; AI 六风格润色</strong>
              <p>随时发布公开信笺或管理私密草稿</p>
            </div>
          </div>
          <div class="feat-item">
            <span class="feat-num">02</span>
            <div>
              <strong>微醺酒馆 &amp; AI 创意配图</strong>
              <p>配置基酒、精准配方比例与艺术酒图</p>
            </div>
          </div>
          <div class="feat-item">
            <span class="feat-num">03</span>
            <div>
              <strong>3D 星河实时同步 &amp; RBAC 审计</strong>
              <p>多角色权限管控与实时安全会话管理</p>
            </div>
          </div>
        </div>

        <a class="portal-link" :href="portalUrl" target="_blank" rel="noopener noreferrer">
          <span>预览客户端公开门户</span>
          <span>↗</span>
        </a>
      </aside>

      <!-- Right Sign-In Form Panel -->
      <section class="form-panel">
        <div class="form-header">
          <span class="form-kicker">CURATOR SIGN IN</span>
          <h3>登录策展工作台</h3>
          <p>请输入管理员或创作者账号以继续</p>
        </div>

        <a-form
          ref="formRef"
          :model="formState"
          :rules="rules"
          layout="vertical"
          class="login-form"
          @finish="handleLogin"
        >
          <a-form-item label="账号" name="username">
            <a-input
              v-model:value="formState.username"
              size="large"
              placeholder="请输入用户名"
              class="atelier-input"
            >
              <template #prefix>
                <MicroIcon name="user" :size="15" class="input-icon" />
              </template>
            </a-input>
          </a-form-item>

          <a-form-item label="密码" name="password">
            <a-input-password
              v-model:value="formState.password"
              size="large"
              placeholder="请输入密码"
              class="atelier-input"
            >
              <template #prefix>
                <MicroIcon name="lock" :size="15" class="input-icon" />
              </template>
            </a-input-password>
          </a-form-item>

          <div class="form-extra">
            <a-checkbox v-model:checked="rememberMe" class="remember-me">
              记住登录状态
            </a-checkbox>
            <a class="mobile-portal-link" :href="portalUrl" target="_blank" rel="noopener noreferrer">
              客户端门户 ↗
            </a>
          </div>

          <a-form-item v-if="requireTurnstile" label="人机安全验证" class="turnstile-item">
            <div class="login-turnstile-box">
              <TurnstileWidget
                ref="turnstileRef"
                :sitekey="turnstileState.sitekey"
                action="admin_login"
                theme="dark"
                @verify="handleTurnstileVerify"
                @expire="handleTurnstileExpire"
                @error="handleTurnstileError"
              />
            </div>
          </a-form-item>

          <a-form-item>
            <a-button
              type="primary"
              html-type="submit"
              size="large"
              block
              :loading="loading"
              :disabled="requireTurnstile && !turnstileToken"
              class="login-btn"
            >
              <template #icon>
                <MicroIcon name="login" :size="15" />
              </template>
              进入策展工作台
            </a-button>
          </a-form-item>
        </a-form>

        <SliderCaptcha v-model:open="sliderVisible" @verified="handleSliderVerified" />

        <div v-if="isDev" class="login-footer">
          <p>开发环境初始账号：<code>admin</code> / <code>admin123</code></p>
        </div>
      </section>
    </div>

    <div class="copyright">
      <p>© 2026 LoveLounge Atelier · 恋与酒歌星夜策展工坊</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MicroIcon from '@/components/MicroIcon.vue'
import { message } from 'ant-design-vue'
import { useUserStore } from '@/stores/user'
import TurnstileWidget from '@lovelounge/ui/TurnstileWidget.vue'
import SliderCaptcha from '@/components/SliderCaptcha.vue'
import { turnstileState } from '@/utils/turnstile'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const portalUrl = import.meta.env.VITE_PORTAL_URL || 'https://chengduxiaotiantian.cyou'
const isDev = import.meta.env.DEV

const formRef = ref()
const loading = ref(false)
const rememberMe = ref(true)
const turnstileToken = ref('')
const turnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)
const requireTurnstile = computed(
  () => turnstileState.enabled && !turnstileState.verified && Boolean(turnstileState.sitekey)
)

const formState = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

function handleTurnstileVerify(token: string) {
  turnstileToken.value = token
}

function handleTurnstileExpire() {
  turnstileToken.value = ''
}

function handleTurnstileError() {
  turnstileToken.value = ''
}

const sliderVisible = ref(false)
const sliderToken = ref('')

async function submitLoginWithCaptcha(captchaToken: string) {
  try {
    loading.value = true
    await userStore.login(
      formState.username,
      formState.password,
      requireTurnstile.value ? turnstileToken.value : undefined,
      rememberMe.value,
      captchaToken
    )
    message.success('登录成功，欢迎回到策展台')
    const rawRedirect = route.query.redirect
    const redirect =
      typeof rawRedirect === 'string' && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
        ? rawRedirect
        : '/dashboard'
    router.push(redirect)
  } catch (error: any) {
    console.error('Login failed:', error)
    const errMsg = String(error?.response?.data?.message || error?.message || '')
    if (error?.response?.status === 403 && errMsg.includes('人机安全验证')) {
      turnstileState.verified = false
    }
  } finally {
    loading.value = false
    sliderToken.value = ''
    turnstileToken.value = ''
    if (requireTurnstile.value) {
      turnstileRef.value?.reset()
    }
  }
}

function handleSliderVerified(token: string) {
  sliderToken.value = token
  sliderVisible.value = false
  submitLoginWithCaptcha(token)
}

async function handleLogin() {
  if (requireTurnstile.value && !turnstileToken.value) {
    message.warning('请先完成人机安全验证')
    return
  }
  if (!sliderToken.value) {
    sliderVisible.value = true
    return
  }
  await submitLoginWithCaptcha(sliderToken.value)
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.login-container {
  position: relative;
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px 56px;
  background: $bg-pure-black;
  overflow: hidden;
}

.glow-orbs {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;

  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(140px);
    opacity: 0.12;
  }

  .orb-rose {
    width: 580px;
    height: 580px;
    top: -220px;
    right: -120px;
    background: radial-gradient(circle, $primary-color 0%, transparent 72%);
  }

  .orb-champagne {
    width: 500px;
    height: 500px;
    bottom: -200px;
    left: -140px;
    background: radial-gradient(circle, $secondary-color 0%, transparent 72%);
    opacity: 0.08;
  }

  .orb-plum {
    display: none;
  }

  .star-grid {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba($primary-color, 0.14) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.65), transparent 76%);
  }
}

.login-shell {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 940px;
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  border-radius: 16px;
  overflow: hidden;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  box-shadow: 0 32px 84px rgba(0, 0, 0, 0.7);
}

.brand-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 42px 40px;
  background: linear-gradient(160deg, $bg-dark-3 0%, $bg-dark-2 100%);
  border-right: 1px solid $border-color;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba($accent-color, 0.08);
  border: 1px solid rgba($accent-color, 0.24);
  font-size: 10.5px;
  letter-spacing: 1.8px;
  color: $accent-color;
  margin-bottom: 24px;

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $primary-color;
    box-shadow: 0 0 8px $primary-color;
  }
}

.logo-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 26px;

  .logo-wrapper {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    padding: 0;
    overflow: hidden;
    background: linear-gradient(135deg, rgba($primary-color, 0.2), rgba($accent-color, 0.16));
    border: 1px solid rgba($accent-color, 0.3);

    .logo {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  .wordmark-stack {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .brand-wordmark-img {
    height: 36px;
    width: auto;
    max-width: 210px;
    object-fit: contain;
    object-position: left center;
    display: block;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  h1 {
    font-family: $font-display-en;
    font-size: 26px;
    font-weight: 600;
    margin: 0;
    color: $text-primary;
  }

  .en-sub {
    font-family: $font-display-en;
    font-style: italic;
    font-size: 13.5px;
    color: rgba($accent-color, 0.85);
    margin: 0;
  }
}

.brand-headline {
  font-family: $font-serif;
  font-size: 30px;
  line-height: 1.35;
  margin: 0 0 14px;
  color: $text-primary;

  span {
    color: $primary-color;
    font-style: italic;
  }
}

.brand-copy {
  font-size: 13.5px;
  line-height: 1.8;
  color: $text-secondary;
  margin: 0 0 28px;
}

.brand-features {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 28px;

  .feat-item {
    display: flex;
    gap: 12px;
    align-items: flex-start;

    .feat-num {
      font-family: $font-display-en;
      font-style: italic;
      font-size: 15px;
      color: $accent-color;
      line-height: 1.4;
    }

    strong {
      display: block;
      font-size: 13.5px;
      color: $text-primary;
      margin-bottom: 2px;
    }

    p {
      margin: 0;
      font-size: 12.5px;
      color: $text-muted;
    }
  }
}

.portal-link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 16px;
  border-radius: 12px;
  border: 1px solid rgba($accent-color, 0.24);
  background: rgba($accent-color, 0.06);
  color: $accent-color;
  font-size: 13px;
  font-weight: 500;
  transition: all $transition-fast;

  &:hover {
    background: rgba($accent-color, 0.14);
    border-color: rgba($accent-color, 0.52);
    color: $text-primary;
  }
}

.form-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 46px 42px;
}

.form-header {
  margin-bottom: 30px;

  .form-kicker {
    display: inline-block;
    font-size: 11px;
    letter-spacing: 2px;
    color: $accent-color;
    margin-bottom: 8px;
  }

  h3 {
    font-family: $font-serif;
    font-size: 26px;
    margin: 0 0 8px;
    color: $text-primary;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: $text-secondary;
  }
}

.login-form {
  .atelier-input {
    height: 46px;
  }

  .input-icon {
    color: $text-muted;
    font-size: 15px;
    margin-right: 4px;
  }

  .form-extra {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 22px;

    .remember-me {
      color: $text-secondary;
      font-size: 13px;
    }

    .mobile-portal-link {
      display: none;
      font-size: 12.5px;
      color: $accent-color;
    }
  }

  .turnstile-item {
    margin-bottom: 18px;
  }

  .login-turnstile-box {
    padding: 10px 8px;
    border-radius: 10px;
    border: 1px solid $border-color;
    background: #0f0d0c;
  }

  .login-btn {
    height: 48px;
    font-size: 15px;
    font-weight: 600;
    border-radius: 12px;
  }
}

.login-footer {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid rgba($accent-color, 0.12);
  text-align: center;

  p {
    margin: 0;
    font-size: 12.5px;
    color: $text-muted;

    code {
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba($accent-color, 0.12);
      color: $accent-color;
      font-family: $font-mono;
    }
  }
}

.copyright {
  position: relative;
  z-index: 1;
  margin-top: 24px;
  text-align: center;

  p {
    margin: 0;
    font-size: 12px;
    color: $text-muted;
  }
}

@media (max-width: 820px) {
  .login-shell {
    grid-template-columns: 1fr;
    max-width: 440px;
  }

  .brand-panel {
    display: none;
  }

  .form-panel {
    padding: 36px 26px;
  }

  .login-form .form-extra .mobile-portal-link {
    display: inline;
  }
}
</style>
