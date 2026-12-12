<template>
  <div class="kpi-strip">
    <div
      class="kpi-card accent-gold"
      role="button"
      tabindex="0"
      @click="emit('navigate', '/love-card')"
      @keydown.enter.prevent="emit('navigate', '/love-card')"
      @keydown.space.prevent="emit('navigate', '/love-card')"
    >
      <div class="kpi-body">
        <div class="kpi-top">
          <span class="kpi-label">公开信笺</span>
          <span v-if="overview.loveCards.pending > 0" class="kpi-badge rose">
            <i class="badge-dot"></i>{{ overview.loveCards.pending }} 篇待审核
          </span>
          <span v-else class="kpi-badge emerald">
            <i class="badge-dot"></i>实时同步
          </span>
        </div>
        <div class="kpi-value-row">
          <span class="kpi-value">{{ overview.loveCards.published }}</span>
          <span class="kpi-unit">/ {{ overview.loveCards.total }} 总馆藏</span>
        </div>
        <div class="kpi-sub">
          游客免登录投递 <strong>{{ overview.loveCards.publicSubmitted }}</strong> 封信笺
        </div>
      </div>
      <div class="kpi-foot">
        <span class="kpi-code">STATUS: MODERATION</span>
        <span class="kpi-link">审核队列 →</span>
      </div>
    </div>

    <div
      class="kpi-card accent-amber"
      role="button"
      tabindex="0"
      @click="emit('navigate', '/cocktail')"
      @keydown.enter.prevent="emit('navigate', '/cocktail')"
      @keydown.space.prevent="emit('navigate', '/cocktail')"
    >
      <div class="kpi-body">
        <div class="kpi-top">
          <span class="kpi-label">上架特调</span>
          <span class="kpi-badge emerald">
            <i class="badge-dot"></i>在售中
          </span>
        </div>
        <div class="kpi-value-row">
          <span class="kpi-value">{{ overview.cocktails.published }}</span>
          <span class="kpi-unit">款精选酒单</span>
        </div>
        <div class="kpi-sub">
          共 {{ overview.cocktails.total }} 款配方 · 已下架 {{ overview.cocktails.hidden }} 款
        </div>
      </div>
      <div class="kpi-foot">
        <span class="kpi-code">MENU: ATELIER V2</span>
        <span class="kpi-link">酒单编排 →</span>
      </div>
    </div>

    <div class="kpi-card accent-gold non-interactive">
      <div class="kpi-body">
        <div class="kpi-top">
          <span class="kpi-label">星河总互动</span>
          <span class="kpi-badge gold">{{ totalItems }} 运行星宿</span>
        </div>
        <div class="kpi-value-row">
          <span class="kpi-value">{{ overview.engagement.totalLikes.toLocaleString() }}</span>
          <span class="kpi-unit">{{ overview.engagement.totalViews.toLocaleString() }} 浏览</span>
        </div>
        <div class="kpi-sub">
          累计展信与酒单品鉴共鸣实时汇聚
        </div>
      </div>
      <div class="kpi-foot">
        <span class="kpi-code">ORBIT RES-PULSE</span>
        <span class="kpi-link muted">全站实时</span>
      </div>
    </div>

    <div
      class="kpi-card accent-bronze"
      role="button"
      tabindex="0"
      @click="emit('navigate', '/system/file')"
      @keydown.enter.prevent="emit('navigate', '/system/file')"
      @keydown.space.prevent="emit('navigate', '/system/file')"
    >
      <div class="kpi-body">
        <div class="kpi-top">
          <span class="kpi-label">Cloudflare R2 素材</span>
          <span class="kpi-badge neutral">对象存储</span>
        </div>
        <div class="kpi-value-row">
          <span class="kpi-value">{{ overview.storage.totalFiles }}</span>
          <span class="kpi-unit">{{ overview.storage.totalSizeFormatted }}</span>
        </div>
        <div class="kpi-sub">
          AI 累计创作与配图 <strong>{{ overview.ai.totalGenerations }}</strong> 次
        </div>
      </div>
      <div class="kpi-foot">
        <span class="kpi-code">R2 BUCKET: ACTIVE</span>
        <span class="kpi-link">素材存储桶 →</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminDashboardOverview } from '@/types'

defineProps<{
  overview: AdminDashboardOverview
  totalItems: number
}>()

const emit = defineEmits<{
  (e: 'navigate', path: string): void
}>()
</script>

<style lang="scss" scoped>
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.kpi-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px;
  border-radius: 10px;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s ease;

  &.non-interactive {
    cursor: default;
  }

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, rgba($primary-color, 0.72), rgba($primary-color, 0.22), transparent);
  }

  &.accent-amber::before {
    background: linear-gradient(90deg, rgba(#e88a58, 0.75), rgba($primary-color, 0.25), transparent);
  }

  &.accent-bronze::before {
    background: linear-gradient(90deg, rgba($bronze-color, 0.85), rgba($primary-color, 0.22), transparent);
  }

  &:not(.non-interactive):hover {
    border-color: rgba($primary-color, 0.44);
    transform: translateY(-2px);

    .kpi-link {
      color: $text-primary;
    }
  }

  .kpi-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
  }

  .kpi-label {
    font-size: 12.5px;
    font-weight: 500;
    color: $text-secondary;
  }

  .kpi-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 999px;
    font-family: $font-mono;
    font-size: 10px;
    white-space: nowrap;

    .badge-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: currentColor;
    }

    &.rose {
      background: rgba($secondary-color, 0.14);
      border: 1px solid rgba($secondary-color, 0.36);
      color: $secondary-color;
    }

    &.emerald {
      background: rgba($success-color, 0.12);
      border: 1px solid rgba($success-color, 0.3);
      color: $success-color;
    }

    &.gold {
      background: $bg-dark-3;
      border: 1px solid $border-color;
      color: $primary-color;
    }

    &.neutral {
      background: $bg-dark-3;
      border: 1px solid $border-color;
      color: $text-secondary;
    }
  }

  .kpi-value-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 8px;
  }

  .kpi-value {
    font-family: $font-mono;
    font-size: 29px;
    font-weight: 600;
    line-height: 1.1;
    color: $text-primary;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }

  .kpi-unit {
    font-family: $font-mono;
    font-size: 11px;
    color: $text-muted;
  }

  .kpi-sub {
    font-size: 12px;
    color: $text-secondary;

    strong {
      font-family: $font-mono;
      color: $primary-color;
      font-weight: 600;
    }
  }

  .kpi-foot {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid rgba(39, 35, 30, 0.78);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: $font-mono;
    font-size: 10.5px;
  }

  .kpi-code {
    color: $text-muted;
  }

  .kpi-link {
    color: $primary-color;
    transition: color 0.18s ease;

    &.muted {
      color: $text-muted;
    }
  }
}

@media (max-width: 1120px) {
  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .kpi-strip {
    grid-template-columns: 1fr;
  }
}
</style>
