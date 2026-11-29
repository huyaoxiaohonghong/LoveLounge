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

            <p v-if="errorText" class="error-msg">{{ errorText }}</p>

            <div class="composer-actions">
              <button type="button" class="btn-cancel" @click="$emit('close')">先想想</button>
              <button type="submit" class="btn-submit" :disabled="submitting || form.content.trim().length < 4">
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
import type { LoveCardStyle } from '@lovelounge/shared'

const props = defineProps<{
  open: boolean
  autoApprove: boolean
}>()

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
  { value: '#E86A92', label: '丝绒玫瑰' },
  { value: '#E6B87D', label: '香槟金' },
  { value: '#C084FC', label: '星夜雾紫' },
  { value: '#FFB6C1', label: '樱花绯' },
  { value: '#4ECDC4', label: '月光青' },
  { value: '#F97316', label: '琥珀橙' }
]

const form = reactive({
  recipientName: '',
  guestName: '',
  content: '',
  cardStyle: 'romantic' as LoveCardStyle,
  backgroundColor: '#E86A92',
  isAnonymous: 0,
  website: ''
})

const submitting = ref(false)
const errorText = ref('')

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
    }
  }
)

async function handleSubmit() {
  const trimmed = form.content.trim()
  if (trimmed.length < 4) {
    errorText.value = '请至少写下 4 个字的心动寄语'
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
      website: form.website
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
  }
}
</script>

<style lang="scss" scoped>
$serif: 'Noto Serif SC', 'Songti SC', Georgia, serif;
$rose: #e86a92;
$champagne: #e6b87d;
$ivory: #f5efe6;
$muted: #a69eb5;

.composer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 260;
  background: rgba(5, 4, 10, 0.8);
  backdrop-filter: blur(16px);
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
  border-radius: 26px;
  background: linear-gradient(160deg, rgba(22, 18, 34, 0.98), rgba(11, 10, 19, 0.99));
  border: 1px solid rgba($champagne, 0.28);
  box-shadow: 0 36px 90px rgba(0, 0, 0, 0.72);
}

.composer-close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba($champagne, 0.24);
  background: rgba(255, 255, 255, 0.04);
  color: $ivory;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    border-color: rgba($champagne, 0.6);
    background: rgba($champagne, 0.14);
  }
}

.composer-head {
  margin-bottom: 24px;

  .composer-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    letter-spacing: 1.6px;
    color: $champagne;
    margin-bottom: 8px;

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: $rose;
      box-shadow: 0 0 10px $rose;
    }
  }

  h2 {
    margin: 0 0 6px;
    font-family: $serif;
    font-size: 26px;
    color: $ivory;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: $muted;
    line-height: 1.6;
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
    color: rgba($ivory, 0.84);
    font-weight: 500;
  }

  .field-label-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;

    small {
      color: $muted;
      font-variant-numeric: tabular-nums;
    }
  }

  input,
  textarea {
    width: 100%;
    padding: 10px 13px;
    border-radius: 12px;
    border: 1px solid rgba($champagne, 0.2);
    background: rgba(9, 8, 15, 0.72);
    color: $ivory;
    font-size: 13.5px;
    font-family: inherit;
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;

    &::placeholder {
      color: rgba($muted, 0.65);
    }

    &:focus {
      border-color: rgba($rose, 0.65);
      box-shadow: 0 0 0 3px rgba($rose, 0.14);
    }

    &:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
  }

  textarea {
    resize: vertical;
    min-height: 106px;
    line-height: 1.7;
  }
}

.style-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.style-chip {
  padding: 6px 15px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.2);
  background: rgba(255, 255, 255, 0.03);
  color: $muted;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    color: $ivory;
    border-color: rgba($champagne, 0.45);
  }

  &.active {
    background: linear-gradient(135deg, rgba($rose, 0.24), rgba($champagne, 0.18));
    border-color: rgba($champagne, 0.62);
    color: $ivory;
  }
}

.color-swatches {
  display: flex;
  gap: 9px;
}

.swatch {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease;

  &:hover {
    transform: scale(1.12);
  }

  &.active {
    border-color: #fff;
    box-shadow: 0 0 0 3px rgba($champagne, 0.35);
  }
}

.anon-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: rgba($ivory, 0.85);
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba($champagne, 0.16);
  background: rgba(255, 255, 255, 0.025);

  input {
    accent-color: $rose;
    width: 15px;
    height: 15px;
  }
}

.error-msg {
  margin: 0;
  font-size: 13px;
  color: #fda4af;
}

.composer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
}

.btn-cancel {
  padding: 10px 18px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.22);
  background: transparent;
  color: $muted;
  font-size: 13.5px;
  cursor: pointer;

  &:hover {
    color: $ivory;
    border-color: rgba($champagne, 0.5);
  }
}

.btn-submit {
  padding: 10px 24px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, $rose, #c85c87 60%, $champagne);
  color: #fff;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 12px 28px rgba($rose, 0.32);
  transition: transform 0.2s ease, opacity 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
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
  font-size: 10.5px;
  letter-spacing: 1.5px;
  color: rgba($champagne, 0.78);
}

.preview-letter {
  padding: 10px;
  border-radius: 22px;
  background:
    radial-gradient(circle at top right, color-mix(in srgb, var(--sheet-color) 32%, transparent), transparent 62%),
    linear-gradient(160deg, rgba(28, 22, 42, 0.96), rgba(14, 12, 24, 0.98));
  border: 1px solid rgba($champagne, 0.26);
}

.preview-inner {
  padding: 22px;
  border-radius: 15px;
  border: 1px solid rgba($champagne, 0.18);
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
}

.preview-to {
  font-size: 11px;
  letter-spacing: 1.4px;
  color: $champagne;
}

.preview-style {
  font-size: 11px;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba($champagne, 0.14);
  color: $ivory;
}

.preview-body {
  margin: 0;
  font-family: $serif;
  font-size: 16.5px;
  line-height: 1.9;
  color: $ivory;
  white-space: pre-wrap;
  word-break: break-word;
}

.preview-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid rgba($champagne, 0.14);
  font-size: 13px;
  color: $muted;
}

.wax-mark {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 35% 35%, var(--sheet-color), #7a2346);
  color: #fff;
  font-size: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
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
