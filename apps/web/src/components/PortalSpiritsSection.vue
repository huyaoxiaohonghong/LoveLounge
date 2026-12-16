<template>
  <!-- Section 04: Cellar Spirits Atlas (Architectural Hairline Ledger) -->
  <section id="spirits" class="portal-section section-band">
    <div class="section-head split">
      <div>
        <div class="section-eyebrow">
          <span>04 · SPIRITS ARCHIVE</span>
        </div>
        <h2>基酒图鉴</h2>
      </div>
      <p>六大经典烈酒基酒构成微醺酒馆的灵魂骨架。点击任意行即可在上方酒单定位对应特调。</p>
    </div>

    <div class="spirits-ledger">
      <div
        v-for="(base, idx) in bases"
        :key="base.id"
        class="spirit-ledger-row"
        role="button"
        tabindex="0"
        :style="{ '--spirit-color': base.color === '#FFFFFF' ? '#D8B27C' : base.color }"
        @click="emit('select-spirit', base.id)"
        @keydown.enter.prevent="emit('select-spirit', base.id)"
        @keydown.space.prevent="emit('select-spirit', base.id)"
      >
        <div class="spirit-id-col">
          <span class="spirit-no">{{ padTwo(idx + 1) }}</span>
          <span class="spirit-medallion"></span>
          <div class="spirit-title-wrap">
            <h3>{{ base.name }}</h3>
            <span class="spirit-en">{{ base.nameEn }} · {{ base.alcoholContent }}% vol</span>
          </div>
        </div>

        <div class="spirit-intensity-col">
          <span class="intensity-label">INTENSITY</span>
          <div class="abv-meter">
            <div class="abv-bar" :style="{ width: `${Math.min(100, (base.alcoholContent / 60) * 100)}%` }"></div>
          </div>
          <span class="abv-val">{{ base.alcoholContent }}%</span>
        </div>

        <p class="spirit-desc">{{ base.description }}</p>

        <span class="spirit-link">查看 {{ countCocktailsByBase(base.id) }} 款特调 →</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { CocktailBase, PublicCocktailCreation } from '@/api/portal'
import { padTwo } from '@/utils/format'

const props = defineProps<{
  bases: CocktailBase[]
  cocktails: PublicCocktailCreation[]
}>()

const emit = defineEmits<{
  'select-spirit': [baseId: number]
}>()

function countCocktailsByBase(baseId: number): number {
  return props.cocktails.filter((c) => c.baseId === baseId).length
}
</script>

<style lang="scss" scoped>
@use '../styles/tokens' as *;

.spirits-ledger {
  border-top: 1px solid $border;
  border-bottom: 1px solid $border;
}

.spirit-ledger-row {
  display: grid;
  grid-template-columns: minmax(230px, 1.1fr) minmax(180px, 0.95fr) minmax(200px, 1.35fr) auto;
  align-items: center;
  gap: 24px;
  padding: 20px 12px;
  border-bottom: 1px solid rgba($border, 0.72);
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.2s ease;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: rgba(28, 25, 22, 0.52);

    .spirit-link {
      text-decoration: underline;
    }
  }
}

.spirit-id-col {
  display: flex;
  align-items: center;
  gap: 14px;

  .spirit-no {
    font-family: $mono;
    font-size: 13px;
    color: $dim;
    width: 22px;
  }

  .spirit-medallion {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--spirit-color);
    box-shadow: 0 0 10px color-mix(in srgb, var(--spirit-color) 55%, transparent);
  }

  .spirit-title-wrap {
    h3 {
      margin: 0;
      font-family: $serif;
      font-size: 16px;
      font-weight: 600;
      color: $ivory;
    }

    .spirit-en {
      font-family: $mono;
      font-size: 11px;
      color: $dim;
    }
  }
}

.spirit-intensity-col {
  display: flex;
  align-items: center;
  gap: 10px;

  .intensity-label {
    font-family: $mono;
    font-size: 9.5px;
    letter-spacing: 0.12em;
    color: $dim;
  }

  .abv-meter {
    flex: 1;
    height: 5px;
    border-radius: 999px;
    background: $elevated;
    overflow: hidden;

    .abv-bar {
      height: 100%;
      border-radius: 999px;
      background: $gold;
    }
  }

  .abv-val {
    font-family: $mono;
    font-size: 11.5px;
    font-weight: 600;
    color: $gold;
    min-width: 34px;
    text-align: right;
  }
}

.spirit-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: $muted;
}

.spirit-link {
  font-family: $mono;
  font-size: 11.5px;
  color: $gold;
  white-space: nowrap;
}

@media (max-width: 1080px) {
  .spirit-ledger-row {
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
}

@media (max-width: 768px) {
  .spirit-ledger-row {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}
</style>
