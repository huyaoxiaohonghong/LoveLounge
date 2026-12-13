<template>
  <transition name="modal-fade">
    <div
      v-if="open"
      class="composer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="投递星空信笺"
      @click.self="$emit('close')"
    >
      <div class="composer-panel">
        <button type="button" class="composer-close" aria-label="关闭" @click="$emit('close')">×</button>

        <div class="composer-head">
          <div class="composer-eyebrow">
            <span class="dot"></span>
            <span>POST A STARLIGHT LETTER · 免登录公开投递</span>
          </div>
          <h2>写一封星空信笺</h2>
          <p>
            {{
              autoApprove
                ? '无需注册登录，封缄寄出后即刻化作星辰，点亮 3D 爱情星河与公开卡片墙。'
                : '无需注册登录，封缄寄出后经策展人轻审，便会点亮于 3D 爱情星河与卡片墙。'
            }}
          </p>
        </div>

        <div class="composer-grid">
          <!-- Form -->
          <form class="composer-form" @submit.prevent="handleSubmit">
            <!-- Honeypot field (hidden from humans) -->
            <input
              v-model="form.website"
              type="text"
              name="website"
              autocomplete="off"
              tabindex="-1"
              aria-hidden="true"
              class="hp-field"
            />

            <div class="field-row">
              <label class="field">
                <span>致谁（选填）</span>
                <input
                  v-model.trim="form.recipientName"
                  type="text"
                  maxlength="40"
                  placeholder="例如：月光下的你 / 亲爱的"
                />
              </label>

              <label class="field">
                <span>你的署名</span>
                <input
                  v-model.trim="form.guestName"
                  type="text"
                  maxlength="30"
                  :disabled="form.isAnonymous === 1"
                  :placeholder="form.isAnonymous === 1 ? '已选择匿名旅人' : '留空将显示为匿名旅人'"
                />
              </label>
            </div>

            <label class="field">
              <div class="field-label-bar">
                <span>信笺正文 *</span>
                <small>{{ form.content.length }} / 500</small>
              </div>
              <textarea
                v-model="form.content"
                rows="4"
                maxlength="500"
                placeholder="写下想对 TA 说的话、一段纪念日碎语，或今晚微醺时的心情..."
                required
              ></textarea>
            </label>

            <div class="field">
              <span>信笺风格</span>
              <div class="style-chips">
                <button
                  v-for="opt in styleOptions"
                  :key="opt.value"
                  type="button"
                  class="style-chip"
                  :class="{ active: form.cardStyle === opt.value }"
                  @click="form.cardStyle = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <div class="field-row align-center">
              <div class="field">
                <span>火漆主题色</span>
                <div class="color-swatches">
                  <button
                    v-for="swatch in colorSwatches"
                    :key="swatch.value"
                    type="button"
                    class="swatch"
                    :class="{ active: form.backgroundColor === swatch.value }"
                    :style="{ background: swatch.value }"
                    :title="swatch.label"
                    @click="form.backgroundColor = swatch.value"
                  ></button>
                </div>
              </div>

              <label class="anon-toggle">
                <input
                  type="checkbox"
                  :checked="form.isAnonymous === 1"
                  @change="form.isAnonymous = ($event.target as HTMLInputElement).checked ? 1 : 0"
                />
                <span>以「匿名旅人」寄出</span>
              </label>
            </div>

            <div v-if="turnstileEnabled && turnstileSitekey" class="field turnstile-field">
              <span>人机安全验证 *</span>
              <div class="turnstile-box">
                <TurnstileWidget
                  ref="turnstileRef"
                  :sitekey="turnstileSitekey"
                  action="submit_letter"
                  theme="dark"
                  @verify="handleTurnstileVerify"
                  @expire="handleTurnstileExpire"
                  @error="handleTurnstileError"
                />
              </div>
            </div>

            <p v-if="errorText" class="error-msg">{{ errorText }}</p>

            <div class="composer-actions">
              <button type="button" class="btn-cancel" @click="$emit('close')">先想想</button>
              <button
                type="submit"
                class="btn-submit"
                :disabled="
                  submitting ||
                  form.content.trim().length < 4 ||
                  (turnstileEnabled && Boolean(turnstileSitekey) && !turnstileToken)
                "
              >
                <span>{{ submitting ? '正在封缄投递...' : '封缄寄往星河 ♥' }}</span>
              </button>
            </div>
          </form>

          <!-- Live Stationery Preview -->
          <div class="composer-preview-col">
            <span class="preview-caption">LIVE STATIONERY PREVIEW · 实时信笺预览</span>
            <div class="preview-letter" :style="{ '--sheet-color': form.backgroundColor }">
              <div class="preview-inner">
                <div class="preview-top">
                  <span class="preview-to">DEAR · {{ form.recipientName || '远方的你' }}</span>
                  <span class="preview-style">{{ activeStyleLabel }}</span>
                </div>
                <p class="preview-body">
                  “{{ form.content.trim() || '今晚的星光很温柔，像你落在我心口的那句晚安。' }}”
                </p>
                <div class="preview-foot">
                  <span>—— {{ previewSender }}</span>
                  <span class="wax-mark" aria-hidden="true">♥</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { submitPublicLoveCard, type PublicLoveCardSubmitResponse } from '@/api/portal'
import TurnstileWidget from '@lovelounge/ui/TurnstileWidget.vue'
import type { LoveCardStyle } from '@lovelounge/shared'

const props = withDefaults(
  defineProps<{
    open: boolean
    autoApprove: boolean
    turnstileEnabled?: boolean
    turnstileSitekey?: string
  }>(),
  {
    turnstileEnabled: false,
    turnstileSitekey: ''
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submitted', res: PublicLoveCardSubmitResponse): void
}>()

const styleOptions: Array<{ value: LoveCardStyle; label: string }> = [
  { value: 'romantic', label: '浪漫' },
  { value: 'elegant', label: '优雅' },
  { value: 'cute', label: '可爱' },
  { value: 'simple', label: '简约' }
]

const colorSwatches = [
  { value: '#C95D74', label: '丝绒波尔多' },
  { value: '#D8B27C', label: '拉丝香槟金' },
  { value: '#E88A58', label: '烟熏琥珀' },
  { value: '#8F8272', label: '古铜灰褐' },
  { value: '#6AA6C8', label: '夜雾晴青' },
  { value: '#4EA885', label: '松针翠绿' }
]

const form = reactive({
  recipientName: '',
  guestName: '',
  content: '',
  cardStyle: 'romantic' as LoveCardStyle,
  backgroundColor: '#C95D74',
  isAnonymous: 0,
  website: ''
})

const submitting = ref(false)
const errorText = ref('')
const turnstileToken = ref('')
const turnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)

function handleTurnstileVerify(token: string) {
  turnstileToken.value = token
  if (errorText.value.includes('安全验证')) {
    errorText.value = ''
  }
}

function handleTurnstileExpire() {
  turnstileToken.value = ''
}

function handleTurnstileError() {
  turnstileToken.value = ''
}

const activeStyleLabel = computed(
  () => styleOptions.find((s) => s.value === form.cardStyle)?.label || '浪漫'
)

const previewSender = computed(() =>
  form.isAnonymous === 1 || !form.guestName.trim() ? '匿名旅人' : form.guestName.trim()
)

watch(
  () => props.open,
  (visible) => {
    if (visible) {
      errorText.value = ''
      turnstileToken.value = ''
    }
  }
)

async function handleSubmit() {
  const trimmed = form.content.trim()
  if (trimmed.length < 4) {
    errorText.value = '请至少写下 4 个字的心动寄语'
    return
  }

  const requireTurnstile = props.turnstileEnabled && Boolean(props.turnstileSitekey)
  if (requireTurnstile && !turnstileToken.value) {
    errorText.value = '请先完成人机安全验证'
    return
  }

  errorText.value = ''
  submitting.value = true
  try {
    const res = await submitPublicLoveCard({
      recipientName: form.recipientName.trim(),
      content: trimmed,
      cardStyle: form.cardStyle,
      backgroundColor: form.backgroundColor,
      isAnonymous: form.isAnonymous,
      guestName: form.isAnonymous === 1 ? '' : form.guestName.trim(),
      website: form.website,
      ...(requireTurnstile ? { 'cf-turnstile-response': turnstileToken.value } : {})
    })
    form.recipientName = ''
    form.content = ''
    form.guestName = ''
    form.isAnonymous = 0
    form.website = ''
    emit('submitted', res)
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '投递失败，请稍后重试'
  } finally {
    submitting.value = false
    turnstileToken.value = ''
    if (requireTurnstile) {
      turnstileRef.value?.reset()
    }
  }
}
</script>

<style lang="scss" scoped>
$serif: 'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
$mono: 'SF Mono', 'Menlo', 'Monaco', 'Consolas', ui-monospace, monospace;
$rose: #c95d74;
$champagne: #d8b27c;
$ivory: #f4ede3;
$muted: #b3a89a;
$dim: #7a7066;
$surface: #141210;
$elevated: #1c1916;
$border: #27231e;

.composer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 260;
  background: rgba(8, 7, 6, 0.84);
  backdrop-filter: blur(14px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.composer-panel {
  position: relative;
  width: 100%;
  max-width: 860px;
  max-height: 92vh;
  overflow-y: auto;
  padding: 32px;
  border-radius: 14px;
  background: $surface;
  border: 1px solid rgba($champagne, 0.28);
  box-shadow: 0 36px 90px rgba(0, 0, 0, 0.78);
}

.composer-close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid $border;
  background: $elevated;
  color: $muted;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    border-color: rgba($champagne, 0.52);
    color: $ivory;
  }
}

.composer-head {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid $border;

  .composer-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: $mono;
    font-size: 10.5px;
    letter-spacing: 0.18em;
    color: $champagne;
    margin-bottom: 8px;

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: $champagne;
    }
  }

  h2 {
    margin: 0 0 6px;
    font-family: $serif;
    font-size: 25px;
    color: $ivory;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: $muted;
    line-height: 1.65;
  }
}

.composer-grid {
  display: grid;
  grid-template-columns: 1.25fr 0.95fr;
  gap: 26px;
  align-items: start;
}

.hp-field {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.composer-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;

  &.align-center {
    align-items: end;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 7px;

  > span,
  .field-label-bar {
    font-size: 12.5px;
    color: $ivory;
    font-weight: 500;
  }

  .field-label-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;

    small {
      font-family: $mono;
      color: $dim;
      font-variant-numeric: tabular-nums;
    }
  }

  input,
  textarea {
    width: 100%;
    padding: 10px 13px;
    border-radius: 8px;
    border: 1px solid $border;
    background: #0c0b0a;
    color: $ivory;
    font-size: 13.5px;
    font-family: inherit;
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;

    &::placeholder {
      color: $dim;
    }

    &:focus {
      border-color: rgba($champagne, 0.65);
      box-shadow: 0 0 0 2px rgba($champagne, 0.14);
    }

    &:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
  }

  textarea {
    resize: vertical;
    min-height: 106px;
    line-height: 1.75;
  }
}

.style-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.style-chip {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid $border;
  background: $elevated;
  color: $muted;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    color: $ivory;
    border-color: rgba($champagne, 0.45);
  }

  &.active {
    background: $champagne;
    border-color: $champagne;
    color: #120f0c;
    font-weight: 600;
  }
}

.color-swatches {
  display: flex;
  gap: 9px;
}

.swatch {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease;

  &:hover {
    transform: scale(1.12);
  }

  &.active {
    border-color: $ivory;
    box-shadow: 0 0 0 2px rgba($champagne, 0.45);
  }
}

.anon-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: $muted;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid $border;
  background: $elevated;

  input {
    accent-color: $champagne;
    width: 15px;
    height: 15px;
  }
}

.turnstile-box {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid $border;
  background: #0c0b0a;
}

.error-msg {
  margin: 0;
  font-size: 13px;
  color: #e395a6;
}

.composer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
}

.btn-cancel {
  padding: 9px 18px;
  border-radius: 8px;
  border: 1px solid $border;
  background: transparent;
  color: $muted;
  font-size: 13px;
  cursor: pointer;

  &:hover {
    color: $ivory;
    border-color: rgba($champagne, 0.45);
  }
}

.btn-submit {
  padding: 9px 22px;
  border-radius: 8px;
  border: none;
  background: $champagne;
  color: #120f0c;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease, opacity 0.2s ease;

  &:hover:not(:disabled) {
    background: #e4c28f;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.composer-preview-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-caption {
  font-family: $mono;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: $champagne;
}

.preview-letter {
  padding: 8px;
  border-radius: 12px;
  background: #0c0b0a;
  border: 1px solid rgba($champagne, 0.26);
}

.preview-inner {
  padding: 20px;
  border-radius: 8px;
  border: 1px solid $border;
  min-height: 248px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}

.preview-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid $border;
}

.preview-to {
  font-family: $mono;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: $champagne;
}

.preview-style {
  font-family: $mono;
  font-size: 10.5px;
  padding: 2px 9px;
  border-radius: 4px;
  background: $elevated;
  border: 1px solid $border;
  color: $muted;
}

.preview-body {
  margin: 0;
  font-family: $serif;
  font-style: italic;
  font-size: 15.5px;
  line-height: 1.9;
  color: $ivory;
  border-left: 2px solid rgba($champagne, 0.4);
  padding-left: 14px;
  white-space: pre-wrap;
  word-break: break-word;
}

.preview-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid $border;
  font-size: 12.5px;
  color: $dim;
}

.wax-mark {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--sheet-color);
  color: #fff;
  font-size: 11px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.22s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 780px) {
  .composer-panel {
    padding: 22px 18px;
  }

  .composer-grid {
    grid-template-columns: 1fr;
  }

  .field-row {
    grid-template-columns: 1fr;
  }
}
</style>
