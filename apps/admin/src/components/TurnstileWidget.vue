<template>
  <div class="cf-turnstile-shell">
    <div v-if="loading && !loadError" class="cf-turnstile-loading">
      <span class="cf-spinner" aria-hidden="true"></span>
      <span>正在连接 Cloudflare 安全组件...</span>
    </div>

    <div ref="containerRef" class="cf-turnstile-mount"></div>

    <div v-if="loadError" class="cf-turnstile-error">
      <span>{{ loadError }}</span>
      <button type="button" class="cf-retry-btn" @click="mountWidget">重新加载</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { loadTurnstileApi } from '@/utils/turnstile'

const props = withDefaults(
  defineProps<{
    sitekey: string
    action: string
    theme?: 'dark' | 'light' | 'auto'
    size?: 'normal' | 'compact' | 'flexible'
  }>(),
  {
    theme: 'dark',
    size: 'normal'
  }
)

const emit = defineEmits<{
  (e: 'verify', token: string): void
  (e: 'expire'): void
  (e: 'error', code?: string): void
}>()

const containerRef = ref<HTMLElement | null>(null)
const loading = ref(true)
const loadError = ref('')
let widgetId: string | undefined
let destroyed = false

function cleanupWidget() {
  if (widgetId !== undefined && window.turnstile) {
    try {
      window.turnstile.remove(widgetId)
    } catch {
      // Ignore cleanup errors if already removed
    }
  }
  widgetId = undefined
  if (containerRef.value) {
    containerRef.value.innerHTML = ''
  }
}

let mountSeq = 0

async function mountWidget() {
  if (!props.sitekey || !containerRef.value) return
  const seq = ++mountSeq
  loading.value = true
  loadError.value = ''
  cleanupWidget()

  try {
    const api = await loadTurnstileApi()
    if (destroyed || !containerRef.value || seq !== mountSeq) return
    widgetId = api.render(containerRef.value, {
      sitekey: props.sitekey,
      action: props.action,
      theme: props.theme,
      size: props.size,
      language: 'zh-cn',
      callback: (token: string) => {
        loading.value = false
        loadError.value = ''
        emit('verify', token)
      },
      'expired-callback': () => {
        emit('expire')
      },
      'timeout-callback': () => {
        emit('expire')
      },
      'error-callback': (code?: string) => {
        loading.value = false
        emit('error', code)
      }
    })
    loading.value = false
  } catch (err) {
    loading.value = false
    loadError.value = err instanceof Error ? err.message : '安全组件加载失败'
    emit('error')
  }
}

function reset() {
  if (widgetId !== undefined && window.turnstile) {
    try {
      window.turnstile.reset(widgetId)
      return
    } catch {
      // Fall through to full remount
    }
  }
  mountWidget()
}

defineExpose({ reset })

onMounted(() => {
  mountWidget()
})

watch(
  () => [props.sitekey, props.action],
  () => {
    mountWidget()
  }
)

onBeforeUnmount(() => {
  destroyed = true
  cleanupWidget()
})
</script>

<style lang="scss" scoped>
.cf-turnstile-shell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-height: 68px;
}

.cf-turnstile-loading {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #b3a89a;
  padding: 14px 0;
}

.cf-spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid rgba(216, 178, 124, 0.25);
  border-top-color: #d8b27c;
  animation: cf-spin 0.8s linear infinite;
}

.cf-turnstile-mount {
  display: flex;
  justify-content: center;
  min-height: 65px;
}

.cf-turnstile-error {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #e395a6;
}

.cf-retry-btn {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgba(216, 178, 124, 0.35);
  background: #1c1916;
  color: #d8b27c;
  font-size: 12px;
  cursor: pointer;

  &:hover {
    border-color: #d8b27c;
    color: #f4ede3;
  }
}

@keyframes cf-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
