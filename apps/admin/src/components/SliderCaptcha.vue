<template>
  <Teleport to="body">
    <Transition name="atelier-modal">
      <div
        v-if="open"
        class="slider-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="slider-captcha-title"
        @click.self="handleClose"
      >
        <div class="slider-modal" :class="[`is-${status}`, { 'is-shaking': isShaking }]">
          <!-- Decorative Atelier Corner Brackets -->
          <span class="corner tl" aria-hidden="true"></span>
          <span class="corner tr" aria-hidden="true"></span>
          <span class="corner bl" aria-hidden="true"></span>
          <span class="corner br" aria-hidden="true"></span>

          <header class="modal-header">
            <div class="header-title-group">
              <div class="shield-badge">
                <MicroIcon name="shield" :size="15" />
              </div>
              <div>
                <h4 id="slider-captcha-title" class="title">星夜安全验证</h4>
                <p class="subtitle">请拖动下方滑块，将拼图嵌入星图缺口</p>
              </div>
            </div>
            <div class="header-actions">
              <button
                type="button"
                class="icon-btn"
                title="换一张拼图"
                aria-label="换一张拼图"
                :disabled="status === 'loading' || status === 'verifying' || status === 'success'"
                @click="loadChallenge"
              >
                <MicroIcon name="reload" :size="14" :class="{ 'spin-icon': status === 'loading' }" />
              </button>
              <button
                type="button"
                class="icon-btn"
                title="关闭"
                aria-label="关闭安全验证"
                @click="handleClose"
              >
                <MicroIcon name="close" :size="14" />
              </button>
            </div>
          </header>

          <!-- Puzzle Stage -->
          <div ref="stageRef" class="puzzle-stage">
            <div v-if="status === 'loading' && !challenge" class="stage-skeleton">
              <div class="skeleton-orb"></div>
              <span>正在绘制星图拼图…</span>
            </div>

            <div v-else-if="loadError" class="stage-error">
              <p>{{ loadError }}</p>
              <button type="button" class="retry-btn" @click="loadChallenge">
                <MicroIcon name="reload" :size="13" />
                <span>重新加载</span>
              </button>
            </div>

            <template v-else-if="challenge">
              <img
                :src="challenge.backgroundImage"
                alt="安全验证背景图"
                class="puzzle-bg"
                draggable="false"
              />

              <div class="puzzle-piece-layer" :style="pieceLayerStyle">
                <img
                  :src="challenge.pieceImage"
                  alt="安全验证滑块拼图"
                  class="puzzle-piece-img"
                  draggable="false"
                />
              </div>

              <!-- Sweep Light on Success -->
              <div v-if="status === 'success'" class="success-sweep" aria-hidden="true"></div>

              <!-- Loading overlay while refreshing existing card -->
              <div v-if="status === 'loading'" class="stage-overlay">
                <MicroIcon name="reload" :size="18" class="spin-icon" />
                <span>刷新星图中…</span>
              </div>
            </template>
          </div>

          <!-- Status Banner -->
          <div class="status-row" :class="`status-${status}`">
            <MicroIcon
              v-if="status === 'success'"
              name="check"
              :size="13"
              class="status-icon"
            />
            <MicroIcon
              v-else-if="status === 'error' || loadError"
              name="bolt"
              :size="13"
              class="status-icon"
            />
            <MicroIcon v-else name="sparkles" :size="13" class="status-icon" />
            <span>{{ statusMessage }}</span>
          </div>

          <!-- Interactive Slider Track -->
          <div
            ref="trackRef"
            class="slider-track"
            :class="[`track-${status}`, { 'is-disabled': !canInteract }]"
          >
            <div class="track-fill" :style="{ width: `${thumbPx + THUMB_SIZE * 0.5}px` }"></div>
            <div v-if="sliderX < 8 && status === 'ready'" class="track-placeholder">
              <span class="shimmer-text">向右滑动完成拼图校验</span>
            </div>

            <div
              ref="thumbRef"
              role="slider"
              tabindex="0"
              aria-label="滑动拼图验证滑块"
              :aria-valuemin="0"
              :aria-valuemax="maxLogicalX"
              :aria-valuenow="Math.round(sliderX)"
              class="slider-thumb"
              :style="{ transform: `translate3d(${thumbPx}px, 0, 0)` }"
              @pointerdown="handlePointerDown"
            >
              <MicroIcon v-if="status === 'success'" name="check" :size="16" />
              <MicroIcon v-else-if="status === 'verifying'" name="reload" :size="15" class="spin-icon" />
              <MicroIcon v-else-if="status === 'error'" name="close" :size="15" />
              <MicroIcon v-else name="arrow-right" :size="16" />
            </div>
          </div>

          <footer class="modal-footer">
            <span class="security-cue">Starlit Atelier · 动态轨迹防线</span>
            <span class="attempt-cue" v-if="attemptsLeft !== null && status !== 'success'">
              剩余 {{ attemptsLeft }} 次
            </span>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { SliderCaptchaChallenge, SliderTrailPoint } from '@lovelounge/shared'
import { getSliderCaptcha, verifySliderCaptcha } from '@/api/auth'
import MicroIcon from '@/components/MicroIcon.vue'

type CaptchaStatus = 'loading' | 'ready' | 'dragging' | 'verifying' | 'success' | 'error'

const THUMB_SIZE = 44

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  verified: [captchaToken: string]
  cancel: []
}>()

const stageRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const thumbRef = ref<HTMLElement | null>(null)

const challenge = ref<SliderCaptchaChallenge | null>(null)
const status = ref<CaptchaStatus>('loading')
const loadError = ref('')
const errorText = ref('')
const attemptsLeft = ref<number | null>(null)
const isShaking = ref(false)

const sliderX = ref(0)
const thumbPx = ref(0)

let isDragging = false
let dragStartX = 0
let dragStartY = 0
let dragStartTime = 0
let trail: SliderTrailPoint[] = []
let resetTimer: number | null = null
let successTimer: number | null = null
let shakeTimer: number | null = null

const maxLogicalX = computed(() =>
  challenge.value ? challenge.value.width - challenge.value.pieceSize : 250
)

const canInteract = computed(
  () => Boolean(challenge.value) && (status.value === 'ready' || status.value === 'dragging')
)

const pieceLayerStyle = computed(() => {
  if (!challenge.value) return {}
  const { width, height, pieceSize, y } = challenge.value
  const pctWidth = (pieceSize / width) * 100
  const pctHeight = (pieceSize / height) * 100
  const pctTop = (y / height) * 100
  const shiftPctOfPiece = (sliderX.value / pieceSize) * 100
  return {
    width: `${pctWidth}%`,
    height: `${pctHeight}%`,
    top: `${pctTop}%`,
    transform: `translate3d(${shiftPctOfPiece}%, 0, 0)`
  }
})

const statusMessage = computed(() => {
  if (loadError.value) return loadError.value
  switch (status.value) {
    case 'loading':
      return '正在生成专属星图校验挑战…'
    case 'dragging':
      return '释放滑块完成星图嵌合'
    case 'verifying':
      return '正在校验位置与轨迹特征…'
    case 'success':
      return '星河校验通过，正在进入策展工作台'
    case 'error':
      return errorText.value || '拼图未对齐或速度过快，请重试'
    default:
      return '按住滑块向右拖拽至缺口位置'
  }
})

function clearTimers() {
  if (resetTimer !== null) {
    window.clearTimeout(resetTimer)
    resetTimer = null
  }
  if (successTimer !== null) {
    window.clearTimeout(successTimer)
    successTimer = null
  }
  if (shakeTimer !== null) {
    window.clearTimeout(shakeTimer)
    shakeTimer = null
  }
}

function detachDragListeners() {
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerup', handlePointerUp)
  window.removeEventListener('pointercancel', handlePointerUp)
  isDragging = false
}

function resetDragPosition() {
  sliderX.value = 0
  thumbPx.value = 0
  trail = []
}

async function loadChallenge() {
  clearTimers()
  detachDragListeners()
  resetDragPosition()
  loadError.value = ''
  errorText.value = ''
  attemptsLeft.value = 3
  status.value = 'loading'

  try {
    const res = await getSliderCaptcha()
    if (!props.open) return
    challenge.value = res.data
    status.value = 'ready'
  } catch (err: any) {
    if (!props.open) return
    loadError.value = err?.response?.data?.message || '验证图加载失败，请点击重试'
    status.value = 'error'
  }
}

function getTrackMaxPx(): number {
  const trackWidth = trackRef.value?.clientWidth || 320
  return Math.max(120, trackWidth - THUMB_SIZE)
}

function downsampleTrail(points: SliderTrailPoint[], maxLen = 160): SliderTrailPoint[] {
  if (points.length <= maxLen) return points
  const sampled: SliderTrailPoint[] = [points[0]]
  const step = (points.length - 2) / (maxLen - 2)
  for (let i = 1; i < maxLen - 1; i++) {
    const idx = Math.round(i * step)
    if (idx > 0 && idx < points.length - 1) {
      sampled.push(points[idx])
    }
  }
  sampled.push(points[points.length - 1])
  return sampled
}

function handlePointerDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  if (!challenge.value || status.value === 'loading' || status.value === 'verifying' || status.value === 'success') {
    return
  }

  clearTimers()
  if (status.value === 'error') {
    resetDragPosition()
  }

  e.preventDefault()
  isDragging = true
  status.value = 'dragging'
  errorText.value = ''
  dragStartX = e.clientX
  dragStartY = e.clientY
  dragStartTime = performance.now()
  trail = [{ x: 0, y: 0, t: 0 }]

  const target = e.currentTarget as HTMLElement | null
  target?.setPointerCapture?.(e.pointerId)

  window.addEventListener('pointermove', handlePointerMove, { passive: false })
  window.addEventListener('pointerup', handlePointerUp)
  window.addEventListener('pointercancel', handlePointerUp)
}

function handlePointerMove(e: PointerEvent) {
  if (!isDragging || !challenge.value) return
  e.preventDefault()

  const trackMax = getTrackMaxPx()
  const clampedPx = Math.min(Math.max(0, e.clientX - dragStartX), trackMax)
  const logicalX = Number(((clampedPx / trackMax) * maxLogicalX.value).toFixed(2))
  const logicalY = Number((e.clientY - dragStartY).toFixed(2))
  const elapsed = Math.max(0, Math.round(performance.now() - dragStartTime))

  thumbPx.value = clampedPx
  sliderX.value = logicalX

  const lastPt = trail[trail.length - 1]
  if (!lastPt || Math.abs(lastPt.x - logicalX) >= 0.4 || Math.abs(lastPt.y - logicalY) >= 0.4 || elapsed - lastPt.t >= 12) {
    trail.push({ x: logicalX, y: logicalY, t: elapsed })
  }
}

async function handlePointerUp(e: PointerEvent) {
  if (!isDragging || !challenge.value) return
  detachDragListeners()

  const trackMax = getTrackMaxPx()
  const clampedPx = Math.min(Math.max(0, e.clientX - dragStartX), trackMax)
  const logicalX = Number(((clampedPx / trackMax) * maxLogicalX.value).toFixed(2))
  const logicalY = Number((e.clientY - dragStartY).toFixed(2))
  const durationMs = Math.max(1, Math.round(performance.now() - dragStartTime))

  thumbPx.value = clampedPx
  sliderX.value = logicalX

  const lastPt = trail[trail.length - 1]
  if (!lastPt || lastPt.x !== logicalX || lastPt.t < durationMs) {
    trail.push({ x: logicalX, y: logicalY, t: durationMs })
  }

  // Accidental tiny tap: return cleanly without wasting a verification attempt
  if (logicalX < 10 || trail.length < 3) {
    resetDragPosition()
    status.value = 'ready'
    return
  }

  status.value = 'verifying'
  const currentChallenge = challenge.value
  const payloadTrail = downsampleTrail(trail, 160)

  try {
    const res = await verifySliderCaptcha({
      captchaId: currentChallenge.captchaId,
      x: logicalX,
      durationMs,
      trail: payloadTrail
    })

    if (!props.open) return
    status.value = 'success'
    successTimer = window.setTimeout(() => {
      if (!props.open) return
      emit('verified', res.data.captchaToken)
      emit('update:open', false)
    }, 380)
  } catch (err: any) {
    if (!props.open) return
    const resData = err?.response?.data
    const messageText = resData?.message || err?.message || '验证未通过，请重试'
    const needRefresh = Boolean(resData?.data?.needRefresh)
    if (typeof resData?.data?.attemptsLeft === 'number') {
      attemptsLeft.value = resData.data.attemptsLeft
    }

    status.value = 'error'
    errorText.value = messageText
    isShaking.value = true
    shakeTimer = window.setTimeout(() => {
      isShaking.value = false
    }, 420)

    resetTimer = window.setTimeout(() => {
      if (!props.open) return
      resetDragPosition()
      if (needRefresh) {
        loadChallenge()
      } else {
        status.value = 'ready'
        errorText.value = ''
      }
    }, 700)
  }
}

function handleClose() {
  clearTimers()
  detachDragListeners()
  resetDragPosition()
  emit('update:open', false)
  emit('cancel')
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open && status.value !== 'verifying' && status.value !== 'success') {
    handleClose()
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      ;(document.activeElement as HTMLElement | null)?.blur?.()
      window.addEventListener('keydown', handleKeyDown)
      loadChallenge()
      nextTick(() => {
        thumbRef.value?.focus()
      })
    } else {
      window.removeEventListener('keydown', handleKeyDown)
      clearTimers()
      detachDragListeners()
      resetDragPosition()
    }
  }
)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
  clearTimers()
  detachDragListeners()
})
</script>

<style scoped lang="scss">
.slider-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(6, 4, 9, 0.78);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.slider-modal {
  position: relative;
  width: 100%;
  max-width: 368px;
  padding: 22px 24px 18px;
  background: linear-gradient(155deg, rgba(22, 17, 25, 0.98) 0%, rgba(13, 10, 15, 0.99) 100%);
  border: 1px solid rgba(216, 178, 124, 0.24);
  border-radius: 14px;
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.72),
    inset 0 1px 0 rgba(255, 240, 214, 0.08);
  user-select: none;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;

  &.is-success {
    border-color: rgba(114, 214, 162, 0.5);
    box-shadow:
      0 24px 64px rgba(0, 0, 0, 0.75),
      0 0 28px rgba(114, 214, 162, 0.14);
  }

  &.is-error {
    border-color: rgba(214, 106, 124, 0.5);
  }

  &.is-shaking {
    animation: slider-shake 0.38s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
  }
}

.corner {
  position: absolute;
  width: 10px;
  height: 10px;
  pointer-events: none;
  border-color: rgba(216, 178, 124, 0.45);
  border-style: solid;
  border-width: 0;

  &.tl {
    top: -1px;
    left: -1px;
    border-top-width: 1.5px;
    border-left-width: 1.5px;
    border-top-left-radius: 14px;
  }
  &.tr {
    top: -1px;
    right: -1px;
    border-top-width: 1.5px;
    border-right-width: 1.5px;
    border-top-right-radius: 14px;
  }
  &.bl {
    bottom: -1px;
    left: -1px;
    border-bottom-width: 1.5px;
    border-left-width: 1.5px;
    border-bottom-left-radius: 14px;
  }
  &.br {
    bottom: -1px;
    right: -1px;
    border-bottom-width: 1.5px;
    border-right-width: 1.5px;
    border-bottom-right-radius: 14px;
  }
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.header-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.shield-badge {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(216, 178, 124, 0.1);
  border: 1px solid rgba(216, 178, 124, 0.25);
  color: #e4c08b;
  flex-shrink: 0;
}

.title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #f4ece1;
  letter-spacing: 0.02em;
}

.subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: #9e9185;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
  color: #b7aa9d;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled),
  &:focus-visible:not(:disabled) {
    border-color: rgba(216, 178, 124, 0.36);
    color: #e6c696;
    background: rgba(216, 178, 124, 0.09);
    outline: none;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.puzzle-stage {
  position: relative;
  width: 100%;
  max-width: 320px;
  aspect-ratio: 320 / 160;
  margin: 0 auto;
  border-radius: 10px;
  overflow: hidden;
  background: #0d0a0f;
  border: 1px solid rgba(216, 178, 124, 0.2);
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.65);
}

.puzzle-bg {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  pointer-events: none;
}

.puzzle-piece-layer {
  position: absolute;
  left: 0;
  pointer-events: none;
  will-change: transform;
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.75));
}

.puzzle-piece-img {
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

.stage-skeleton,
.stage-error,
.stage-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  color: #b5a79a;
  background: rgba(11, 9, 14, 0.85);
}

.stage-skeleton {
  background: linear-gradient(
    110deg,
    rgba(24, 19, 27, 0.95) 25%,
    rgba(42, 33, 44, 0.95) 50%,
    rgba(24, 19, 27, 0.95) 75%
  );
  background-size: 200% 100%;
  animation: stage-shimmer 1.6s infinite linear;
}

.skeleton-orb {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid rgba(216, 178, 124, 0.25);
  border-top-color: #d8b27c;
  animation: spin 0.9s linear infinite;
}

.retry-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(216, 178, 124, 0.35);
  background: rgba(216, 178, 124, 0.12);
  color: #e6c696;
  font-size: 12px;
  cursor: pointer;

  &:hover {
    background: rgba(216, 178, 124, 0.2);
  }
}

.success-sweep {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    110deg,
    transparent 20%,
    rgba(114, 214, 162, 0.32) 48%,
    rgba(242, 224, 184, 0.38) 54%,
    transparent 80%
  );
  animation: sweep-across 0.5s ease-out forwards;
}

.status-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  min-height: 20px;
  font-size: 12px;
  color: #a89b8d;

  &.status-success {
    color: #7ee0ab;
  }

  &.status-error {
    color: #ef8a9b;
  }

  &.status-dragging,
  &.status-verifying {
    color: #e2be88;
  }
}

.slider-track {
  position: relative;
  height: 44px;
  margin-top: 10px;
  border-radius: 10px;
  background: rgba(8, 6, 10, 0.85);
  border: 1px solid rgba(216, 178, 124, 0.22);
  overflow: hidden;
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &.track-dragging {
    border-color: rgba(216, 178, 124, 0.55);
  }

  &.track-success {
    border-color: rgba(114, 214, 162, 0.55);
  }

  &.track-error {
    border-color: rgba(214, 106, 124, 0.58);
  }
}

.track-fill {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  pointer-events: none;
  background: linear-gradient(90deg, rgba(216, 178, 124, 0.12), rgba(216, 178, 124, 0.34));
  border-right: 1px solid rgba(216, 178, 124, 0.25);

  .track-success & {
    background: linear-gradient(90deg, rgba(114, 214, 162, 0.16), rgba(114, 214, 162, 0.38));
    border-right-color: rgba(114, 214, 162, 0.4);
  }

  .track-error & {
    background: linear-gradient(90deg, rgba(214, 106, 124, 0.16), rgba(214, 106, 124, 0.38));
    border-right-color: rgba(214, 106, 124, 0.45);
  }
}

.track-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: 36px;
  pointer-events: none;
  font-size: 12.5px;
  letter-spacing: 0.04em;
  color: rgba(216, 178, 124, 0.58);
}

.shimmer-text {
  background: linear-gradient(90deg, rgba(190, 170, 148, 0.55) 0%, #f1d9b4 50%, rgba(190, 170, 148, 0.55) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: text-shimmer 2.4s infinite linear;
}

.slider-thumb {
  position: absolute;
  top: 0;
  left: 0;
  width: 44px;
  height: 42px;
  border-radius: 9px;
  background: linear-gradient(145deg, #eccb97 0%, #c89a5b 100%);
  color: #161013;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  touch-action: none;
  box-shadow:
    0 4px 14px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 248, 232, 0.6);
  transition: filter 0.18s ease;

  &:hover {
    filter: brightness(1.06);
  }

  &:focus-visible {
    outline: 2px solid #f4deb6;
    outline-offset: 2px;
  }

  .track-dragging & {
    cursor: grabbing;
    box-shadow:
      0 0 18px rgba(216, 178, 124, 0.45),
      inset 0 1px 0 rgba(255, 248, 232, 0.65);
  }

  .track-success & {
    background: linear-gradient(145deg, #86e6b4 0%, #4ebb86 100%);
    color: #0b1912;
  }

  .track-error & {
    background: linear-gradient(145deg, #ea8b9a 0%, #c9586d 100%);
    color: #1c0b0f;
  }

  .is-disabled & {
    cursor: default;
  }
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  font-size: 11px;
  color: #7d7064;
  letter-spacing: 0.04em;
}

.attempt-cue {
  color: #b89970;
}

.spin-icon {
  animation: spin 0.9s linear infinite;
}

.atelier-modal-enter-active,
.atelier-modal-leave-active {
  transition: opacity 0.22s ease;

  .slider-modal {
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
  }
}

.atelier-modal-enter-from,
.atelier-modal-leave-to {
  opacity: 0;

  .slider-modal {
    opacity: 0;
    transform: translateY(8px) scale(0.97);
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes stage-shimmer {
  to {
    background-position: -200% 0;
  }
}

@keyframes text-shimmer {
  to {
    background-position: -200% 0;
  }
}

@keyframes sweep-across {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
}

@keyframes slider-shake {
  10%,
  90% {
    transform: translate3d(-3px, 0, 0);
  }
  20%,
  80% {
    transform: translate3d(5px, 0, 0);
  }
  30%,
  50%,
  70% {
    transform: translate3d(-6px, 0, 0);
  }
  40%,
  60% {
    transform: translate3d(6px, 0, 0);
  }
}
</style>
