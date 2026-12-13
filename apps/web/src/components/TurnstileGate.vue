<template>
  <transition name="gate-fade">
    <div v-if="!passed" class="security-gate" role="dialog" aria-modal="true" aria-label="安全人机验证">
      <div class="gate-card">
        <div class="gate-top-rule" aria-hidden="true"></div>

        <div class="gate-eyebrow">
          <span class="gate-dot"></span>
          <span>SALON SECURITY · HUMAN VERIFICATION</span>
        </div>

        <h1 class="gate-title">LoveLounge 恋与酒歌</h1>
        <p class="gate-subtitle">
          {{
            checkingStatus
              ? '正在确认您的安全通行凭证...'
              : verifying
                ? '正在校验您的安全验证令牌...'
                : '为防止恶意爬虫与自动化攻击，进入深夜星河沙龙前请先完成人机安全验证。'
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
            action="web_entry"
            theme="dark"
            @verify="handleToken"
            @expire="handleExpire"
            @error="handleWidgetError"
          />

          <div v-if="verifying" class="gate-verifying">
            <span class="gate-spinner" aria-hidden="true"></span>
            <span>正在验证并签发安全通行证...</span>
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
          <span>SECURITY VERIFICATION GATE</span>
          <span>12H FIRST-PARTY PASS</span>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TurnstileWidget from '@lovelounge/ui/TurnstileWidget.vue'
import { getTurnstileStatus, verifyTurnstileEntry } from '@/api/portal'

const emit = defineEmits<{
  (e: 'verified', payload: { enabled: boolean; sitekey: string }): void
}>()

const ENV_SITEKEY = (import.meta.env.VITE_TURNSTILE_SITEKEY || '').trim()

const passed = ref(false)
const checkingStatus = ref(true)
const statusFailed = ref(false)
const verifying = ref(false)
const errorMsg = ref('')
const serverSitekey = ref('')
const widgetRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)

const effectiveSitekey = computed(() => serverSitekey.value || ENV_SITEKEY)

async function checkStatus() {
  checkingStatus.value = true
  statusFailed.value = false
  errorMsg.value = ''
  try {
    const status = await getTurnstileStatus('web')
    if (status.sitekey) {
      serverSitekey.value = status.sitekey
    }
    if (!status.enabled || status.verified) {
      passed.value = true
      emit('verified', { enabled: status.enabled, sitekey: status.sitekey || ENV_SITEKEY })
      return
    }
  } catch (err) {
    // Fail closed if status check fails; let user still verify or retry
    statusFailed.value = true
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
    await verifyTurnstileEntry(token, 'web')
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
$serif: 'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
$mono: 'SF Mono', 'Menlo', 'Monaco', 'Consolas', ui-monospace, monospace;
$obsidian: #0c0b0a;
$charcoal: #141210;
$velvet: #1c1916;
$border: #27231e;
$champagne: #d8b27c;
$ivory: #f4ede3;
$muted: #b3a89a;
$dim: #7a7066;

.security-gate {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: radial-gradient(circle at 50% 18%, rgba(216, 178, 124, 0.08), transparent 52%),
    $obsidian;
}

.gate-card {
  position: relative;
  width: 100%;
  max-width: 460px;
  padding: 36px 32px 26px;
  border-radius: 14px;
  background: $charcoal;
  border: 1px solid $border;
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
  background: linear-gradient(90deg, transparent, $champagne, transparent);
  opacity: 0.75;
}

.gate-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: $mono;
  font-size: 10px;
  letter-spacing: 0.18em;
  color: $champagne;
  margin-bottom: 14px;

  .gate-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $champagne;
  }
}

.gate-title {
  margin: 0 0 10px;
  font-family: $serif;
  font-size: 28px;
  font-weight: 600;
  color: $ivory;
  letter-spacing: 0.02em;
}

.gate-subtitle {
  margin: 0 0 26px;
  font-size: 13.5px;
  line-height: 1.7;
  color: $muted;
}

.gate-checking,
.gate-verifying {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  color: $champagne;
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
  border: 1px solid $border;
}

.gate-spinner {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 1.5px solid rgba(216, 178, 124, 0.28);
  border-top-color: $champagne;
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
  border: 1px solid rgba($champagne, 0.45);
  background: $velvet;
  color: $champagne;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    border-color: $champagne;
    color: $ivory;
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
  border-top: 1px solid $border;
  font-family: $mono;
  font-size: 9.5px;
  letter-spacing: 0.14em;
  color: $dim;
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
