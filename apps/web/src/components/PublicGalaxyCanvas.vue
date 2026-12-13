<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type {
  CelestialCoords,
  GalaxyEdgeType,
  GalaxyLayoutMode,
  GalaxyNodeInput,
  ProjectedLabelBox,
  PublicCocktailCreation,
  PublicLoveCard
} from '@lovelounge/shared'
import {
  GalaxySceneController
} from '@lovelounge/ui/galaxyScene'
import { resolveAssetUrl } from '@/api/portal'

const props = withDefaults(
  defineProps<{
    loveCards: PublicLoveCard[]
    cocktails: PublicCocktailCreation[]
    loading?: boolean
  }>(),
  {
    loading: false
  }
)

const emit = defineEmits<{
  (e: 'select-card', card: PublicLoveCard): void
  (e: 'select-cocktail', cocktail: PublicCocktailCreation): void
}>()

const LAYOUT_MODES: Array<{ key: GalaxyLayoutMode; label: string; badge: string }> = [
  { key: 'spiral', label: '旋臂星系', badge: 'LOG SPIRAL' },
  { key: 'constellation', label: '语义星座', badge: '3D GRAPH' },
  { key: 'orbital', label: '烈酒行星仪', badge: 'ORRERY' },
  { key: 'helix', label: '时光双螺旋', badge: 'DNA HELIX' }
]

const EDGE_FILTERS: Array<{ key: GalaxyEdgeType; label: string }> = [
  { key: 'pairing', label: '心动配对' },
  { key: 'spirit', label: '同源基酒' },
  { key: 'style', label: '意境风格' }
]

const containerRef = ref<HTMLElement | null>(null)
const activeMode = ref<GalaxyLayoutMode>('spiral')
const searchQuery = ref('')
const enabledEdges = ref<Set<GalaxyEdgeType>>(new Set(['pairing', 'spirit', 'style']))
const autoRotate = ref(true)
const autoTour = ref(false)
const hoveredNode = ref<GalaxyNodeInput | null>(null)
const selectedNode = ref<GalaxyNodeInput | null>(null)
const coords = ref<CelestialCoords>({ ra: '18h 36m', dec: '+38°47′' })
const projectedLabels = ref<ProjectedLabelBox[]>([])
const sceneFailed = ref(false)

let controller: GalaxySceneController | null = null
let tourTimer: number | null = null
let tourIndex = 0

const cardMap = computed(() => new Map(props.loveCards.map((c) => [`card-${c.id}`, c])))
const cocktailMap = computed(() => new Map(props.cocktails.map((c) => [`cocktail-${c.id}`, c])))

const galaxyNodes = computed<GalaxyNodeInput[]>(() => {
  const nodes: GalaxyNodeInput[] = []

  for (const card of props.loveCards) {
    nodes.push({
      key: `card-${card.id}`,
      kind: 'card',
      id: card.id,
      title: card.recipientName ? `致 ${card.recipientName}` : '致远方的你',
      subtitle: card.content || '',
      likes: card.likeCount || 0,
      views: card.viewCount || 0,
      createTime: card.createTime,
      pairedKey: card.pairedCocktail ? `cocktail-${card.pairedCocktail.id}` : undefined,
      styleTag: card.cardStyle || 'romantic',
      colorHex: card.backgroundColor
    })
  }

  for (const drink of props.cocktails) {
    const pairedCardId = drink.loveCardId ?? drink.pairedCard?.id
    nodes.push({
      key: `cocktail-${drink.id}`,
      kind: 'cocktail',
      id: drink.id,
      title: drink.name,
      subtitle: drink.description || '',
      likes: drink.likeCount || 0,
      views: drink.viewCount || 0,
      createTime: drink.createTime,
      pairedKey: pairedCardId ? `card-${pairedCardId}` : undefined,
      groupKey: drink.baseNameEn || drink.baseName || 'signature',
      colorHex: drink.baseColor,
      alcoholContent: drink.alcoholContent
    })
  }

  return nodes
})

const currentModeBadge = computed(
  () => LAYOUT_MODES.find((m) => m.key === activeMode.value)?.badge ?? 'OBSERVATORY'
)

const selectedCard = computed<PublicLoveCard | null>(() => {
  if (!selectedNode.value || selectedNode.value.kind !== 'card') return null
  return cardMap.value.get(selectedNode.value.key) ?? null
})

const selectedCocktail = computed<PublicCocktailCreation | null>(() => {
  if (!selectedNode.value || selectedNode.value.kind !== 'cocktail') return null
  return cocktailMap.value.get(selectedNode.value.key) ?? null
})

const pairedTarget = computed<{ key: string; label: string; name: string } | null>(() => {
  if (!selectedNode.value?.pairedKey) return null
  const pKey = selectedNode.value.pairedKey
  if (pKey.startsWith('cocktail-')) {
    const d = cocktailMap.value.get(pKey)
    return d ? { key: pKey, label: '跃迁至同频特调', name: d.name } : null
  }
  const c = cardMap.value.get(pKey)
  return c
    ? {
        key: pKey,
        label: '跃迁至关联爱情卡',
        name: c.recipientName ? `致 ${c.recipientName}` : '致远方的你'
      }
    : null
})

function switchMode(mode: GalaxyLayoutMode) {
  activeMode.value = mode
  controller?.setMode(mode)
}

function toggleEdgeType(type: GalaxyEdgeType) {
  const next = new Set(enabledEdges.value)
  if (next.has(type)) {
    next.delete(type)
  } else {
    next.add(type)
  }
  enabledEdges.value = next
  controller?.setFilter({
    query: searchQuery.value,
    visibleEdgeTypes: next
  })
}

function toggleAutoRotate() {
  autoRotate.value = !autoRotate.value
  controller?.setAutoRotate(autoRotate.value)
}

function stopTour() {
  if (tourTimer !== null) {
    window.clearInterval(tourTimer)
    tourTimer = null
  }
  autoTour.value = false
}

function stepTour() {
  const list = galaxyNodes.value
  if (list.length === 0) return
  const target = list[tourIndex % list.length]
  tourIndex = (tourIndex + 1) % list.length
  controller?.focusNode(target.key)
}

function toggleAutoTour() {
  if (autoTour.value) {
    stopTour()
    return
  }
  if (galaxyNodes.value.length === 0) return
  autoTour.value = true
  stepTour()
  tourTimer = window.setInterval(stepTour, 5200)
}

function warpSerendipity() {
  stopTour()
  const list = galaxyNodes.value
  if (list.length === 0) return
  const candidates = list.filter((n) => n.key !== selectedNode.value?.key)
  const pool = candidates.length > 0 ? candidates : list
  const pick = pool[Math.floor(Math.random() * pool.length)]
  controller?.focusNode(pick.key)
}

function focusStar(key: string) {
  stopTour()
  controller?.focusNode(key)
}

function clearSelection() {
  stopTour()
  controller?.focusNode(null)
}

function resetView() {
  stopTour()
  searchQuery.value = ''
  controller?.setFilter({
    query: '',
    visibleEdgeTypes: enabledEdges.value
  })
  controller?.resetCamera()
}

function openSelectedModal() {
  if (selectedCard.value) {
    emit('select-card', selectedCard.value)
  } else if (selectedCocktail.value) {
    emit('select-cocktail', selectedCocktail.value)
  }
}

watch(searchQuery, (q) => {
  controller?.setFilter({
    query: q,
    visibleEdgeTypes: enabledEdges.value
  })
})

watch(
  galaxyNodes,
  (nodes) => {
    controller?.setData(nodes)
  },
  { flush: 'post' }
)

onMounted(() => {
  if (!containerRef.value) return
  try {
    controller = new GalaxySceneController(containerRef.value, {
      enableZoom: false,
      initialMode: activeMode.value,
      onHoverChange: (node) => {
        hoveredNode.value = node
      },
      onSelectChange: (node) => {
        selectedNode.value = node
      },
      onCoordsChange: (nextCoords) => {
        coords.value = nextCoords
      },
      onLabelsUpdate: (labels) => {
        projectedLabels.value = labels
      },
      onManualInteract: () => {
        if (autoTour.value) {
          stopTour()
        }
      }
    })
    controller.setData(galaxyNodes.value)
  } catch {
    sceneFailed.value = true
  }
})

onUnmounted(() => {
  stopTour()
  controller?.dispose()
  controller = null
})
</script>

<template>
  <div class="galaxy-observatory">
    <!-- Top Multi-Topology Control Deck -->
    <div class="observatory-toolbar">
      <div class="mode-pills" role="tablist" aria-label="星河拓扑算法">
        <button
          v-for="mode in LAYOUT_MODES"
          :key="mode.key"
          type="button"
          role="tab"
          :aria-selected="activeMode === mode.key"
          class="mode-btn"
          :class="{ active: activeMode === mode.key }"
          @click="switchMode(mode.key)"
        >
          {{ mode.label }}
        </button>
      </div>

      <div class="toolbar-actions">
        <label class="search-box">
          <svg class="search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="搜星名、基酒、浪漫词…"
            aria-label="搜索星辰节点"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="clear-search"
            aria-label="清空搜索"
            @click="searchQuery = ''"
          >
            <svg class="clear-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </label>

        <div class="bond-filters">
          <button
            v-for="edge in EDGE_FILTERS"
            :key="edge.key"
            type="button"
            class="bond-btn"
            :class="[`bond-${edge.key}`, { active: enabledEdges.has(edge.key) }]"
            @click="toggleEdgeType(edge.key)"
          >
            <span class="bond-dot" />
            {{ edge.label }}
          </button>
        </div>

        <div class="action-cluster">
          <button
            type="button"
            class="warp-btn"
            :disabled="galaxyNodes.length === 0"
            title="随机跃迁到一颗共鸣星辰"
            @click="warpSerendipity"
          >
            ✦ 随机漫游
          </button>
          <button
            type="button"
            class="tour-btn"
            :class="{ active: autoTour }"
            :disabled="galaxyNodes.length === 0"
            @click="toggleAutoTour"
          >
            {{ autoTour ? '❚❚ 暂停巡礼' : '▶ 星河巡礼' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 3D Observatory Stage -->
    <div class="galaxy-stage">
      <div ref="containerRef" class="galaxy-canvas-host" />

      <!-- Live Astronomical Telemetry HUD -->
      <div class="live-telemetry-pill">
        <span class="telemetry-dot" />
        OBSERVATORY · {{ currentModeBadge }} · RA {{ coords.ra }} / DEC {{ coords.dec }}
      </div>

      <!-- Screen-Space Projected Star Labels (Collision-Culled) -->
      <div class="projected-labels-layer" aria-hidden="false">
        <button
          v-for="lbl in projectedLabels"
          :key="lbl.key"
          type="button"
          class="projected-star-label"
          :class="[`kind-${lbl.kind}`, { selected: selectedNode?.key === lbl.key }]"
          :style="{ transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -140%)` }"
          @click.stop="focusStar(lbl.key)"
        >
          <span class="label-dot" />
          <span class="label-text">{{ lbl.title }}</span>
        </button>
      </div>

      <!-- Loading or Fallback Overlay -->
      <div v-if="loading || sceneFailed" class="stage-overlay">
        <span class="overlay-compass" :class="{ spinning: loading && !sceneFailed }">✦</span>
        <p v-if="sceneFailed" class="overlay-title">星河光学镜片待机中</p>
        <p v-else class="overlay-title">正在校准时空星图与共鸣弧光…</p>
      </div>

      <!-- Lightweight Hover Badge (non-intrusive) -->
      <transition name="fade">
        <div v-if="hoveredNode && hoveredNode.key !== selectedNode?.key" class="hover-chip">
          <span class="chip-dot" :class="`dot-${hoveredNode.kind}`" />
          <span class="chip-kind">{{ hoveredNode.kind === 'card' ? '爱情卡' : '特调酒' }}</span>
          <span class="chip-title">{{ hoveredNode.title }}</span>
        </div>
      </transition>

      <!-- Docked Celestial Inspector Panel -->
      <transition name="dock">
        <aside v-if="selectedNode" class="inspector-dock" aria-label="星辰详情观察舱">
          <button
            type="button"
            class="dock-close"
            aria-label="收起详情"
            @click="clearSelection"
          >
            ×
          </button>

          <div v-if="selectedCocktail?.imageUrl" class="dock-poster-wrap">
            <img
              :src="resolveAssetUrl(selectedCocktail.imageUrl)"
              :alt="selectedCocktail.name"
              class="dock-poster"
            />
          </div>

          <div class="dock-body">
            <div class="dock-kicker-row">
              <span class="dock-tag" :class="`tag-${selectedNode.kind}`">
                {{ selectedNode.kind === 'card' ? '爱情卡片' : '签名特调' }}
              </span>
              <span v-if="selectedCocktail?.baseName" class="dock-spirit">
                {{ selectedCocktail.baseName }}
              </span>
              <span v-else-if="selectedCard?.cardStyle" class="dock-spirit">
                {{ selectedCard.cardStyle }}
              </span>
            </div>

            <h3 class="dock-title">{{ selectedNode.title }}</h3>

            <p v-if="selectedCard" class="dock-route">
              {{ selectedCard.senderName || '匿名旅人' }} → {{ selectedCard.recipientName || '远方的你' }}
            </p>
            <p v-else-if="selectedCocktail" class="dock-route">
              {{ selectedCocktail.creatorName || '夜色旅人' }}
              <template v-if="selectedCocktail.alcoholContent">
                · {{ selectedCocktail.alcoholContent }}% vol
              </template>
            </p>

            <p class="dock-excerpt">
              {{ selectedNode.subtitle || '静默微光在深夜星海中低语。' }}
            </p>

            <div class="dock-metrics">
              <span>
                <svg class="ico" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                {{ selectedNode.likes }}
              </span>
              <span>
                <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                {{ selectedNode.views }}
              </span>
            </div>

            <div class="dock-actions">
              <button
                v-if="pairedTarget"
                type="button"
                class="paired-warp-btn"
                @click="focusStar(pairedTarget.key)"
              >
                ⇄ {{ pairedTarget.label }}
              </button>
              <button type="button" class="open-detail-btn" @click="openSelectedModal">
                {{ selectedNode.kind === 'card' ? '品读爱情卡全文' : '查看特调配方与海报' }}
              </button>
            </div>
          </div>
        </aside>
      </transition>

      <!-- Bottom Legend -->
      <div class="stage-legend">
        <span class="legend-item">
          <i class="dot dot-card" /> 爱情卡 ({{ loveCards.length }})
        </span>
        <span class="legend-sep" />
        <span class="legend-item">
          <i class="dot dot-cocktail" /> 特调酒 ({{ cocktails.length }})
        </span>
        <span class="legend-sep" />
        <span class="legend-hint">拖拽旋转 · 点击星辰锁定配对脉络</span>
      </div>

      <!-- Bottom Right Quick Camera Controls -->
      <div class="stage-controls">
        <button
          type="button"
          class="ctrl-btn"
          :class="{ active: autoRotate }"
          title="切换星河自转"
          @click="toggleAutoRotate"
        >
          ⟳
        </button>
        <button type="button" class="ctrl-btn" title="重置星图视角" @click="resetView">
          ◎
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
$obsidian: #0c0b0a;
$charcoal: #141210;
$velvet: #1c1916;
$border: #27231e;
$ivory: #f4ede3;
$muted: #b3a89a;
$dim: #7a7066;
$gold: #d8b27c;
$rose: #c95d74;
$sapphire: #6aa6c8;
$serif: 'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
$mono: 'SF Mono', 'Menlo', 'Monaco', 'Consolas', ui-monospace, monospace;

.galaxy-observatory {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.observatory-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 14px;
  background: rgba(20, 18, 16, 0.9);
  border: 1px solid $border;
}

.mode-pills {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: $obsidian;
  border: 1px solid $border;

  .mode-btn {
    padding: 6px 13px;
    border-radius: 7px;
    border: none;
    background: transparent;
    color: $muted;
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      color: $ivory;
    }

    &.active {
      background: linear-gradient(135deg, rgba($gold, 0.2), rgba($rose, 0.16));
      color: $gold;
      box-shadow: inset 0 0 0 1px rgba($gold, 0.42);
    }
  }
}

.toolbar-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.search-box {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: $obsidian;
  border: 1px solid $border;
  border-radius: 8px;
  padding: 0 10px;
  height: 32px;

  .search-ico {
    width: 13px;
    height: 13px;
    color: $dim;
    margin-right: 6px;
    flex-shrink: 0;
  }

  input {
    width: 150px;
    background: transparent;
    border: none;
    outline: none;
    color: $ivory;
    font-size: 12px;

    &::placeholder {
      color: $dim;
    }
  }

  .clear-search {
    background: none;
    border: none;
    color: $muted;
    cursor: pointer;
    padding: 0;
    display: inline-flex;
    align-items: center;

    .clear-ico {
      width: 12px;
      height: 12px;
    }
  }
}

.bond-filters {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.bond-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid $border;
  background: rgba(12, 11, 10, 0.72);
  color: $dim;
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.2s ease;

  .bond-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  &.bond-pairing.active {
    color: $gold;
    border-color: rgba($gold, 0.45);
    background: rgba($gold, 0.12);
  }

  &.bond-spirit.active {
    color: $sapphire;
    border-color: rgba($sapphire, 0.45);
    background: rgba($sapphire, 0.12);
  }

  &.bond-style.active {
    color: $rose;
    border-color: rgba($rose, 0.45);
    background: rgba($rose, 0.12);
  }
}

.action-cluster {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.warp-btn,
.tour-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid rgba($gold, 0.36);
  background: rgba($gold, 0.1);
  color: $gold;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    background: rgba($gold, 0.2);
    border-color: $gold;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &.active {
    background: rgba($rose, 0.18);
    border-color: rgba($rose, 0.55);
    color: $ivory;
  }

  .btn-ico {
    width: 13px;
    height: 13px;
  }
}

.galaxy-stage {
  position: relative;
  height: 540px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid $border;
  background: radial-gradient(circle at 50% 45%, #191512 0%, #0c0b0a 100%);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.galaxy-canvas-host {
  width: 100%;
  height: 100%;
}

.live-telemetry-pill {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 12;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(12, 11, 10, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid $border;
  font-family: $mono;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: $muted;
  pointer-events: none;

  .telemetry-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $gold;
    box-shadow: 0 0 8px rgba($gold, 0.8);
  }
}

.projected-labels-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 8;
  overflow: hidden;
}

.projected-star-label {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 152px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid rgba($border, 0.95);
  background: rgba(12, 11, 10, 0.72);
  backdrop-filter: blur(8px);
  color: $ivory;
  font-size: 11px;
  line-height: 1.3;
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;

  .label-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  &.kind-card .label-dot {
    background: $rose;
  }

  &.kind-cocktail .label-dot {
    background: $gold;
  }

  .label-text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &:hover,
  &.selected {
    border-color: $gold;
    background: rgba(28, 25, 22, 0.94);
    z-index: 15;
  }
}

.stage-overlay {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(12, 11, 10, 0.86);

  .overlay-compass {
    font-size: 30px;
    line-height: 1;
    color: $gold;

    &.spinning {
      animation: spinSlow 6s linear infinite;
    }
  }

  .overlay-title {
    margin: 0;
    font-size: 13.5px;
    color: $muted;
  }
}

@keyframes spinSlow {
  to {
    transform: rotate(360deg);
  }
}

.hover-chip {
  position: absolute;
  top: 54px;
  left: 16px;
  z-index: 14;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 8px;
  background: rgba(20, 18, 16, 0.92);
  border: 1px solid rgba($gold, 0.35);
  font-size: 12px;
  color: $ivory;

  .chip-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;

    &.dot-card {
      background: $rose;
    }

    &.dot-cocktail {
      background: $gold;
    }
  }

  .chip-kind {
    color: $dim;
    font-size: 11px;
  }
}

.inspector-dock {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 24;
  width: 288px;
  max-height: calc(100% - 76px);
  overflow-y: auto;
  border-radius: 14px;
  background: rgba(20, 18, 16, 0.94);
  backdrop-filter: blur(16px);
  border: 1px solid rgba($gold, 0.34);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.65);
  padding: 16px;

  .dock-close {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 1px solid $border;
    background: rgba(12, 11, 10, 0.8);
    color: $muted;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;

    &:hover {
      color: $ivory;
      border-color: $gold;
    }

    .close-ico {
      width: 13px;
      height: 13px;
    }
  }

  .dock-poster-wrap {
    width: 112px;
    aspect-ratio: 3 / 4;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid rgba($gold, 0.28);
    margin-bottom: 12px;
    background: $obsidian;

    .dock-poster {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  .dock-kicker-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
    padding-right: 26px;
  }

  .dock-tag {
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;

    &.tag-card {
      background: rgba($rose, 0.16);
      color: $rose;
    }

    &.tag-cocktail {
      background: rgba($gold, 0.16);
      color: $gold;
    }
  }

  .dock-spirit {
    font-family: $mono;
    font-size: 10.5px;
    color: $dim;
  }

  .dock-title {
    margin: 0 0 4px;
    font-family: $serif;
    font-size: 19px;
    font-weight: 600;
    color: $ivory;
    line-height: 1.25;
  }

  .dock-route {
    margin: 0 0 10px;
    font-size: 12px;
    color: $gold;
  }

  .dock-excerpt {
    margin: 0 0 12px;
    font-size: 12.5px;
    line-height: 1.65;
    color: $muted;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .dock-metrics {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 12px;
    margin-bottom: 12px;
    border-bottom: 1px solid $border;
    font-family: $mono;
    font-size: 11.5px;
    color: $dim;

    span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .ico {
      width: 13px;
      height: 13px;
    }
  }

  .dock-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .paired-warp-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 12px;
    border-radius: 8px;
    border: 1px solid rgba($gold, 0.35);
    background: rgba($gold, 0.08);
    color: $gold;
    font-size: 12px;
    cursor: pointer;

    &:hover {
      background: rgba($gold, 0.18);
    }

    .btn-ico {
      width: 13px;
      height: 13px;
    }
  }

  .open-detail-btn {
    padding: 8px 14px;
    border-radius: 8px;
    border: none;
    background: linear-gradient(135deg, $gold, #b88c52);
    color: $obsidian;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
      filter: brightness(1.06);
    }
  }
}

.stage-controls {
  position: absolute;
  bottom: 16px;
  right: 16px;
  display: flex;
  gap: 6px;
  z-index: 16;
}

.ctrl-btn {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid $border;
  background: rgba(12, 11, 10, 0.85);
  backdrop-filter: blur(10px);
  color: $muted;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;

  .ctrl-ico {
    width: 14px;
    height: 14px;
  }

  &:hover {
    color: $gold;
    border-color: rgba($gold, 0.5);
  }

  &.active {
    background: rgba($gold, 0.16);
    border-color: rgba($gold, 0.58);
    color: $gold;
  }
}

.stage-legend {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 6px 14px;
  border-radius: 8px;
  background: rgba(12, 11, 10, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid $border;
  z-index: 16;

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    color: $ivory;
  }

  .legend-hint {
    font-size: 11px;
    color: $dim;
  }

  .legend-sep {
    width: 1px;
    height: 12px;
    background: $border;
  }

  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: inline-block;

    &.dot-card {
      background: $rose;
    }

    &.dot-cocktail {
      background: $gold;
    }
  }
}

.fade-enter-active,
.fade-leave-active,
.dock-enter-active,
.dock-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dock-enter-from,
.dock-leave-to {
  opacity: 0;
  transform: translateX(12px);
}

@media (max-width: 768px) {
  .observatory-toolbar {
    padding: 10px 12px;
  }

  .search-box input {
    width: 120px;
  }

  .bond-filters {
    flex-wrap: wrap;
    width: 100%;
  }

  .galaxy-stage {
    height: 440px;
  }

  .inspector-dock {
    top: auto;
    left: 12px;
    right: 12px;
    bottom: 58px;
    width: auto;
    max-height: 220px;
    display: flex;
    gap: 12px;
    align-items: flex-start;

    .dock-poster-wrap {
      width: 76px;
      flex-shrink: 0;
      margin-bottom: 0;
    }
  }

  .stage-legend .legend-hint,
  .stage-legend .legend-sep:last-of-type {
    display: none;
  }
}
</style>
