<template>
  <transition name="modal-fade">
    <div
      v-if="card"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="恋爱卡片详情"
      @click.self="emit('close')"
    >
      <div class="modal-panel">
        <button type="button" class="modal-close" aria-label="关闭" @click="emit('close')">×</button>

        <div
          class="letter-sheet"
          :style="{ '--sheet-color': card.backgroundColor || '#E86A92' }"
        >
          <div class="sheet-inner-border">
            <div class="sheet-top">
              <span class="sheet-to">DEAR · {{ card.recipientName || '远方的你' }}</span>
              <span class="sheet-style">{{ getCardStyleLabel(card.cardStyle) }}</span>
            </div>
            <p class="sheet-content">“{{ card.content }}”</p>
            <div class="sheet-sign">
              <span>—— {{ card.senderName }}</span>
              <small v-if="card.createTime">{{ formatDate(card.createTime) }}</small>
            </div>
          </div>
        </div>

        <div
          v-if="card.pairedCocktail"
          class="paired-banner cocktail-link"
          role="button"
          tabindex="0"
          @click="emit('jump-cocktail', card.pairedCocktail.id)"
          @keydown.enter.prevent="emit('jump-cocktail', card.pairedCocktail.id)"
          @keydown.space.prevent="emit('jump-cocktail', card.pairedCocktail.id)"
        >
          <div>
            <span class="paired-eyebrow">PAIRING POUR · 佐酒推荐</span>
            <strong>{{ card.pairedCocktail.name }}</strong>
            <small>（{{ card.pairedCocktail.baseName }}特调）</small>
          </div>
          <span class="paired-arrow">品鉴配方 →</span>
        </div>

        <div class="modal-actions">
          <span class="modal-views">{{ card.viewCount }} 次浏览</span>
          <div class="modal-btns">
            <button
              type="button"
              class="modal-btn poster"
              :disabled="exportingPoster"
              @click="emit('download-poster', card)"
            >
              {{ exportingPoster ? '绘制中...' : '保存明信片' }}
            </button>
            <button type="button" class="modal-btn" @click="emit('copy-share', card.id)">
              分享链接
            </button>
            <button type="button" class="modal-btn" @click="emit('copy-quote', card)">
              复制情话
            </button>
            <button
              type="button"
              class="modal-btn heart"
              :class="{ liked }"
              :aria-pressed="liked"
              aria-label="点赞恋爱卡片"
              @click="emit('like', card)"
            >
              <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                <path
                  d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                  :fill="liked ? 'currentColor' : 'none'"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linejoin="round"
                />
              </svg>
              <span>{{ card.likeCount }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import type { PublicLoveCard } from '@/api/portal'

defineProps<{
  card: PublicLoveCard | null
  liked: boolean
  exportingPoster: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'jump-cocktail', id: number): void
  (e: 'download-poster', card: PublicLoveCard): void
  (e: 'copy-share', id: number): void
  (e: 'copy-quote', card: PublicLoveCard): void
  (e: 'like', card: PublicLoveCard): void
}>()

function getCardStyleLabel(style: string): string {
  const map: Record<string, string> = {
    romantic: '浪漫',
    elegant: '优雅',
    cute: '可爱',
    simple: '简约'
  }
  return map[style] || '浪漫'
}

function formatDate(raw: string): string {
  return raw ? raw.slice(0, 10) : ''
}
</script>

<style lang="scss" scoped>
$serif: 'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
$mono: 'SF Mono', 'Menlo', 'Monaco', 'Consolas', ui-monospace, monospace;
$surface: #141210;
$elevated: #1c1916;
$border: #27231e;
$ivory: #f4ede3;
$muted: #b3a89a;
$dim: #7a7066;
$gold: #d8b27c;
$gold-hover: #e4c28f;
$on-primary: #120f0c;
$rose: #c95d74;

.ico-sm {
  width: 14px;
  height: 14px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(8, 7, 6, 0.84);
  backdrop-filter: blur(12px);
}

.modal-panel {
  position: relative;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px;
  border-radius: 14px;
  background: $surface;
  border: 1px solid rgba($gold, 0.3);
  box-shadow: 0 32px 84px rgba(0, 0, 0, 0.8);
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 14px;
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
    border-color: rgba($gold, 0.55);
    color: $ivory;
  }
}

.letter-sheet {
  padding: 8px;
  border-radius: 12px;
  background: #0c0b0a;
  border: 1px solid rgba($gold, 0.25);
  margin: 8px 0 18px;
}

.sheet-inner-border {
  padding: 24px 26px;
  border-radius: 8px;
  border: 1px solid $border;

  .sheet-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 12px;
    margin-bottom: 18px;
    border-bottom: 1px solid $border;

    .sheet-to {
      font-family: $mono;
      font-size: 11.5px;
      letter-spacing: 0.14em;
      font-weight: 600;
      color: $gold;
    }

    .sheet-style {
      font-family: $mono;
      font-size: 10.5px;
      padding: 2px 9px;
      border-radius: 4px;
      background: $elevated;
      border: 1px solid $border;
      color: $muted;
    }
  }

  .sheet-content {
    font-family: $serif;
    font-style: italic;
    font-size: 19px;
    line-height: 2;
    color: $ivory;
    margin: 0 0 22px;
    white-space: pre-wrap;
    border-left: 2px solid rgba($gold, 0.45);
    padding-left: 16px;
  }

  .sheet-sign {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    color: $muted;

    small {
      font-family: $mono;
      color: $dim;
    }
  }
}

.paired-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  margin: 14px 0 8px;
  border-radius: 10px;
  border: 1px solid rgba($gold, 0.26);
  background: $elevated;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba($gold, 0.55);
  }

  .paired-eyebrow {
    display: block;
    font-family: $mono;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: $gold;
    margin-bottom: 4px;
  }

  strong {
    font-family: $serif;
    font-size: 15.5px;
    color: $ivory;
  }

  small {
    color: $dim;
    font-size: 12px;
  }

  .paired-arrow {
    flex-shrink: 0;
    font-family: $mono;
    font-size: 11.5px;
    color: $gold;
    font-weight: 500;
  }
}

.modal-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  .modal-views {
    font-family: $mono;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: $dim;
  }

  .modal-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .modal-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 6px;
    border: 1px solid $border;
    background: $elevated;
    color: $ivory;
    font-size: 12.5px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      border-color: rgba($gold, 0.52);
      color: $gold;
    }

    &.poster {
      border-color: $gold;
      background: $gold;
      color: $on-primary;
      font-weight: 600;

      &:hover:not(:disabled) {
        background: $gold-hover;
        color: $on-primary;
      }

      &:disabled {
        opacity: 0.55;
        cursor: wait;
      }
    }

    &.heart.liked,
    &.heart:hover {
      background: $rose;
      border-color: $rose;
      color: #fff;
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
