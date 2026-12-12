<template>
  <div class="analytics-grid">
    <div class="analytics-card">
      <div class="analytics-head">
        <div>
          <div class="title-with-pill">
            <h3>近 7 天工坊活跃趋势</h3>
            <span class="pulse-tag">PULSE</span>
          </div>
          <span class="head-sub">每日新增情书、特调与后台操作审计 · 实时聚合</span>
        </div>
        <div class="chart-legend">
          <span><i class="swatch gold"></i>信笺</span>
          <span><i class="swatch amber"></i>特调</span>
          <span><i class="swatch slate"></i>操作</span>
        </div>
      </div>
      <svg viewBox="0 0 420 156" class="trend-svg" role="img" aria-label="近7天活跃趋势图">
        <line x1="20" y1="28" x2="404" y2="28" stroke="rgba(216,178,124,0.12)" stroke-dasharray="3 3" />
        <line x1="20" y1="72" x2="404" y2="72" stroke="rgba(216,178,124,0.12)" stroke-dasharray="3 3" />
        <line x1="20" y1="118" x2="404" y2="118" stroke="#27231e" />
        <g v-for="pt in trendBars" :key="pt.date">
          <g v-if="pt.isPeak && pt.total > 0">
            <rect :x="pt.x + 1" y="4" width="32" height="15" rx="3" fill="#1c1916" stroke="rgba(216,178,124,0.4)" />
            <text :x="pt.x + 17" y="14.5" text-anchor="middle" fill="#d8b27c" font-size="8.5" font-family="monospace">
              峰值
            </text>
          </g>
          <rect :x="pt.x" :y="118 - pt.cardH" width="10" :height="pt.cardH" rx="2" fill="#d8b27c">
            <title>{{ pt.date }} 信笺: {{ pt.loveCards }}</title>
          </rect>
          <rect :x="pt.x + 12" :y="118 - pt.cocktailH" width="10" :height="pt.cocktailH" rx="2" fill="#e88a58">
            <title>{{ pt.date }} 特调: {{ pt.cocktails }}</title>
          </rect>
          <rect :x="pt.x + 24" :y="118 - pt.opH" width="10" :height="pt.opH" rx="2" fill="#6aa6c8" opacity="0.88">
            <title>{{ pt.date }} 操作: {{ pt.operations }}</title>
          </rect>
          <text
            :x="pt.x + 17"
            y="140"
            text-anchor="middle"
            :fill="pt.isPeak ? '#d8b27c' : '#7a7066'"
            font-size="10"
            font-family="monospace"
          >
            {{ pt.shortDate }}
          </text>
        </g>
      </svg>
      <div class="analytics-foot">
        <span class="foot-left"><i class="gold-dot"></i>近 7 日总活跃事件: <strong>{{ weeklyTotalEvents }}</strong></span>
        <span class="foot-right">北京时间 (UTC+8) 按日滚动统计</span>
      </div>
    </div>

    <div class="analytics-card">
      <div class="analytics-head">
        <div>
          <h3>馆藏基酒特调分布</h3>
          <span class="head-sub">{{ overview.baseDistribution?.length || 0 }} 大经典品类 · 现存酒款库存配比</span>
        </div>
        <button type="button" class="link-mono" @click="emit('navigate', '/cocktail')">基酒库 →</button>
      </div>
      <div class="base-dist-list">
        <div v-for="item in overview.baseDistribution" :key="item.id" class="dist-row">
          <div class="dist-meta">
            <span class="dist-name">
              <i class="dist-dot" :style="{ background: item.color === '#FFFFFF' ? '#D8B27C' : item.color }"></i>
              {{ item.name }}
            </span>
            <span class="dist-count">{{ item.count }} 款特调</span>
          </div>
          <div class="dist-track">
            <div
              class="dist-fill"
              :style="{
                width: `${Math.max(item.count > 0 ? 12 : 0, (item.count / maxBaseCount) * 100)}%`,
                background: item.color === '#FFFFFF' ? '#D8B27C' : item.color
              }"
            ></div>
          </div>
        </div>
      </div>
      <div class="analytics-foot">
        <span>馆藏基酒与酒单实时联动</span>
        <span class="ready-flag">全部就绪</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AdminDashboardOverview } from '@/types'

const props = defineProps<{
  overview: AdminDashboardOverview
}>()

const emit = defineEmits<{
  (e: 'navigate', path: string): void
}>()

const trendBars = computed(() => {
  const list = props.overview.trend || []
  const maxVal = Math.max(
    1,
    ...list.flatMap((d) => [d.loveCards, d.cocktails, d.operations])
  )
  const totals = list.map((d) => d.loveCards + d.cocktails + d.operations)
  const maxTotal = Math.max(0, ...totals)
  const peakIdx = maxTotal > 0 ? totals.lastIndexOf(maxTotal) : -1
  return list.map((d, idx) => ({
    ...d,
    total: totals[idx],
    isPeak: idx === peakIdx,
    shortDate: d.date.slice(5),
    x: 28 + idx * 54,
    cardH: d.loveCards > 0 ? Math.max(6, Math.round((d.loveCards / maxVal) * 84)) : 2,
    cocktailH: d.cocktails > 0 ? Math.max(6, Math.round((d.cocktails / maxVal) * 84)) : 2,
    opH: d.operations > 0 ? Math.max(6, Math.round((d.operations / maxVal) * 84)) : 2
  }))
})

const weeklyTotalEvents = computed(() =>
  (props.overview.trend || []).reduce((sum, d) => sum + d.loveCards + d.cocktails + d.operations, 0)
)

const maxBaseCount = computed(() =>
  Math.max(1, ...(props.overview.baseDistribution || []).map((b) => b.count))
)
</script>

<style lang="scss" scoped>
.analytics-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 18px;
}

.analytics-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 22px 24px;
  border-radius: 10px;
  background: $bg-dark-2;
  border: 1px solid $border-color;

  .analytics-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 16px;
    margin-bottom: 16px;
    border-bottom: 1px solid rgba(39, 35, 30, 0.78);

    .title-with-pill {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 3px;
    }

    h3 {
      margin: 0;
      font-family: $font-serif;
      font-size: 17px;
      font-weight: 600;
      color: $text-primary;
    }

    .pulse-tag {
      font-family: $font-mono;
      font-size: 9.5px;
      padding: 2px 7px;
      border-radius: 4px;
      background: $bg-dark-3;
      color: $primary-color;
      letter-spacing: 0.08em;
    }

    .head-sub {
      font-size: 12px;
      color: $text-muted;
    }
  }
}

.link-mono {
  border: none;
  background: transparent;
  padding: 0;
  font-family: $font-mono;
  font-size: 11.5px;
  color: $primary-color;
  cursor: pointer;

  &:hover {
    color: $text-primary;
  }
}

.chart-legend {
  display: flex;
  gap: 12px;
  font-family: $font-mono;
  font-size: 11px;
  color: $text-secondary;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .swatch {
    width: 9px;
    height: 9px;
    border-radius: 2px;

    &.gold {
      background: #d8b27c;
    }
    &.amber {
      background: #e88a58;
    }
    &.slate {
      background: #6aa6c8;
    }
  }
}

.trend-svg {
  width: 100%;
  height: auto;
  display: block;
}

.base-dist-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.dist-row {
  .dist-meta {
    display: flex;
    justify-content: space-between;
    font-size: 12.5px;
    margin-bottom: 5px;
  }

  .dist-name {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: $text-primary;
    font-weight: 500;
  }

  .dist-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .dist-count {
    font-family: $font-mono;
    font-size: 11.5px;
    color: $primary-color;
    font-variant-numeric: tabular-nums;
  }

  .dist-track {
    height: 6px;
    border-radius: 999px;
    background: $bg-dark-3;
    overflow: hidden;
  }

  .dist-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.35s ease;
  }
}

.analytics-foot {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid rgba(39, 35, 30, 0.78);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: $font-mono;
  font-size: 11px;
  color: $text-muted;

  .foot-left {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: $text-secondary;

    strong {
      color: $text-primary;
    }
  }

  .gold-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: $primary-color;
  }

  .ready-flag {
    color: $primary-color;
  }
}

@media (max-width: 1120px) {
  .analytics-grid {
    grid-template-columns: 1fr;
  }
}
</style>
