<template>
  <transition name="modal-fade">
    <div
      v-if="poster"
      class="poster-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="`${poster.title} 海报预览`"
      @click.self="emit('close')"
    >
      <div class="poster-lightbox-shell">
        <button
          type="button"
          class="poster-lightbox-close"
          aria-label="关闭海报预览"
          @click="emit('close')"
        >
          ×
        </button>
        <img
          :src="poster.url"
          :alt="poster.title"
          class="poster-lightbox-img"
        />
        <div class="poster-lightbox-bar">
          <span>{{ poster.title }} · BANANA 3 COLLECTOR EDITION</span>
          <a
            :href="poster.url"
            :download="poster.filename"
            target="_blank"
            rel="noopener noreferrer"
            class="poster-download-link"
          >
            保存 3:4 原图海报 ↓
          </a>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
defineProps<{
  poster: { url: string; title: string; filename: string } | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()
</script>

<style lang="scss" scoped>
$mono: 'SF Mono', 'Menlo', 'Monaco', 'Consolas', ui-monospace, monospace;
$surface: #141210;
$border: #27231e;
$ivory: #f4ede3;
$muted: #b3a89a;
$gold: #d8b27c;
$on-primary: #120f0c;

.poster-lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 280;
  background: rgba(6, 5, 5, 0.92);
  backdrop-filter: blur(16px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.poster-lightbox-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: min(92vw, 620px);
}

.poster-lightbox-close {
  position: absolute;
  top: -14px;
  right: -14px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba($gold, 0.45);
  background: $surface;
  color: $ivory;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  z-index: 2;

  &:hover {
    border-color: $gold;
    color: $gold;
  }
}

.poster-lightbox-img {
  max-height: 82vh;
  max-width: min(90vw, 580px);
  aspect-ratio: 3 / 4;
  object-fit: contain;
  border-radius: 12px;
  border: 1px solid rgba($gold, 0.42);
  box-shadow: 0 36px 96px rgba(0, 0, 0, 0.85);
  background: #0c0b0a;
}

.poster-lightbox-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: $surface;
  border: 1px solid $border;

  span {
    font-family: $mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    color: $muted;
  }

  .poster-download-link {
    font-family: $mono;
    font-size: 11.5px;
    font-weight: 600;
    color: $gold;
    text-decoration: none;
    padding: 5px 12px;
    border-radius: 6px;
    border: 1px solid rgba($gold, 0.36);
    background: rgba($gold, 0.1);

    &:hover {
      background: $gold;
      color: $on-primary;
    }
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
