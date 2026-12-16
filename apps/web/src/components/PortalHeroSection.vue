<template>
  <!-- Asymmetric Editorial Salon Hero (7 / 5 Grid) -->
  <section class="hero-section">
    <div class="hero-grid">
      <div class="hero-copy">
        <div class="hero-edition">
          <span class="edition-dot"></span>
          <span class="edition-en">NOCTURNE EDITION · SALON NO. 02</span>
        </div>

        <div class="hero-wordmark">
          <img src="@/assets/wordmark-salon.png" alt="LoveLounge · 恋与酒歌" class="hero-wordmark-img" />
        </div>

        <p class="hero-whisper">“Between Starlight &amp; Midnight Pours”</p>

        <h1 class="hero-title">
          在星河与微醺之间，<br />
          <span class="hero-accent">收藏每一封心动。</span>
        </h1>

        <p class="hero-desc">
          {{ siteDescription }}
          步入属于不眠者的深宵沙龙：漫游 3D 爱情星河、展读旅人寄出的无名信笺，在手工特调酒单里寻回微醺的共鸣。
        </p>

        <div class="hero-buttons">
          <button type="button" class="btn-hero primary" @click="emit('scroll-to-galaxy')">
            <span>漫游 3D 爱情星河</span>
            <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button type="button" class="btn-hero outline" @click="emit('draw-serendipity')">
            <span>随机邂逅信笺</span>
          </button>
        </div>

        <!-- Horizontal Hairline Metrics Ledger Strip -->
        <div class="hero-metrics">
          <div class="metric-item">
            <strong>{{ padTwo(stats.loveCardCount) }}</strong>
            <span>公开信笺 · LETTERS</span>
          </div>
          <div class="metric-item">
            <strong>{{ padTwo(stats.cocktailCount) }}</strong>
            <span>原创特调 · POURS</span>
          </div>
          <div class="metric-item highlight">
            <strong>{{ stats.totalLikes.toLocaleString() }}</strong>
            <span>心动点赞 · RESONANCE</span>
          </div>
          <div class="metric-item">
            <strong>{{ padTwo(stats.baseCount) }}</strong>
            <span>馆藏基酒 · SPIRITS</span>
          </div>
        </div>
      </div>

      <!-- Museum-Framed Editorial Preview Stack -->
      <div class="hero-showcase">
        <article
          v-if="featuredCard"
          class="showcase-card letter-preview"
          role="button"
          tabindex="0"
          :style="{ '--card-tint': featuredCard.backgroundColor || '#C95D74' }"
          @click="emit('open-card', featuredCard)"
          @keydown.enter.prevent="emit('open-card', featuredCard)"
          @keydown.space.prevent="emit('open-card', featuredCard)"
        >
          <div class="wax-monogram">
            <span class="wax-dot"></span>
            <span>WAX · L-{{ padTwo(featuredCard.id) }}</span>
          </div>

          <div class="letter-preview-head">
            <span class="preview-recipient">致 {{ featuredCard.recipientName || '远方的你' }}</span>
            <span class="preview-date">{{ formatDate(featuredCard.createTime) || 'MIDNIGHT' }}</span>
          </div>

          <blockquote class="preview-quote">“{{ featuredCard.content }}”</blockquote>

          <div class="preview-footer">
            <span>{{ featuredCard.senderName }} · 留于深宵</span>
            <span class="read-link">♥ {{ featuredCard.likeCount }} 共鸣</span>
          </div>
        </article>

        <article
          v-if="featuredCocktail"
          class="showcase-card drink-preview"
          role="button"
          tabindex="0"
          :style="{ '--drink-tint': featuredCocktail.baseColor || '#D8B27C' }"
          @click="emit('open-cocktail', featuredCocktail)"
          @keydown.enter.prevent="emit('open-cocktail', featuredCocktail)"
          @keydown.space.prevent="emit('open-cocktail', featuredCocktail)"
        >
          <div class="drink-preview-body">
            <div class="drink-mini-art" :class="{ 'has-poster': Boolean(featuredCocktail.imageUrl) }">
              <img
                v-if="featuredCocktail.imageUrl"
                :src="resolveAssetUrl(featuredCocktail.imageUrl)"
                :alt="featuredCocktail.name"
              />
              <div v-else class="mini-glass-svg">
                <CocktailGlassArt
                  :base-en="featuredCocktail.baseNameEn"
                  :color="featuredCocktail.baseColor"
                  :uid="`hero-${featuredCocktail.id}`"
                />
              </div>
              <span class="mini-abv">{{ featuredCocktail.alcoholContent }}%</span>
            </div>
            <div class="drink-preview-info">
              <div class="drink-preview-top">
                <h3>{{ featuredCocktail.name }}</h3>
                <span class="head-pour-tag">HEAD POUR</span>
              </div>
              <p>{{ featuredCocktail.description }}</p>
              <div class="drink-preview-tags">
                <span v-for="ing in featuredCocktail.ingredients.slice(0, 3)" :key="ing.id">
                  {{ ing.name }} {{ ing.amount }}{{ ing.unit }}
                </span>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import CocktailGlassArt from '@/components/CocktailGlassArt.vue'
import { resolveAssetUrl, type PortalStats, type PublicCocktailCreation, type PublicLoveCard } from '@/api/portal'
import { formatDate, padTwo } from '@/utils/format'

defineProps<{
  siteDescription: string
  stats: PortalStats
  featuredCard: PublicLoveCard | null
  featuredCocktail: PublicCocktailCreation | null
}>()

const emit = defineEmits<{
  'scroll-to-galaxy': []
  'draw-serendipity': []
  'open-card': [card: PublicLoveCard]
  'open-cocktail': [cocktail: PublicCocktailCreation]
}>()
</script>

<style lang="scss" scoped>
@use '../styles/tokens' as *;

.hero-section {
  border-bottom: 1px solid $border;
  padding: 52px 32px 76px;
}

.hero-grid {
  max-width: 1216px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 52px;
  align-items: center;
}

.hero-edition {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 22px;

  .edition-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $gold;
    box-shadow: 0 0 8px rgba($gold, 0.7);
  }

  .edition-en {
    font-family: $mono;
    font-size: 11px;
    letter-spacing: 0.24em;
    color: $gold;
    font-weight: 500;
  }
}

.hero-wordmark {
  margin: 0 0 14px;
  max-width: 286px;
  line-height: 0;
}

.hero-wordmark-img {
  display: block;
  width: 100%;
  height: auto;
}

.hero-whisper {
  font-family: $serif;
  font-style: italic;
  font-size: 17px;
  color: rgba($gold, 0.82);
  letter-spacing: 0.03em;
  margin: 0 0 10px;
}

.hero-title {
  font-family: $serif;
  font-size: clamp(34px, 4.2vw, 52px);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.015em;
  margin: 0 0 22px;
  color: $ivory;

  .hero-accent {
    color: $gold;
    font-style: italic;
  }
}

.hero-desc {
  font-size: 15px;
  line-height: 1.85;
  color: $muted;
  max-width: 540px;
  margin: 0 0 32px;
}

.hero-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 44px;
}

.btn-hero {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 13px 24px;
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: all 0.22s ease;

  &.primary {
    border: 1px solid $gold;
    background: $gold;
    color: $on-primary;

    &:hover {
      background: $gold-hover;
      transform: translateY(-1px);
    }
  }

  &.outline {
    border: 1px solid rgba($gold, 0.42);
    background: transparent;
    color: $gold;

    &:hover {
      border-color: $gold;
      background: rgba($gold, 0.08);
    }
  }
}

.hero-metrics {
  padding-top: 28px;
  border-top: 1px solid $border;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;

  .metric-item {
    display: flex;
    flex-direction: column;
    gap: 4px;

    &:not(:first-child) {
      border-left: 1px solid $border;
      padding-left: 20px;
    }

    strong {
      font-family: $mono;
      font-size: 24px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
      color: $ivory;
      line-height: 1.1;
    }

    span {
      font-size: 10.5px;
      letter-spacing: 0.08em;
      color: $dim;
    }

    &.highlight strong {
      color: $gold;
    }
  }
}

.hero-showcase {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.showcase-card {
  position: relative;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($gold, 0.5);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.52);
  }

  &.letter-preview {
    padding: 26px 28px;
    background: $surface;
    border: 1px solid rgba($gold, 0.28);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
  }

  &.drink-preview {
    padding: 22px 24px;
    background: $elevated;
    border: 1px solid $border;
  }
}

.wax-monogram {
  position: absolute;
  top: -13px;
  right: 22px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 999px;
  background: $elevated;
  border: 1px solid rgba($rose, 0.5);
  font-family: $mono;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: $ivory;

  .wax-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--card-tint, $rose);
  }
}

.letter-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  margin-bottom: 14px;
  border-bottom: 1px solid $border;

  .preview-recipient {
    font-family: $serif;
    font-size: 14.5px;
    font-weight: 600;
    color: $ivory;
  }

  .preview-date {
    font-family: $mono;
    font-size: 11px;
    color: $dim;
  }
}

.preview-quote {
  margin: 0 0 16px;
  padding: 4px 0 4px 16px;
  border-left: 2px solid rgba($gold, 0.45);
  font-family: $serif;
  font-style: italic;
  font-size: 15px;
  line-height: 1.85;
  color: $muted;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.preview-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid rgba($border, 0.8);
  font-size: 11.5px;
  color: $dim;

  .read-link {
    font-family: $mono;
    color: $rose;
    font-weight: 500;
  }
}

.drink-preview-body {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.drink-mini-art {
  width: 68px;
  min-height: 82px;
  flex-shrink: 0;
  border-radius: 8px;
  background: $surface;
  border: 1px solid $border;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  overflow: hidden;
  padding: 6px;

  &.has-poster {
    position: relative;
    width: 78px;
    aspect-ratio: 3 / 4;
    min-height: 0;
    padding: 0;
    border-color: rgba($gold, 0.34);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 7px;
    }

    .mini-abv {
      position: absolute;
      right: 4px;
      bottom: 4px;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(12, 11, 10, 0.86);
      color: $gold;
      border: 1px solid rgba($gold, 0.3);
      font-size: 9.5px;
      line-height: 1.3;
    }
  }

  img {
    width: 100%;
    height: 60px;
    object-fit: cover;
    border-radius: 4px;
  }

  .mini-glass-svg {
    width: 44px;
    height: 44px;
  }

  .mini-abv {
    font-family: $mono;
    font-size: 10px;
    font-weight: 600;
    color: $dim;
  }
}

.drink-preview-info {
  flex: 1;
  min-width: 0;

  .drink-preview-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 5px;

    h3 {
      margin: 0;
      font-family: $serif;
      font-size: 16px;
      font-weight: 600;
      color: $ivory;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .head-pour-tag {
      flex-shrink: 0;
      font-family: $mono;
      font-size: 9.5px;
      letter-spacing: 0.08em;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba($gold, 0.12);
      border: 1px solid rgba($gold, 0.25);
      color: $gold;
    }
  }

  p {
    margin: 0 0 10px;
    font-size: 12.5px;
    line-height: 1.6;
    color: $dim;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.drink-preview-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  span {
    font-family: $mono;
    font-size: 10px;
    padding: 3px 8px;
    border-radius: 4px;
    background: $surface;
    border: 1px solid $border;
    color: $muted;
  }
}

@media (max-width: 1080px) {
  .hero-grid {
    grid-template-columns: 1fr;
    gap: 40px;
  }
}

@media (max-width: 768px) {
  .hero-section {
    padding: 28px 18px 48px;
  }

  .hero-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;

    .metric-item:nth-child(3) {
      border-left: none;
      padding-left: 0;
    }
  }
}
</style>
