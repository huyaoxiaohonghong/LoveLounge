<template>
  <div class="love-galaxy-page">
    <!-- Stitch Operational Editorial Header -->
    <div class="dashboard-masthead">
      <div>
        <div class="masthead-eyebrow">
          <span class="pulse-dot"></span>
          <span>NOCTURNE EDITORIAL DASHBOARD</span>
        </div>
        <h1 class="masthead-title">星河总览与策展中枢</h1>
        <p class="masthead-sub">沉浸式文学信笺流转、微醺鸡尾酒调配与实时星河拓扑态势</p>
      </div>

      <div class="masthead-actions">
        <div class="sync-pill">
          <span class="sync-dot"></span>
          <span>边缘拓扑: <strong>Cloudflare D1 + KV</strong></span>
        </div>
        <button type="button" class="masthead-cta" @click="router.push('/love-card')">
          ＋ 新建卡片
        </button>
      </div>
    </div>

    <!-- Stitch Architectural 4-Column KPI Ledger Strip -->
    <div v-if="overview" class="kpi-strip">
      <div class="kpi-card accent-gold" @click="router.push('/love-card')">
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

      <div class="kpi-card accent-amber" @click="router.push('/cocktail')">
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

      <div class="kpi-card accent-gold">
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

      <div class="kpi-card accent-bronze" @click="router.push('/system/file')">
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

    <!-- Stitch Atelier Data Pulse Analytics Row (58% / 42%) -->
    <div v-if="overview && (overview.trend?.length || overview.baseDistribution?.length)" class="analytics-grid">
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
          <span class="foot-right">UTC 按日滚动统计</span>
        </div>
      </div>

      <div class="analytics-card">
        <div class="analytics-head">
          <div>
            <h3>馆藏基酒特调分布</h3>
            <span class="head-sub">{{ overview.baseDistribution?.length || 0 }} 大经典品类 · 现存酒款库存配比</span>
          </div>
          <button type="button" class="link-mono" @click="router.push('/cocktail')">基酒库 →</button>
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

    <!-- Stitch Framed Love Galaxy Observatory Panel -->
    <div class="observatory-shell">
      <div class="galaxy-header">
        <div class="header-left-group">
          <div class="title-section">
            <h2 class="main-title">
              <span class="title-icon">✦</span>
              Love Galaxy · 星河观测台
            </h2>
          </div>
          <span class="header-sep"></span>
          <span class="topo-badge">实时三维拓扑 · {{ totalItems }} 运行节点</span>
        </div>

        <div class="type-switcher">
          <button class="switch-btn" :class="{ active: activeType === 'all' }" @click="activeType = 'all'">
            全部星辰 ({{ loveCards.length + cocktails.length }})
          </button>
          <button class="switch-btn" :class="{ active: activeType === 'card' }" @click="activeType = 'card'">
            恋爱卡片 ({{ loveCards.length }})
          </button>
          <button class="switch-btn" :class="{ active: activeType === 'cocktail' }" @click="activeType = 'cocktail'">
            特调鸡尾酒 ({{ cocktails.length }})
          </button>
        </div>
      </div>

      <!-- 3D Galaxy View -->
      <div ref="containerRef" class="galaxy-container">
        <!-- Stitch Top-Left Coordinates HUD -->
        <div v-if="!webglError && !loading" class="canvas-hud">
          <div>TOPOLOGY: <span>ORBITAL 3D</span></div>
          <div>FOCUS COORD: <em>RA 18h 36m / DEC +38°47′</em></div>
          <div>ENGAGEMENT: <strong class="emerald">{{ totalLikes.toLocaleString() }} RESONANCE</strong></div>
        </div>

        <div v-if="!webglError && !loading" class="canvas-hint-hud">
          <span class="hint-dot"></span>
          <span>拖拽旋转视角 · 滚轮缩放景深 · 点击节点预览</span>
        </div>

        <!-- Loading State -->
        <div v-if="loading" class="loading-overlay">
          <div class="loading-spinner"></div>
          <p>正在点亮星河观测台...</p>
        </div>

        <!-- WebGL Fallback -->
        <div v-else-if="webglError" class="loading-overlay">
          <p class="fallback-title">当前设备未启用 WebGL 3D 渲染</p>
          <p>可通过左侧菜单直接管理全部恋爱卡片与特调酒单。</p>
        </div>

        <!-- Hover Tooltip -->
        <transition name="fade">
          <div v-if="hoveredItem" class="item-tooltip" :style="tooltipStyle">
            <div class="tooltip-type">
              {{ hoveredItem.type === 'card' ? 'LOVE LETTER · 恋爱卡片' : 'SIGNATURE POUR · 特调' }}
            </div>
            <h4 class="tooltip-title">{{ hoveredItem.title }}</h4>
            <div class="tooltip-meta">
              <span><EyeOutlined /> {{ hoveredItem.views }}</span>
              <span><HeartOutlined /> {{ hoveredItem.likes }}</span>
            </div>
          </div>
        </transition>

        <!-- Controls Panel -->
        <div v-if="!webglError" class="controls-panel">
          <button class="control-btn" title="重置视角" @click="resetCamera">◎</button>
          <button
            class="control-btn"
            :class="{ active: autoRotate }"
            title="切换自动旋转"
            @click="toggleAutoRotate"
          >
            ↻
          </button>
        </div>
      </div>
    </div>

    <!-- Detail Modal -->
    <a-modal v-model:open="detailVisible" :title="null" width="520px" :footer="null" centered>
      <div v-if="selectedItem" class="detail-content">
        <template v-if="selectedItem.type === 'card'">
          <div class="card-detail" :style="{ '--card-bg': selectedItem.color }">
            <div class="card-detail-to">DEAR · {{ selectedItem.recipientName || '远方的你' }}</div>
            <p class="card-message">“{{ selectedItem.content }}”</p>
            <div class="card-signature">—— {{ selectedItem.senderName }}</div>
          </div>
        </template>

        <template v-else>
          <img
            v-if="selectedItem.imageUrl"
            :src="resolveAssetUrl(selectedItem.imageUrl)"
            :alt="selectedItem.title"
            class="cocktail-image"
          />
          <div v-else class="cocktail-art-fallback">
            <svg viewBox="0 0 120 120" class="fallback-glass-svg" aria-hidden="true">
              <path
                d="M24 28 L96 28 L63 65 L63 95 L82 95 L82 99 L38 99 L38 95 L57 95 L57 65 Z"
                fill="none"
                stroke="#E6B87D"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <path d="M35 38 L85 38 L60 62 Z" :fill="selectedItem.color || '#E6B87D'" opacity="0.72" />
              <circle cx="71" cy="31" r="4.6" fill="#E86A92" />
            </svg>
          </div>
          <h2 class="cocktail-name">{{ selectedItem.title }}</h2>
          <p class="cocktail-desc">{{ selectedItem.content }}</p>
        </template>

        <div class="detail-stats">
          <span><EyeOutlined /> {{ selectedItem.views }} 次浏览</span>
          <a-button type="text" size="small" class="like-action-btn" @click="handleLikeSelected">
            <HeartOutlined /> {{ selectedItem.likes }} 次点赞
          </a-button>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EyeOutlined, HeartOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { getLoveCardGalaxyData, likeLoveCard, type LoveCard } from '@/api/loveCard'
import { getCocktailGalaxyData, likeCocktailCreation, type CocktailCreation } from '@/api/cocktail'
import { getDashboardOverview } from '@/api/system'
import { resolveAssetUrl } from '@/utils/request'
import type { AdminDashboardOverview } from '@/types'

interface GalaxyItem {
  id: number
  type: 'card' | 'cocktail'
  title: string
  content: string
  color: string
  views: number
  likes: number
  imageUrl?: string
  recipientName?: string
  senderName?: string
}

const router = useRouter()

const overview = ref<AdminDashboardOverview | null>(null)
const loveCards = ref<LoveCard[]>([])
const cocktails = ref<CocktailCreation[]>([])
const activeType = ref<'all' | 'card' | 'cocktail'>('all')
const loading = ref(true)
const webglError = ref(false)
const autoRotate = ref(true)
const hoveredItem = ref<GalaxyItem | null>(null)
const selectedItem = ref<GalaxyItem | null>(null)
const detailVisible = ref(false)
const tooltipStyle = ref<Record<string, string>>({})

const containerRef = ref<HTMLElement>()
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let raycaster: THREE.Raycaster | null = null
let mouse: THREE.Vector2 | null = null
let animationId = 0
let planetMeshes: THREE.Mesh[] = []
let starField: THREE.Points | null = null
let pointerDownPos = { x: 0, y: 0 }

const galaxyItems = computed<GalaxyItem[]>(() => {
  const items: GalaxyItem[] = []

  if (activeType.value === 'all' || activeType.value === 'card') {
    loveCards.value.forEach((card) => {
      items.push({
        id: card.id,
        type: 'card',
        title: card.recipientName ? `致 ${card.recipientName}` : '致远方的你',
        content: card.content,
        color: card.backgroundColor || '#E86A92',
        views: card.viewCount,
        likes: card.likeCount,
        recipientName: card.recipientName,
        senderName: card.isAnonymous === 1 ? '匿名旅人' : card.senderNickname || '浪漫旅人'
      })
    })
  }

  if (activeType.value === 'all' || activeType.value === 'cocktail') {
    cocktails.value.forEach((cocktail) => {
      items.push({
        id: cocktail.id,
        type: 'cocktail',
        title: cocktail.name,
        content: cocktail.description || '一杯在深夜星河下缓缓绽放的微醺特调。',
        color: '#E6B87D',
        views: cocktail.viewCount,
        likes: cocktail.likeCount,
        imageUrl: cocktail.imageUrl
      })
    })
  }

  return items
})

// Stable structural signature so liking a planet doesn't rebuild/teleport the entire galaxy
const planetSignature = computed(() =>
  galaxyItems.value.map((i) => `${i.type}-${i.id}`).join('|')
)

const totalItems = computed(() => galaxyItems.value.length)
const totalLikes = computed(
  () =>
    loveCards.value.reduce((sum, c) => sum + c.likeCount, 0) +
    cocktails.value.reduce((sum, c) => sum + c.likeCount, 0)
)

const trendBars = computed(() => {
  const list = overview.value?.trend || []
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
  (overview.value?.trend || []).reduce((sum, d) => sum + d.loveCards + d.cocktails + d.operations, 0)
)

const maxBaseCount = computed(() =>
  Math.max(1, ...(overview.value?.baseDistribution || []).map((b) => b.count))
)

const handleLikeSelected = async () => {
  if (!selectedItem.value) return
  try {
    if (selectedItem.value.type === 'card') {
      await likeLoveCard(selectedItem.value.id)
      const target = loveCards.value.find((c) => c.id === selectedItem.value?.id)
      if (target) target.likeCount += 1
    } else {
      await likeCocktailCreation(selectedItem.value.id)
      const target = cocktails.value.find((c) => c.id === selectedItem.value?.id)
      if (target) target.likeCount += 1
    }
    selectedItem.value.likes += 1
    if (overview.value) overview.value.engagement.totalLikes += 1
    message.success('点赞成功')
  } catch (e) {
    console.error(e)
  }
}

const fetchData = async () => {
  loading.value = true
  try {
    const [cardsRes, cocktailsRes, overviewRes] = await Promise.allSettled([
      getLoveCardGalaxyData(),
      getCocktailGalaxyData(),
      getDashboardOverview()
    ])

    if (cardsRes.status === 'fulfilled') {
      const data = (cardsRes.value as any).data || cardsRes.value
      loveCards.value = Array.isArray(data) ? data : []
    }
    if (cocktailsRes.status === 'fulfilled') {
      const data = (cocktailsRes.value as any).data || cocktailsRes.value
      cocktails.value = Array.isArray(data) ? data : []
    }
    if (overviewRes.status === 'fulfilled') {
      overview.value = overviewRes.value.data
    }
  } finally {
    loading.value = false
  }
}

const disposePlanets = () => {
  if (!scene) return
  planetMeshes.forEach((mesh) => {
    scene!.remove(mesh)
    mesh.geometry.dispose()
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => m.dispose())
    } else {
      mesh.material.dispose()
    }
  })
  planetMeshes = []
}

const createPlanets = () => {
  if (!scene) return
  disposePlanets()

  const list = galaxyItems.value
  if (!list.length) return

  const maxLikes = Math.max(...list.map((i) => i.likes || 1), 1)
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))

  list.forEach((item, index) => {
    const sizeRatio = (item.likes || 1) / maxLikes
    const size = 5.5 + sizeRatio * 8.5

    const geometry =
      item.type === 'card'
        ? new THREE.SphereGeometry(size, 32, 32)
        : new THREE.IcosahedronGeometry(size * 1.05, 1)

    const color = new THREE.Color(item.color)
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.34 + sizeRatio * 0.3,
      metalness: item.type === 'cocktail' ? 0.48 : 0.2,
      roughness: item.type === 'cocktail' ? 0.34 : 0.54
    })

    const mesh = new THREE.Mesh(geometry, material)

    // Deterministic golden-spiral spherical coordinates (no random jumping)
    const yNorm = list.length === 1 ? 0 : 1 - (index / (list.length - 1)) * 2
    const ringRadius = Math.sqrt(Math.max(0, 1 - yNorm * yNorm))
    const theta = goldenAngle * index
    const orbitRadius = 92 + (index % 4) * 26

    mesh.position.set(
      Math.cos(theta) * ringRadius * orbitRadius,
      yNorm * orbitRadius * 0.62,
      Math.sin(theta) * ringRadius * orbitRadius
    )

    mesh.userData = {
      item,
      baseY: mesh.position.y,
      phase: index * 0.85,
      originalScale: mesh.scale.clone()
    }

    scene!.add(mesh)
    planetMeshes.push(mesh)
  })
}

const initScene = () => {
  if (!containerRef.value) return
  try {
    const width = containerRef.value.clientWidth || 800
    const height = containerRef.value.clientHeight || 560

    scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x0c0b0a, 0.0013)

    camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 2000)
    camera.position.set(0, 88, 276)

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x0c0b0a, 1)
    containerRef.value.appendChild(renderer.domElement)

    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 80
    controls.maxDistance = 460
    controls.autoRotate = autoRotate.value
    controls.autoRotateSpeed = 0.45

    raycaster = new THREE.Raycaster()
    mouse = new THREE.Vector2()

    scene.add(new THREE.AmbientLight(0xd8b27c, 0.6))
    const goldLight = new THREE.PointLight(0xd8b27c, 1.65, 620)
    goldLight.position.set(0, 18, 0)
    scene.add(goldLight)
    const bordeauxLight = new THREE.PointLight(0xc95d74, 1.25, 580)
    bordeauxLight.position.set(160, 90, 130)
    scene.add(bordeauxLight)

    // Starfield
    const starCount = 3200
    const starsGeo = new THREE.BufferGeometry()
    const positions = new Float32Array(starCount * 3)
    const colors = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3
      const radius = 560 + Math.random() * 480
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      positions[i3 + 2] = radius * Math.cos(phi)

      const b = 0.52 + Math.random() * 0.48
      colors[i3] = b
      colors[i3 + 1] = b * 0.92
      colors[i3 + 2] = b * 0.85
    }
    starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    starsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    starField = new THREE.Points(
      starsGeo,
      new THREE.PointsMaterial({
        size: 1.45,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        sizeAttenuation: true
      })
    )
    scene.add(starField)

    // Central glow
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(14, 32, 32),
        new THREE.MeshBasicMaterial({ color: 0xe86a92, transparent: true, opacity: 0.28 })
      )
    )
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(30, 32, 32),
        new THREE.MeshBasicMaterial({
          color: 0xe6b87d,
          transparent: true,
          opacity: 0.08,
          side: THREE.BackSide
        })
      )
    )

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('mousemove', onMouseMove)
    renderer.domElement.addEventListener('click', onClick)
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibilityChange)

    createPlanets()
    animate()
  } catch (err) {
    console.warn('Admin WebGL init failed:', err)
    webglError.value = true
  }
}

const animate = () => {
  if (document.hidden || !scene || !camera || !renderer || !controls) {
    animationId = 0
    return
  }
  animationId = requestAnimationFrame(animate)
  controls.update()
  const t = Date.now() * 0.001

  if (starField) {
    starField.rotation.y += 0.00014
  }

  planetMeshes.forEach((mesh) => {
    mesh.rotation.y += 0.0032
    mesh.position.y = mesh.userData.baseY + Math.sin(t + mesh.userData.phase) * 2.6
  })

  renderer.render(scene, camera)
}

const onVisibilityChange = () => {
  if (!document.hidden && !animationId && renderer && !webglError.value) {
    animate()
  } else if (document.hidden && animationId) {
    cancelAnimationFrame(animationId)
    animationId = 0
  }
}

const onPointerDown = (event: PointerEvent) => {
  pointerDownPos = { x: event.clientX, y: event.clientY }
}

const pickPlanet = (clientX: number, clientY: number) => {
  if (!containerRef.value || !raycaster || !mouse || !camera) return null
  const rect = containerRef.value.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null
  mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(mouse, camera)
  const hits = raycaster.intersectObjects(planetMeshes)
  if (!hits.length) return null
  return { mesh: hits[0].object as THREE.Mesh, rect }
}

const onMouseMove = (event: MouseEvent) => {
  if (!renderer) return
  const picked = pickPlanet(event.clientX, event.clientY)
  planetMeshes.forEach((mesh) => mesh.scale.copy(mesh.userData.originalScale))

  if (picked) {
    picked.mesh.scale.multiplyScalar(1.26)
    hoveredItem.value = picked.mesh.userData.item
    const left = Math.min(Math.max(event.clientX - picked.rect.left + 14, 12), picked.rect.width - 280)
    const top = Math.min(Math.max(event.clientY - picked.rect.top + 14, 12), picked.rect.height - 120)
    tooltipStyle.value = { left: `${left}px`, top: `${top}px` }
    renderer.domElement.style.cursor = 'pointer'
  } else {
    hoveredItem.value = null
    renderer.domElement.style.cursor = 'grab'
  }
}

const onClick = (event: MouseEvent) => {
  if (Math.abs(event.clientX - pointerDownPos.x) > 8 || Math.abs(event.clientY - pointerDownPos.y) > 8) {
    return
  }
  const picked = pickPlanet(event.clientX, event.clientY)
  const target = (picked?.mesh.userData.item as GalaxyItem | undefined) || hoveredItem.value
  if (target) {
    selectedItem.value = { ...target }
    detailVisible.value = true
  }
}

const onResize = () => {
  if (!containerRef.value || !camera || !renderer) return
  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

const toggleAutoRotate = () => {
  autoRotate.value = !autoRotate.value
  if (controls) controls.autoRotate = autoRotate.value
}

const resetCamera = () => {
  if (!camera || !controls) return
  camera.position.set(0, 88, 276)
  controls.target.set(0, 0, 0)
  controls.update()
}

watch(planetSignature, () => {
  if (scene) createPlanets()
})

onMounted(async () => {
  await fetchData()
  initScene()
})

onUnmounted(() => {
  if (animationId) cancelAnimationFrame(animationId)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  renderer?.domElement.removeEventListener('pointerdown', onPointerDown)
  renderer?.domElement.removeEventListener('mousemove', onMouseMove)
  renderer?.domElement.removeEventListener('click', onClick)
  window.removeEventListener('resize', onResize)
  disposePlanets()
  renderer?.dispose()
  controls?.dispose()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.love-galaxy-page {
  min-height: calc(100vh - 120px);
  display: flex;
  flex-direction: column;
  gap: 22px;
}

// === Stitch Operational Masthead ===
.dashboard-masthead {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.masthead-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: $font-mono;
  font-size: 10px;
  letter-spacing: 0.24em;
  color: $primary-color;
  margin-bottom: 6px;

  .pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $primary-color;
    box-shadow: 0 0 8px rgba($primary-color, 0.7);
  }
}

.masthead-title {
  margin: 0;
  font-family: $font-serif;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: $text-primary;
}

.masthead-sub {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: $text-secondary;
}

.masthead-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sync-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 8px;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  font-family: $font-mono;
  font-size: 11px;
  color: $text-secondary;

  strong {
    color: $text-primary;
    font-weight: 500;
  }

  .sync-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: $success-color;
  }
}

.masthead-cta {
  padding: 8px 15px;
  border-radius: 8px;
  border: none;
  background: $primary-color;
  color: $on-primary;
  font-family: $font-mono;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover {
    background: $primary-light;
  }
}

// === Stitch 4-Column Architectural KPI Ledger ===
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

  &:hover {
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

// === Stitch Atelier Data Pulse Row ===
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

// === Stitch Framed Observatory Panel ===
.observatory-shell {
  border-radius: 10px;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  overflow: hidden;
}

.galaxy-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  padding: 16px 22px;
  background: rgba(28, 25, 22, 0.45);
  border-bottom: 1px solid $border-color;

  .header-left-group {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
  }

  .main-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: $font-serif;
    font-size: 17px;
    font-weight: 600;
    color: $text-primary;
    margin: 0;

    .title-icon {
      color: $primary-color;
    }
  }

  .header-sep {
    width: 1px;
    height: 14px;
    background: $border-color;
  }

  .topo-badge {
    font-family: $font-mono;
    font-size: 11px;
    padding: 3px 10px;
    border-radius: 6px;
    background: $bg-dark-3;
    border: 1px solid rgba($primary-color, 0.22);
    color: $primary-color;
  }

  .type-switcher {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    border-radius: 8px;
    background: $bg-pure-black;
    border: 1px solid $border-color;

    .switch-btn {
      padding: 5px 12px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: $text-secondary;
      font-family: $font-mono;
      font-size: 11.5px;
      cursor: pointer;
      transition: all 0.18s ease;

      &:hover {
        color: $text-primary;
      }

      &.active {
        background: $bg-dark-3;
        color: $primary-color;
        font-weight: 500;
      }
    }
  }
}

.galaxy-container {
  position: relative;
  height: 500px;
  background: radial-gradient(ellipse at center, #171411 0%, #0c0b0a 100%);
  overflow: hidden;
}

.canvas-hud {
  position: absolute;
  top: 16px;
  left: 18px;
  z-index: 12;
  pointer-events: none;
  font-family: $font-mono;
  font-size: 10px;
  line-height: 1.65;
  color: $text-muted;

  span {
    color: $primary-color;
  }

  em {
    font-style: normal;
    color: $text-secondary;
  }

  .emerald {
    color: $success-color;
    font-weight: 500;
  }
}

.canvas-hint-hud {
  position: absolute;
  bottom: 16px;
  left: 18px;
  z-index: 12;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: $font-mono;
  font-size: 10px;
  color: $text-muted;

  .hint-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $primary-color;
  }
}

.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(12, 11, 10, 0.88);
  z-index: 100;

  .fallback-title {
    font-family: $font-serif;
    font-size: 18px;
    color: $text-primary;
    margin: 0;
  }

  p {
    color: $text-secondary;
    font-size: 13px;
    margin: 0;
  }
}

.loading-spinner {
  width: 38px;
  height: 38px;
  border: 2px solid rgba($primary-color, 0.2);
  border-top-color: $primary-color;
  border-right-color: $secondary-color;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.item-tooltip {
  position: absolute;
  max-width: 264px;
  padding: 13px 15px;
  background: rgba(20, 18, 16, 0.96);
  backdrop-filter: blur(12px);
  border: 1px solid rgba($primary-color, 0.36);
  border-radius: 8px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.6);
  z-index: 50;
  pointer-events: none;

  .tooltip-type {
    font-family: $font-mono;
    font-size: 9.5px;
    letter-spacing: 0.14em;
    color: $primary-color;
    margin-bottom: 5px;
  }

  .tooltip-title {
    margin: 0 0 8px;
    font-family: $font-serif;
    font-size: 14.5px;
    font-weight: 600;
    color: $text-primary;
  }

  .tooltip-meta {
    display: flex;
    gap: 14px;
    font-family: $font-mono;
    font-size: 11.5px;
    color: $text-secondary;

    span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
  }
}

.controls-panel {
  position: absolute;
  right: 16px;
  top: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 20;
}

.control-btn {
  width: 34px;
  height: 34px;
  border: 1px solid $border-color;
  border-radius: 8px;
  background: rgba(20, 18, 16, 0.86);
  backdrop-filter: blur(10px);
  color: $text-secondary;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.18s ease;

  &:hover {
    border-color: rgba($primary-color, 0.52);
    color: $primary-color;
  }

  &.active {
    background: rgba($primary-color, 0.16);
    border-color: rgba($primary-color, 0.58);
    color: $primary-color;
  }
}

.detail-content {
  text-align: center;

  .card-detail {
    padding: 32px 26px;
    background: $bg-pure-black;
    border: 1px solid rgba($primary-color, 0.28);
    border-radius: 10px;
    margin-bottom: 18px;

    .card-detail-to {
      font-family: $font-mono;
      font-size: 11px;
      letter-spacing: 0.16em;
      color: $primary-color;
      margin-bottom: 14px;
    }

    .card-message {
      font-family: $font-serif;
      font-style: italic;
      font-size: 17.5px;
      line-height: 1.9;
      color: $text-primary;
      margin: 0 0 18px;
    }

    .card-signature {
      font-size: 13px;
      color: $text-secondary;
      text-align: right;
    }
  }

  .cocktail-image {
    width: 100%;
    max-height: 280px;
    object-fit: cover;
    border-radius: 10px;
    margin-bottom: 16px;
  }

  .cocktail-art-fallback {
    height: 196px;
    border-radius: 10px;
    background: $bg-pure-black;
    border: 1px solid $border-color;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;

    .fallback-glass-svg {
      width: 106px;
      height: 106px;
    }
  }

  .cocktail-name {
    font-family: $font-serif;
    font-size: 21px;
    color: $text-primary;
    margin: 0 0 8px;
  }

  .cocktail-desc {
    color: $text-secondary;
    line-height: 1.75;
    margin: 0 0 18px;
  }

  .detail-stats {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    color: $text-secondary;
    font-family: $font-mono;
    font-size: 12.5px;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 1120px) {
  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .analytics-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .kpi-strip {
    grid-template-columns: 1fr;
  }

  .canvas-hud {
    display: none;
  }
}
</style>
