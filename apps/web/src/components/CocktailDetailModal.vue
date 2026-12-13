<template>
  <transition name="modal-fade">
    <div
      v-if="cocktail"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="`${cocktail.name} 特调详情`"
      @click.self="emit('close')"
    >
      <div class="modal-panel wide">
        <button type="button" class="modal-close" aria-label="关闭" @click="emit('close')">×</button>

        <div class="cocktail-modal-hero" :style="{ '--drink-accent': cocktail.baseColor || '#E6B87D' }">
          <button
            v-if="cocktail.imageUrl"
            type="button"
            class="cocktail-poster-trigger"
            title="点击放大查看完整海报卡片"
            @click="emit('open-poster', cocktail)"
          >
            <img
              :src="resolveAssetUrl(cocktail.imageUrl)"
              :alt="cocktail.name"
            />
            <span class="poster-zoom-badge">放大海报</span>
          </button>
          <div v-else class="cocktail-modal-art">
            <div class="art-glass-svg">
              <CocktailGlassArt
                :base-en="cocktail.baseNameEn"
                :color="cocktail.baseColor"
                :uid="`modal-${cocktail.id}`"
              />
            </div>
          </div>
          <div class="cocktail-modal-head">
            <span class="modal-base-pill">
              {{ cocktail.baseName }} · {{ cocktail.baseNameEn }} · {{ cocktail.alcoholContent }}% ABV
            </span>
            <h2>{{ cocktail.name }}</h2>
            <p class="modal-creator">调酒师：{{ cocktail.creatorName }}</p>
          </div>
        </div>

        <p class="modal-desc">{{ cocktail.description || '一杯在深夜星河下缓缓绽放的微醺特调。' }}</p>

        <div class="recipe-box">
          <div class="recipe-head">
            <h4>特调配方手记</h4>
            <span>RECIPE PROPORTIONS</span>
          </div>
          <ul v-if="cocktail.ingredients.length" class="recipe-list">
            <li>
              <span class="ing-name">基酒 · {{ cocktail.baseName }}</span>
              <span class="ing-dots"></span>
              <span class="ing-amount">{{ cocktail.alcoholContent }}% ABV</span>
            </li>
            <li v-for="ing in cocktail.ingredients" :key="ing.id">
              <span class="ing-name">{{ ing.name }}</span>
              <span class="ing-dots"></span>
              <span class="ing-amount">{{ ing.amount }} {{ ing.unit }}</span>
            </li>
          </ul>
          <p v-else class="recipe-empty">纯饮基酒风味，建议搭配大块老冰慢品。</p>
        </div>

        <div
          v-if="cocktail.pairedCard"
          class="paired-banner letter-link"
          role="button"
          tabindex="0"
          :style="{ '--pair-accent': cocktail.pairedCard.backgroundColor || '#E86A92' }"
          @click="emit('jump-card', cocktail.pairedCard.id)"
          @keydown.enter.prevent="emit('jump-card', cocktail.pairedCard.id)"
          @keydown.space.prevent="emit('jump-card', cocktail.pairedCard.id)"
        >
          <div class="paired-letter-copy">
            <span class="paired-eyebrow">
              ♥ COMPANION LETTER · 与这杯酒相伴的信笺（致 {{ cocktail.pairedCard.recipientName || '远方的你' }}）
            </span>
            <p>“{{ cocktail.pairedCard.excerpt }}”</p>
          </div>
          <span class="paired-arrow">展信细读 →</span>
        </div>

        <div class="modal-actions">
          <span class="modal-views">{{ cocktail.viewCount }} 次品鉴</span>
          <div class="modal-btns">
            <button
              v-if="cocktail.imageUrl"
              type="button"
              class="modal-btn"
              @click="emit('open-poster', cocktail)"
            >
              放大原图海报
            </button>
            <button
              type="button"
              class="modal-btn poster"
              :disabled="exportingPoster"
              @click="emit('download-poster', cocktail)"
            >
              {{ exportingPoster ? '绘制中...' : '保存酒单海报' }}
            </button>
            <button type="button" class="modal-btn" @click="emit('copy-share', cocktail.id)">
              复制酒单链接
            </button>
            <button
              type="button"
              class="modal-btn heart"
              :class="{ liked }"
              :aria-pressed="liked"
              aria-label="点赞特调鸡尾酒"
              @click="emit('like', cocktail)"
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
              <span>{{ cocktail.likeCount }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import CocktailGlassArt from '@/components/CocktailGlassArt.vue'
import { resolveAssetUrl, type PublicCocktailCreation } from '@/api/portal'

defineProps<{
  cocktail: PublicCocktailCreation | null
  liked: boolean
  exportingPoster: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'open-poster', drink: PublicCocktailCreation): void
  (e: 'jump-card', id: number): void
  (e: 'download-poster', drink: PublicCocktailCreation): void
  (e: 'copy-share', id: number): void
  (e: 'like', drink: PublicCocktailCreation): void
}>()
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

  &.wide {
    max-width: 600px;
  }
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

.cocktail-modal-hero {
  display: flex;
  gap: 20px;
  align-items: center;
  margin-bottom: 18px;
  padding-right: 28px;

  .cocktail-poster-trigger {
    position: relative;
    padding: 0;
    border: 1px solid rgba($gold, 0.38);
    border-radius: 10px;
    background: #0c0b0a;
    width: 176px;
    aspect-ratio: 3 / 4;
    flex-shrink: 0;
    overflow: hidden;
    cursor: zoom-in;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.62);
    transition: border-color 0.22s ease, transform 0.22s ease;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .poster-zoom-badge {
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 8px;
      padding: 4px 8px;
      border-radius: 6px;
      background: rgba(12, 11, 10, 0.84);
      border: 1px solid rgba($gold, 0.34);
      color: $gold;
      font-family: $mono;
      font-size: 10px;
      letter-spacing: 0.08em;
      text-align: center;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity 0.2s ease, transform 0.2s ease;
    }

    &:hover {
      border-color: $gold;
      transform: translateY(-2px);

      .poster-zoom-badge {
        opacity: 1;
        transform: translateY(0);
      }
    }
  }

  .cocktail-modal-art {
    width: 112px;
    height: 112px;
    border-radius: 10px;
    flex-shrink: 0;
    object-fit: cover;
    background: #0c0b0a;
    border: 1px solid rgba($gold, 0.25);
    display: flex;
    align-items: center;
    justify-content: center;

    .art-glass-svg {
      width: 76px;
      height: 76px;
    }
  }

  .modal-base-pill {
    display: inline-block;
    font-family: $mono;
    font-size: 10.5px;
    padding: 3px 9px;
    border-radius: 4px;
    background: rgba($gold, 0.12);
    border: 1px solid rgba($gold, 0.24);
    color: $gold;
    margin-bottom: 8px;
  }

  h2 {
    margin: 0 0 6px;
    font-family: $serif;
    font-size: 24px;
    color: $ivory;
  }

  .modal-creator {
    margin: 0;
    font-size: 12.5px;
    color: $dim;
  }
}

.modal-desc {
  margin: 0 0 18px;
  font-size: 14px;
  line-height: 1.85;
  color: $muted;
}

.recipe-box {
  padding: 18px 20px;
  border-radius: 10px;
  background: #0c0b0a;
  border: 1px solid $border;
  margin-bottom: 20px;

  .recipe-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 14px;

    h4 {
      margin: 0;
      font-family: $serif;
      font-size: 15px;
      color: $gold;
    }

    span {
      font-family: $mono;
      font-size: 10px;
      letter-spacing: 0.16em;
      color: $dim;
    }
  }

  .recipe-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;

    li {
      display: flex;
      align-items: baseline;
      gap: 10px;
      font-size: 13px;

      .ing-name {
        color: $ivory;
        white-space: nowrap;
      }

      .ing-dots {
        flex: 1;
        border-bottom: 1px dotted rgba($gold, 0.25);
        transform: translateY(-3px);
      }

      .ing-amount {
        font-family: $mono;
        font-variant-numeric: tabular-nums;
        color: $gold;
        white-space: nowrap;
      }
    }
  }

  .recipe-empty {
    margin: 0;
    font-size: 13px;
    color: $dim;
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

  .paired-letter-copy {
    min-width: 0;

    p {
      margin: 0;
      font-family: $serif;
      font-style: italic;
      font-size: 13.5px;
      line-height: 1.65;
      color: $ivory;
    }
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

@media (max-width: 768px) {
  .cocktail-modal-hero {
    flex-direction: column;
    text-align: center;
    padding-right: 0;
  }
}
</style>
