<template>
  <!-- Section 03: Midnight Speakeasy Tasting Menu (2-Column Horizontal Cards) -->
  <section id="cocktails" class="portal-section">
    <div class="section-head split">
      <div>
        <div class="section-eyebrow">
          <span>03 · SIGNATURE POURS</span>
        </div>
        <h2>微醺酒单</h2>
        <p>每一款特调都记录着独一无二的基酒风骨与配料比例。点击酒单即可展读完整调酒手记。</p>
      </div>

      <div class="section-tools">
        <div class="section-search">
          <svg viewBox="0 0 24 24" class="search-icon" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.7" />
            <path d="m20 20-3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
          <input
            v-model.trim="cocktailKeyword"
            type="text"
            placeholder="搜索酒名、风味或配料..."
            aria-label="搜索特调鸡尾酒"
          />
        </div>
        <button type="button" class="section-outline-btn" @click="emit('open-matcher')">
          今晚喝什么 (Mood Matcher)
        </button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-group">
        <button
          type="button"
          class="chip-btn"
          :class="{ active: selectedBaseId === 0 }"
          @click="emit('update:selectedBaseId', 0)"
        >
          全部特调
        </button>
        <button
          v-for="base in bases"
          :key="base.id"
          type="button"
          class="chip-btn"
          :class="{ active: selectedBaseId === base.id }"
          @click="emit('update:selectedBaseId', base.id)"
        >
          <i class="spirit-dot" :style="{ background: base.color }"></i>
          {{ base.name }}
        </button>
      </div>

      <div class="sort-inline">
        <span class="sort-label">SORT:</span>
        <button
          type="button"
          class="sort-link"
          :class="{ active: cocktailSort === 'likes' }"
          @click="cocktailSort = 'likes'"
        >
          人气最高
        </button>
        <span class="sort-sep">/</span>
        <button
          type="button"
          class="sort-link"
          :class="{ active: cocktailSort === 'latest' }"
          @click="cocktailSort = 'latest'"
        >
          最新调制
        </button>
        <span class="sort-sep">/</span>
        <button
          type="button"
          class="sort-link"
          :class="{ active: cocktailSort === 'abv' }"
          @click="cocktailSort = 'abv'"
        >
          酒精度
        </button>
      </div>
    </div>

    <div v-if="loading" class="skeleton-grid two-col">
      <div v-for="n in 4" :key="n" class="skeleton-card tall"></div>
    </div>

    <div v-else-if="filteredCocktails.length === 0" class="empty-state">
      <p>该筛选条件下暂无公开特调，试试查看全部酒单。</p>
      <button type="button" class="reset-btn" @click="resetCocktailFilters">查看全部特调</button>
    </div>

    <div v-else class="cocktails-grid">
      <article
        v-for="(drink, idx) in filteredCocktails"
        :key="drink.id"
        class="cocktail-card"
        role="button"
        tabindex="0"
        :style="{ '--drink-accent': drink.baseColor || '#D8B27C' }"
        @click="emit('open-cocktail', drink)"
        @keydown.self.enter.prevent="emit('open-cocktail', drink)"
        @keydown.self.space.prevent="emit('open-cocktail', drink)"
      >
        <!-- Left 40%: Pour Spec & Visual Frame -->
        <div class="cocktail-spec-col">
          <div class="spec-top">
            <span class="pour-no-pill">POUR NO. {{ padTwo(idx + 1) }}</span>
            <span class="abv-mono">ABV {{ drink.alcoholContent }}%</span>
          </div>

          <div class="cocktail-visual">
            <img
              v-if="drink.imageUrl"
              :src="resolveAssetUrl(drink.imageUrl)"
              :alt="drink.name"
              loading="lazy"
            />
            <div v-else class="cocktail-art-fallback">
              <div class="art-ring">
                <div class="art-glass-svg">
                  <CocktailGlassArt :base-en="drink.baseNameEn" :color="drink.baseColor" :uid="`grid-${drink.id}`" />
                </div>
              </div>
              <span class="art-caption">{{ drink.baseNameEn || drink.baseName }}</span>
            </div>
          </div>

          <div v-if="drink.pairedCard" class="paired-bookmark">
            ♥ 羁绊信笺 · 致 {{ drink.pairedCard.recipientName || '远方的你' }}
          </div>
          <div v-else class="paired-bookmark muted">
            ✦ {{ drink.baseName }} · by {{ drink.creatorName }}
          </div>
        </div>

        <!-- Right 60%: Editorial Notes & Proportion Ledger -->
        <div class="cocktail-content">
          <div>
            <div class="cocktail-title-row">
              <h3>{{ drink.name }}</h3>
              <span class="creator-tag">{{ drink.baseName }}</span>
            </div>

            <p class="cocktail-desc">{{ drink.description || '一杯在深夜星河下缓缓绽放的微醺特调。' }}</p>

            <!-- Stitch Hairline Proportion Ledger -->
            <div class="proportion-ledger">
              <div class="ledger-line">
                <span>{{ drink.baseName }} ({{ drink.baseNameEn || 'Base' }})</span>
                <strong>{{ drink.alcoholContent }}% ABV</strong>
              </div>
              <div
                v-for="ing in drink.ingredients.slice(0, 3)"
                :key="`${drink.id}-${ing.id}`"
                class="ledger-line"
              >
                <span>{{ ing.name }}</span>
                <strong>{{ ing.amount }} {{ ing.unit }}</strong>
              </div>
            </div>
          </div>

          <div class="cocktail-footer">
            <span class="taste-cta">品尝特调 →</span>
            <div class="footer-right-stats">
              <span class="stat-pill">{{ drink.viewCount }} 品鉴</span>
              <button
                type="button"
                class="like-btn"
                :class="{ liked: likedCocktailIds.has(drink.id) }"
                :aria-pressed="likedCocktailIds.has(drink.id)"
                aria-label="点赞这杯特调"
                @click.stop="emit('like-cocktail', drink)"
              >
                <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                  <path
                    d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                    :fill="likedCocktailIds.has(drink.id) ? 'currentColor' : 'none'"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linejoin="round"
                  />
                </svg>
                <span>{{ drink.likeCount }}</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import CocktailGlassArt from '@/components/CocktailGlassArt.vue'
import { resolveAssetUrl, type CocktailBase, type PublicCocktailCreation } from '@/api/portal'
import { padTwo } from '@/utils/format'

const props = defineProps<{
  cocktails: PublicCocktailCreation[]
  bases: CocktailBase[]
  loading: boolean
  likedCocktailIds: Set<number>
  selectedBaseId: number
}>()

const emit = defineEmits<{
  'update:selectedBaseId': [value: number]
  'open-matcher': []
  'open-cocktail': [drink: PublicCocktailCreation]
  'like-cocktail': [drink: PublicCocktailCreation]
}>()

const cocktailKeyword = ref('')
const cocktailSort = ref<'likes' | 'latest' | 'abv'>('likes')

const filteredCocktails = computed(() => {
  const kw = cocktailKeyword.value.toLowerCase()
  const list = props.cocktails.filter((drink) => {
    if (props.selectedBaseId && drink.baseId !== props.selectedBaseId) {
      return false
    }
    if (!kw) return true
    return (
      drink.name.toLowerCase().includes(kw) ||
      drink.description.toLowerCase().includes(kw) ||
      drink.baseName.toLowerCase().includes(kw) ||
      drink.ingredients.some((i) => (i.name || '').toLowerCase().includes(kw))
    )
  })

  return [...list].sort((a, b) => {
    if (cocktailSort.value === 'latest') {
      return b.createTime.localeCompare(a.createTime) || b.id - a.id
    }
    if (cocktailSort.value === 'abv') {
      return a.alcoholContent - b.alcoholContent || b.likeCount - a.likeCount
    }
    return b.likeCount - a.likeCount || b.id - a.id
  })
})

function resetCocktailFilters() {
  cocktailKeyword.value = ''
  emit('update:selectedBaseId', 0)
}
</script>

<style lang="scss" scoped>
@use '../styles/tokens' as *;

.cocktails-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.cocktail-card {
  display: grid;
  grid-template-columns: minmax(0, 42%) minmax(0, 58%);
  gap: 22px;
  padding: 24px;
  border-radius: 12px;
  background: $surface;
  border: 1px solid $border;
  cursor: pointer;
  transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($gold, 0.44);
    box-shadow: 0 20px 46px rgba(0, 0, 0, 0.48);
  }
}

.cocktail-spec-col {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-right: 20px;
  border-right: 1px solid $border;

  .spec-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 14px;
  }

  .pour-no-pill {
    font-family: $mono;
    font-size: 9.5px;
    letter-spacing: 0.1em;
    padding: 2px 8px;
    border-radius: 4px;
    background: rgba($gold, 0.1);
    border: 1px solid rgba($gold, 0.24);
    color: $gold;
  }

  .abv-mono {
    font-family: $mono;
    font-size: 11.5px;
    font-weight: 600;
    color: $ivory;
  }
}

.cocktail-visual {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 3 / 4;
  width: 100%;
  max-width: 210px;
  margin: 4px auto 14px;
  border-radius: 10px;
  background: #0c0b0a;
  border: 1px solid rgba($gold, 0.32);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 0;
    border: none;
    display: block;
    transition: transform 0.35s ease;
  }

  .cocktail-card:hover & img {
    transform: scale(1.03);
  }
}

.cocktail-art-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 0;

  .art-ring {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, var(--drink-accent) 22%, #1c1916), #0c0b0a);
    border: 1px solid rgba($gold, 0.28);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .art-glass-svg {
    width: 68px;
    height: 68px;
  }

  .art-caption {
    font-family: $mono;
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: $dim;
  }
}

.paired-bookmark {
  font-family: $serif;
  font-size: 11.5px;
  color: $rose-soft;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &.muted {
    font-family: $mono;
    font-size: 10.5px;
    color: $dim;
  }
}

.cocktail-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.cocktail-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;

  h3 {
    margin: 0;
    font-family: $serif;
    font-size: 19px;
    font-weight: 600;
    color: $ivory;
  }

  .creator-tag {
    font-family: $mono;
    font-size: 10.5px;
    color: $gold;
    white-space: nowrap;
  }
}

.cocktail-desc {
  margin: 0 0 14px;
  font-size: 12.5px;
  line-height: 1.7;
  color: $muted;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.proportion-ledger {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
  font-family: $mono;
  font-size: 11px;

  .ledger-line {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding-bottom: 5px;
    border-bottom: 1px solid rgba($border, 0.65);

    &:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    span {
      color: $dim;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    strong {
      color: $ivory;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
  }
}

.cocktail-footer {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid rgba($border, 0.8);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  .taste-cta {
    font-size: 12px;
    font-weight: 500;
    color: $gold;
    letter-spacing: 0.04em;
  }

  .footer-right-stats {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

@media (max-width: 1080px) {
  .cocktails-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .cocktail-card {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .cocktail-spec-col {
    padding-right: 0;
    padding-bottom: 16px;
    border-right: none;
    border-bottom: 1px solid $border;
  }
}
</style>
