<template>
  <transition name="gate-fade">
    <div v-if="!passed" class="security-gate" role="dialog" aria-modal="true" aria-label="管理端人机安全验证">
      <div class="gate-card">
        <div class="gate-top-rule" aria-hidden="true"></div>

        <div class="gate-eyebrow">
          <span class="gate-dot"></span>
          <span>CLOUDFLARE SECURITY · ATELIER ACCESS GATE</span>
        </div>

        <h1 class="gate-title">LoveLounge 管理控制台</h1>
        <p class="gate-subtitle">
          {{
            checkingStatus
              ? '正在确认您的策展台安全通行凭证...'
              : verifying
                ? '正在通过 Cloudflare 边缘节点校验人机令牌...'
                : '为防止恶意扫描与自动化撞库，进入策展工作台前请先完成 Cloudflare 人机验证。'
          }}
        </p>

        <div v-if="checkingStatus" class="gate-checking">
          <span class="gate-spinner" aria-hidden="true"></span>
          <span>校验会话状态中</span>
        </div>

        <div v-else class="gate-widget-zone">
          <TurnstileWidget
            v-if="effectiveSitekey"
            ref="widgetRef"
            :sitekey="effectiveSitekey"
            action="admin_entry"
            theme="dark"
            @verify="handleToken"
            @expire="handleExpire"
            @error="handleWidgetError"
          />

          <div v-if="verifying" class="gate-verifying">
            <span class="gate-spinner" aria-hidden="true"></span>
            <span>正在验证并签发管理端通行证...</span>
          </div>

          <div v-if="!effectiveSitekey && !errorMsg" class="gate-error">
            <span>安全验证配置暂不可用，请点击重试连接服务。</span>
            <button type="button" class="gate-retry-btn" :disabled="checkingStatus" @click="retryGate">
              重新检查
            </button>
          </div>

          <div v-if="errorMsg" class="gate-error">
            <span>{{ errorMsg }}</span>
            <button type="button" class="gate-retry-btn" :disabled="verifying" @click="retryGate">
              重新验证
            </button>
          </div>
        </div>

        <div class="gate-foot">
          <span>PROTECTED BY CLOUDFLARE TURNSTILE</span>
          <span>ADMIN EDGE GATE</span>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TurnstileWidget from '@lovelounge/ui/TurnstileWidget.vue'
import {
  getAdminTurnstileStatus,
  turnstileState,
  verifyAdminTurnstileEntry
} from '@/utils/turnstile'

const emit = defineEmits<{
  (e: 'verified', payload: { enabled: boolean; sitekey: string }): void
}>()

const passed = ref(false)
const checkingStatus = ref(true)
const statusFailed = ref(false)
const verifying = ref(false)
const errorMsg = ref('')
const widgetRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)

const effectiveSitekey = computed(() => turnstileState.sitekey)

async function checkStatus() {
  checkingStatus.value = true
  statusFailed.value = false
  errorMsg.value = ''
  try {
    const status = await getAdminTurnstileStatus()
    turnstileState.enabled = status.enabled
    turnstileState.verified = Boolean(status.verified)
    if (status.sitekey) {
      turnstileState.sitekey = status.sitekey
    }
    if (!status.enabled || status.verified) {
      passed.value = true
      emit('verified', { enabled: status.enabled, sitekey: turnstileState.sitekey })
      return
    }
  } catch (err) {
    // Fail closed if status check fails; let user still verify or retry
    statusFailed.value = true
    turnstileState.enabled = true
    turnstileState.verified = false
    errorMsg.value =
      err instanceof Error ? err.message : '安全状态检查波动，请完成下方人机验证或点击重试'
  } finally {
    checkingStatus.value = false
  }
}

async function handleToken(token: string) {
  if (verifying.value) return
  verifying.value = true
  errorMsg.value = ''
  try {
    await verifyAdminTurnstileEntry(token)
    turnstileState.enabled = true
    turnstileState.verified = true
    passed.value = true
    emit('verified', { enabled: true, sitekey: effectiveSitekey.value })
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '人机安全验证失败，请重试'
    widgetRef.value?.reset()
  } finally {
    verifying.value = false
  }
}

function handleExpire() {
  errorMsg.value = '验证令牌已过期，请重新完成人机验证'
  widgetRef.value?.reset()
}

function handleWidgetError() {
  if (!errorMsg.value) {
    errorMsg.value = '安全组件校验遇到波动，请点击「重新验证」重试'
  }
}

function retryGate() {
  errorMsg.value = ''
  if (statusFailed.value || !effectiveSitekey.value) {
    checkStatus()
  } else {
    widgetRef.value?.reset()
  }
}

onMounted(() => {
  checkStatus()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.security-gate {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: radial-gradient(circle at 50% 18%, rgba(216, 178, 124, 0.08), transparent 52%),
    $bg-pure-black;
}

.gate-card {
  position: relative;
  width: 100%;
  max-width: 460px;
  padding: 36px 32px 26px;
  border-radius: 14px;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  box-shadow: 0 36px 96px rgba(0, 0, 0, 0.78);
  text-align: center;
  overflow: hidden;
}

.gate-top-rule {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, $primary-color, transparent);
  opacity: 0.75;
}

.gate-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: $font-mono;
  font-size: 10px;
  letter-spacing: 0.18em;
  color: $primary-color;
  margin-bottom: 14px;

  .gate-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $primary-color;
  }
}

.gate-title {
  margin: 0 0 10px;
  font-family: $font-serif;
  font-size: 26px;
  font-weight: 600;
  color: $text-primary;
}

.gate-subtitle {
  margin: 0 0 26px;
  font-size: 13.5px;
  line-height: 1.7;
  color: $text-secondary;
}

.gate-checking,
.gate-verifying {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  color: $primary-color;
  padding: 14px 0;
}

.gate-widget-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 18px 14px;
  border-radius: 10px;
  background: #0f0d0c;
  border: 1px solid $border-color;
}

.gate-spinner {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 1.5px solid rgba(216, 178, 124, 0.28);
  border-top-color: $primary-color;
  animation: gate-spin 0.8s linear infinite;
}

.gate-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: #e395a6;
}

.gate-retry-btn {
  padding: 7px 16px;
  border-radius: 8px;
  border: 1px solid rgba($primary-color, 0.45);
  background: $bg-dark-3;
  color: $primary-color;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    border-color: $primary-color;
    color: $text-primary;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.gate-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid $border-color;
  font-family: $font-mono;
  font-size: 9.5px;
  letter-spacing: 0.14em;
  color: $text-muted;
}

.gate-fade-enter-active,
.gate-fade-leave-active {
  transition: opacity 0.26s ease;
}

.gate-fade-enter-from,
.gate-fade-leave-to {
  opacity: 0;
}

@keyframes gate-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
