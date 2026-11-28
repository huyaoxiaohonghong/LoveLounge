<template>
  <div class="login-container">
    <!-- 背景粒子 -->
    <div class="bg-particles">
      <div class="particle particle-1"></div>
      <div class="particle particle-2"></div>
      <div class="particle particle-3"></div>
      <div class="particle particle-4"></div>
      <div class="particle particle-5"></div>
    </div>

    <!-- 光晕效果 -->
    <div class="glow-orbs">
      <div class="orb orb-primary"></div>
      <div class="orb orb-secondary"></div>
      <div class="orb orb-accent"></div>
    </div>

    <!-- 访问客户端门户（独立站点） -->
    <a class="back-portal-link" :href="portalUrl" target="_blank" rel="noopener noreferrer">
      <ArrowLeftOutlined />
      <span>访问客户端门户</span>
    </a>

    <!-- 登录卡片 -->
    <div class="login-card">
      <!-- Logo -->
      <div class="login-header">
        <div class="logo-wrapper">
          <img src="@/assets/logo.svg" alt="logo" class="logo" />
        </div>
        <h1>LoveLounge</h1>
        <p>恋与酒歌 · Cloudflare 边缘管理系统</p>
      </div>

      <!-- 登录表单 -->
      <a-form
        ref="formRef"
        :model="formState"
        :rules="rules"
        class="login-form"
        @finish="handleLogin"
      >
        <a-form-item name="username">
          <a-input
            v-model:value="formState.username"
            size="large"
            placeholder="请输入用户名"
            class="glass-input"
          >
            <template #prefix>
              <UserOutlined class="input-icon" />
            </template>
          </a-input>
        </a-form-item>

        <a-form-item name="password">
          <a-input-password
            v-model:value="formState.password"
            size="large"
            placeholder="请输入密码"
            class="glass-input"
          >
            <template #prefix>
              <LockOutlined class="input-icon" />
            </template>
          </a-input-password>
        </a-form-item>

        <a-form-item>
          <a-checkbox v-model:checked="rememberMe" class="remember-me">
            记住我
          </a-checkbox>
        </a-form-item>

        <a-form-item>
          <a-button
            type="primary"
            html-type="submit"
            size="large"
            block
            :loading="loading"
            class="login-btn"
          >
            <template #icon>
              <LoginOutlined />
            </template>
            登录
          </a-button>
        </a-form-item>
      </a-form>

      <!-- 底部提示 -->
      <div class="login-footer">
        <p>默认账号: <code>admin</code> / <code>admin123</code></p>
      </div>
    </div>

    <!-- 版权信息 -->
    <div class="copyright">
      <p>© 2026 LoveLounge. Powered by Cloudflare Workers &amp; Pages.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeftOutlined, UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const portalUrl = import.meta.env.VITE_PORTAL_URL || 'https://lovelounge-web.pages.dev'

const formRef = ref()
const loading = ref(false)
const rememberMe = ref(false)

const formState = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function handleLogin() {
  try {
    loading.value = true
    await userStore.login(formState.username, formState.password)
    message.success('登录成功，欢迎回来！')
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/dashboard'
    router.push(redirect)
  } catch (error: any) {
    console.error('Login failed:', error)
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.login-container {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: $bg-pure-black;
  position: relative;
  overflow: hidden;
  padding: 20px;
}

.back-portal-link {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid $glass-border;
  color: $text-secondary;
  font-size: 13px;
  backdrop-filter: blur(12px);
  transition: all 0.2s ease;

  &:hover {
    color: $text-primary;
    border-color: rgba($primary-color, 0.6);
    background: rgba($primary-color, 0.16);
  }
}

// 背景粒子
.bg-particles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;

  .particle {
    position: absolute;
    width: 2px;
    height: 2px;
    background: rgba(255, 255, 255, 0.5);
    border-radius: 50%;
    animation: float 20s infinite;

    &::before {
      content: '';
      position: absolute;
      width: 100%;
      height: 100%;
      background: inherit;
      box-shadow: 0 0 10px currentColor;
    }
  }

  .particle-1 { top: 10%; left: 20%; animation-delay: 0s; }
  .particle-2 { top: 30%; left: 80%; animation-delay: 2s; }
  .particle-3 { top: 70%; left: 15%; animation-delay: 4s; }
  .particle-4 { top: 50%; left: 50%; animation-delay: 6s; }
  .particle-5 { top: 85%; left: 70%; animation-delay: 8s; }
}

// 光晕效果
.glow-orbs {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;

  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(100px);
    opacity: 0.4;
  }

  .orb-primary {
    width: 600px;
    height: 600px;
    background: radial-gradient(circle, $primary-color 0%, transparent 70%);
    top: -200px;
    right: -150px;
    animation: pulse-slow 8s ease-in-out infinite;
  }

  .orb-secondary {
    width: 500px;
    height: 500px;
    background: radial-gradient(circle, $secondary-color 0%, transparent 70%);
    bottom: -150px;
    left: -150px;
    animation: pulse-slow 10s ease-in-out infinite reverse;
  }

  .orb-accent {
    width: 300px;
    height: 300px;
    background: radial-gradient(circle, $accent-color 0%, transparent 70%);
    top: 40%;
    left: 60%;
    animation: pulse-slow 12s ease-in-out infinite;
  }
}

@keyframes pulse-slow {
  0%, 100% {
    transform: scale(1);
    opacity: 0.4;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.6;
  }
}

@keyframes float {
  0%, 100% {
    transform: translate(0, 0);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translate(100px, -100vh);
    opacity: 0;
  }
}

// 登录卡片
.login-card {
  width: 100%;
  max-width: 420px;
  padding: 48px 40px;
  background: $glass-bg;
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid $glass-border;
  border-radius: 24px;
  box-shadow: 
    $glass-shadow,
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  z-index: 10;
  animation: slideUp 0.6s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.login-header {
  text-align: center;
  margin-bottom: 40px;

  .logo-wrapper {
    width: 80px;
    height: 80px;
    margin: 0 auto 20px;
    padding: 16px;
    background: rgba($primary-color, 0.15);
    border-radius: 24px;
    border: 1px solid rgba($primary-color, 0.3);
    box-shadow: $glow-primary;
    
    .logo {
      width: 100%;
      height: 100%;
      filter: drop-shadow(0 0 10px rgba($primary-color, 0.5));
    }
  }

  h1 {
    font-size: 32px;
    font-weight: 700;
    font-family: $font-heading;
    color: $text-primary;
    margin: 0 0 8px;
    text-shadow: $text-glow;
  }

  p {
    font-size: 16px;
    color: $text-secondary;
    margin: 0;
  }
}

.login-form {
  .glass-input {
    background: rgba(255, 255, 255, 0.05) !important;
    border: 1px solid $glass-border !important;
    border-radius: 12px !important;
    height: 52px;
    
    :deep(.ant-input) {
      background: transparent !important;
      color: $text-primary;
      font-size: 16px;
      
      &::placeholder {
        color: $text-muted;
      }
    }
    
    :deep(.ant-input-password-icon) {
      color: $text-muted;
      
      &:hover {
        color: $text-secondary;
      }
    }

    &:hover, &:focus-within {
      border-color: $primary-color !important;
      box-shadow: 0 0 0 2px rgba($primary-color, 0.15), $glow-primary;
    }
  }

  .input-icon {
    color: $text-muted;
    font-size: 18px;
  }

  .remember-me {
    color: $text-secondary;
    
    :deep(.ant-checkbox-inner) {
      background: rgba(255, 255, 255, 0.05);
      border-color: $glass-border;
    }
    
    :deep(.ant-checkbox-checked .ant-checkbox-inner) {
      background: $primary-color;
      border-color: $primary-color;
    }
  }

  .login-btn {
    height: 52px;
    font-size: 18px;
    font-weight: 600;
    border-radius: 12px;
    background: linear-gradient(135deg, $primary-color 0%, $primary-light 100%) !important;
    border: none !important;
    box-shadow: $glow-primary;
    transition: all 0.3s ease;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 0 40px rgba($primary-color, 0.6);
    }

    &:active {
      transform: translateY(0);
    }
  }
}

.login-footer {
  text-align: center;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid $glass-border;

  p {
    font-size: 13px;
    color: $text-muted;
    margin: 0;

    code {
      background: rgba(255, 255, 255, 0.1);
      padding: 2px 8px;
      border-radius: 4px;
      font-family: $font-mono;
      color: $accent-color;
    }
  }
}

.copyright {
  position: absolute;
  bottom: 24px;
  text-align: center;

  p {
    font-size: 13px;
    color: $text-muted;
    margin: 0;
  }
}

// 响应式
@media (max-width: 480px) {
  .login-card {
    padding: 32px 24px;
    margin: 16px;
  }

  .login-header h1 {
    font-size: 26px;
  }
}
</style>
