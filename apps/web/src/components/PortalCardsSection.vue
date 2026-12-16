<template>
  <!-- Section 02: Epistolary Archive (Asymmetric Masonry Grid) -->
  <section id="cards" class="portal-section section-band">
    <div class="section-head split">
      <div>
        <div class="section-eyebrow">
          <span>02 · EPISTOLARY ARCHIVE</span>
        </div>
        <h2>恋爱卡片墙</h2>
        <p>每一封寄存于此的信函，都是城市未熄的余烬。支持按风格检索、点亮共鸣或匿名投递。</p>
      </div>

      <div class="section-tools">
        <div class="section-search">
          <svg viewBox="0 0 24 24" class="search-icon" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.7" />
            <path d="m20 20-3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
          <input
            v-model.trim="cardKeyword"
            type="text"
            placeholder="搜索收信人、署名或心动字句..."
            aria-label="搜索恋爱卡片"
          />
        </div>
        <button
          v-if="allowPublicCardSubmit"
          type="button"
          class="section-primary-btn"
          @click="emit('open-composer')"
        >
          写一封信
        </button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-group">
        <button
          v-for="opt in cardStyleOptions"
          :key="opt.value"
          type="button"
          class="chip-btn"
          :class="{ active: selectedCardStyle === opt.value }"
          @click="selectedCardStyle = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>

      <div class="sort-inline">
        <span class="sort-label">SORT:</span>
        <button
          type="button"
          class="sort-link"
          :class="{ active: cardSort === 'likes' }"
          @click="emit('update:cardSort', 'likes')"
        >
          最高心动
        </button>
        <span class="sort-sep">/</span>
        <button
          type="button"
          class="sort-link"
          :class="{ active: cardSort === 'latest' }"
          @click="emit('update:cardSort', 'latest')"
        >
          最新寄出
        </button>
      </div>
    </div>

    <div v-if="loading" class="skeleton-grid">
      <div v-for="n in 3" :key="n" class="skeleton-card"></div>
    </div>

    <div v-else-if="filteredCards.length === 0" class="empty-state">
      <p>没有找到匹配的恋爱卡片，换个关键词或风格看看吧。</p>
      <button type="button" class="reset-btn" @click="resetCardFilters">重置筛选</button>
    </div>

    <div v-else class="cards-grid">
      <article
        v-for="(card, idx) in filteredCards"
        :key="card.id"
        class="love-card-item"
        :class="{ 'featured-spread': idx === 0 && filteredCards.length > 1 }"
        role="button"
        tabindex="0"
        :style="{ '--card-accent': card.backgroundColor || '#C95D74' }"
        @click="emit('open-card', card)"
        @keydown.self.enter.prevent="emit('open-card', card)"
        @keydown.self.space.prevent="emit('open-card', card)"
      >
        <!-- Lead Featured Correspondence Header -->
        <div v-if="idx === 0 && filteredCards.length > 1" class="lead-card-head">
          <div class="lead-left">
            <span class="seal-medallion">封</span>
            <div>
              <span class="card-index">FEATURED CORRESPONDENCE · NO. 01</span>
              <h3 class="card-recipient-title">致 {{ card.recipientName || '远方的你' }}</h3>
            </div>
          </div>
          <span class="card-date-mono">{{ formatDate(card.createTime) || 'NOCTURNE' }}</span>
        </div>

        <!-- Standard Single-Column Editorial Header -->
        <template v-else>
          <div class="card-top">
            <span class="card-index">NO. {{ padTwo(idx + 1) }} · {{ getCardStyleLabel(card.cardStyle) }}</span>
            <i class="wax-dot-sm"></i>
          </div>
          <h3 class="card-recipient-title">致 {{ card.recipientName || '远方的你' }}</h3>
        </template>

        <p class="card-body">“{{ card.content }}”</p>

        <!-- Paired Cocktail Callout inside Lead Spread -->
        <div v-if="idx === 0 && filteredCards.length > 1 && card.pairedCocktail" class="lead-pairing-note">
          <span class="pairing-kicker">PAIRING POUR · 佐酒推荐</span>
          <p>{{ card.pairedCocktail.name }}（{{ card.pairedCocktail.baseName }}特调）</p>
        </div>

        <div class="card-footer">
          <span class="card-sender">{{ card.senderName }}</span>
          <div class="card-actions">
            <span class="stat-pill">
              <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.7" />
                <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7" />
              </svg>
              {{ card.viewCount }}
            </span>
            <button
              type="button"
              class="like-btn"
              :class="{ liked: likedCardIds.has(card.id) }"
              :aria-pressed="likedCardIds.has(card.id)"
              aria-label="点赞这张恋爱卡片"
              @click.stop="emit('like-card', card)"
            >
              <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                <path
                  d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                  :fill="likedCardIds.has(card.id) ? 'currentColor' : 'none'"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linejoin="round"
                />
              </svg>
              <span>{{ card.likeCount }}</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { PublicLoveCard } from '@/api/portal'
import { formatDate, padTwo } from '@/utils/format'

const props = defineProps<{
  loveCards: PublicLoveCard[]
  loading: boolean
  allowPublicCardSubmit: boolean
  likedCardIds: Set<number>
  cardSort: 'likes' | 'latest'
}>()

const emit = defineEmits<{
  'update:cardSort': [value: 'likes' | 'latest']
  'open-composer': []
  'open-card': [card: PublicLoveCard]
  'like-card': [card: PublicLoveCard]
}>()

const cardKeyword = ref('')
const selectedCardStyle = ref<string>('all')

const cardStyleOptions = [
  { label: '全部风格', value: 'all' },
  { label: '浪漫', value: 'romantic' },
  { label: '优雅', value: 'elegant' },
  { label: '可爱', value: 'cute' },
  { label: '简约', value: 'simple' }
]

const filteredCards = computed(() => {
  const kw = cardKeyword.value.toLowerCase()
  const list = props.loveCards.filter((card) => {
    if (selectedCardStyle.value !== 'all' && card.cardStyle !== selectedCardStyle.value) {
      return false
    }
    if (!kw) return true
    return (
      card.content.toLowerCase().includes(kw) ||
      card.recipientName.toLowerCase().includes(kw) ||
      card.senderName.toLowerCase().includes(kw)
    )
  })

  return [...list].sort((a, b) => {
    if (props.cardSort === 'latest') {
      return b.createTime.localeCompare(a.createTime) || b.id - a.id
    }
    return b.likeCount - a.likeCount || b.id - a.id
  })
})

function getCardStyleLabel(style: string): string {
  const map: Record<string, string> = {
    romantic: '浪漫',
    elegant: '优雅',
    cute: '可爱',
    simple: '简约'
  }
  return map[style] || '浪漫'
}

function resetCardFilters() {
  cardKeyword.value = ''
  selectedCardStyle.value = 'all'
}
</script>

<style lang="scss" scoped>
@use '../styles/tokens' as *;

.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.love-card-item {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px;
  min-height: 230px;
  border-radius: 12px;
  background: $surface;
  border: 1px solid $border;
  cursor: pointer;
  transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($gold, 0.42);
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  }

  &.featured-spread {
    grid-column: span 2;
    padding: 30px 32px;
    border-color: rgba($gold, 0.34);

    .card-body {
      font-size: 17px;
      line-height: 1.9;
      -webkit-line-clamp: 5;
    }
  }
}

.lead-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 16px;
  margin-bottom: 18px;
  border-bottom: 1px solid $border;

  .lead-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .seal-medallion {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba($rose, 0.14);
    border: 1px solid rgba($rose, 0.42);
    font-family: $serif;
    font-size: 12.5px;
    font-weight: 700;
    color: $rose;
  }

  .card-date-mono {
    font-family: $mono;
    font-size: 11px;
    color: $dim;
    white-space: nowrap;
  }
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.card-index {
  display: block;
  font-family: $mono;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: $gold;
}

.wax-dot-sm {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--card-accent, $rose);
}

.card-recipient-title {
  margin: 2px 0 10px;
  font-family: $serif;
  font-size: 16.5px;
  font-weight: 600;
  color: $ivory;
}

.card-body {
  font-family: $serif;
  font-style: italic;
  font-size: 14.5px;
  line-height: 1.85;
  color: $muted;
  margin: 0 0 20px;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.lead-pairing-note {
  padding: 12px 16px;
  margin-bottom: 18px;
  border-radius: 8px;
  background: rgba(28, 25, 22, 0.75);
  border-left: 2px solid rgba($gold, 0.5);

  .pairing-kicker {
    display: block;
    font-family: $mono;
    font-size: 9.5px;
    letter-spacing: 0.16em;
    color: $gold;
    margin-bottom: 4px;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: $ivory;
  }
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid rgba($border, 0.8);

  .card-sender {
    font-family: $mono;
    font-size: 11px;
    color: $dim;
  }

  .card-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

@media (max-width: 1080px) {
  .cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }

  .love-card-item.featured-spread {
    grid-column: span 1;
    padding: 24px;
  }
}
</style>
