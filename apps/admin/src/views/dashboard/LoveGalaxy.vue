<template>
  <div class="love-galaxy-page">
    <!-- Atelier Operational KPI Strip -->
    <div v-if="overview" class="kpi-strip">
      <div class="kpi-card" @click="router.push('/love-card')">
        <div class="kpi-top">
          <span class="kpi-label">公开信笺</span>
          <a-tag v-if="overview.loveCards.pending > 0" color="warning">
            {{ overview.loveCards.pending }} 待审核
          </a-tag>
          <a-tag v-else color="magenta">实时同步</a-tag>
        </div>
        <div class="kpi-value">{{ overview.loveCards.published }}</div>
        <div class="kpi-sub">
          共 {{ overview.loveCards.total }} 封 · 游客投递 {{ overview.loveCards.publicSubmitted }} 封
        </div>
      </div>

      <div class="kpi-card" @click="router.push('/cocktail')">
        <div class="kpi-top">
          <span class="kpi-label">上架特调</span>
          <a-tag color="gold">酒单</a-tag>
        </div>
        <div class="kpi-value">{{ overview.cocktails.published }}</div>
        <div class="kpi-sub">
          共 {{ overview.cocktails.total }} 款 · 已下架 {{ overview.cocktails.hidden }} 款
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">星河总互动</span>
          <a-tag color="purple">全站</a-tag>
        </div>
        <div class="kpi-value">{{ overview.engagement.totalLikes.toLocaleString() }}</div>
        <div class="kpi-sub">
          累计品鉴与展信 {{ overview.engagement.totalViews.toLocaleString() }} 次
        </div>
      </div>

      <div class="kpi-card" @click="router.push('/system/file')">
        <div class="kpi-top">
          <span class="kpi-label">Cloudflare R2</span>
          <a-tag color="cyan">对象存储</a-tag>
        </div>
        <div class="kpi-value">{{ overview.storage.totalFiles }}</div>
        <div class="kpi-sub">
          已用容量 {{ overview.storage.totalSizeFormatted }} · AI 生成 {{ overview.ai.totalGenerations }} 次
        </div>
      </div>
    </div>

    <!-- Atelier Analytics Row: 7-Day Activity Pulse + Spirit Base Distribution -->
    <div v-if="overview && (overview.trend?.length || overview.baseDistribution?.length)" class="analytics-grid">
      <div class="analytics-card">
        <div class="analytics-head">
          <div>
            <h3>近 7 天工坊活跃趋势</h3>
            <span>每日新增情书、特调与后台操作审计</span>
          </div>
          <div class="chart-legend">
            <span><i class="swatch rose"></i>情书</span>
            <span><i class="swatch gold"></i>特调</span>
            <span><i class="swatch plum"></i>操作</span>
          </div>
        </div>
        <svg viewBox="0 0 420 148" class="trend-svg" role="img" aria-label="近7天活跃趋势图">
          <line x1="20" y1="24" x2="404" y2="24" stroke="rgba(230,184,125,0.1)" stroke-dasharray="3 3" />
          <line x1="20" y1="68" x2="404" y2="68" stroke="rgba(230,184,125,0.1)" stroke-dasharray="3 3" />
          <line x1="20" y1="112" x2="404" y2="112" stroke="rgba(230,184,125,0.22)" />
          <g v-for="pt in trendBars" :key="pt.date">
            <rect :x="pt.x" :y="112 - pt.cardH" width="10" :height="pt.cardH" rx="3" fill="#E86A92">
              <title>{{ pt.date }} 情书: {{ pt.loveCards }}</title>
            </rect>
            <rect :x="pt.x + 12" :y="112 - pt.cocktailH" width="10" :height="pt.cocktailH" rx="3" fill="#E6B87D">
              <title>{{ pt.date }} 特调: {{ pt.cocktails }}</title>
            </rect>
            <rect :x="pt.x + 24" :y="112 - pt.opH" width="10" :height="pt.opH" rx="3" fill="#A78BFA" opacity="0.82">
              <title>{{ pt.date }} 操作: {{ pt.operations }}</title>
            </rect>
            <text
              :x="pt.x + 17"
              y="134"
              text-anchor="middle"
              fill="rgba(166,158,181,0.82)"
              font-size="10.5"
            >
              {{ pt.shortDate }}
            </text>
          </g>
        </svg>
      </div>

      <div class="analytics-card">
        <div class="analytics-head">
          <div>
            <h3>馆藏基酒特调分布</h3>
            <span>各经典烈酒在酒单中的创作占比</span>
          </div>
          <a-button type="link" size="small" @click="router.push('/cocktail')">管理基酒库 →</a-button>
        </div>
        <div class="base-dist-list">
          <div v-for="item in overview.baseDistribution" :key="item.id" class="dist-row">
            <div class="dist-meta">
              <span class="dist-name">
                <i class="dist-dot" :style="{ background: item.color }"></i>
                {{ item.name }}
              </span>
              <span class="dist-count">{{ item.count }} 款</span>
            </div>
            <div class="dist-track">
              <div
                class="dist-fill"
                :style="{
                  width: `${Math.max(item.count > 0 ? 12 : 0, (item.count / maxBaseCount) * 100)}%`,
                  background: item.color === '#FFFFFF' ? '#E6B87D' : item.color
                }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Header Section -->
    <div class="galaxy-header">
      <div class="header-content">
        <div class="title-section">
          <h1 class="main-title">
            <span class="title-icon">✦</span>
            Love Galaxy · 星河观测台
          </h1>
          <p class="subtitle">探索 {{ totalItems }} 颗公开星辰组成的爱情宇宙（拖拽旋转 · 点击星体预览）</p>
        </div>
        <div class="header-stats">
          <div class="header-stat">
            <span class="value">{{ loveCards.length }}</span>
            <span class="label">恋爱卡片</span>
          </div>
          <div class="header-stat">
            <span class="value">{{ cocktails.length }}</span>
            <span class="label">微醺特调</span>
          </div>
          <div class="header-stat">
            <span class="value">{{ totalLikes.toLocaleString() }}</span>
            <span class="label">星河点赞</span>
          </div>
        </div>
      </div>

      <!-- 类型切换 -->
      <div class="type-switcher">
        <button class="switch-btn" :class="{ active: activeType === 'all' }" @click="activeType = 'all'">
          全部星辰
        </button>
        <button class="switch-btn" :class="{ active: activeType === 'card' }" @click="activeType = 'card'">
          恋爱卡片
        </button>
        <button class="switch-btn" :class="{ active: activeType === 'cocktail' }" @click="activeType = 'cocktail'">
          特调鸡尾酒
        </button>
      </div>
    </div>

    <!-- 3D Galaxy View -->
    <div ref="containerRef" class="galaxy-container">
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
  return list.map((d, idx) => ({
    ...d,
    shortDate: d.date.slice(5),
    x: 28 + idx * 54,
    cardH: d.loveCards > 0 ? Math.max(6, Math.round((d.loveCards / maxVal) * 86)) : 2,
    cocktailH: d.cocktails > 0 ? Math.max(6, Math.round((d.cocktails / maxVal) * 86)) : 2,
    opH: d.operations > 0 ? Math.max(6, Math.round((d.operations / maxVal) * 86)) : 2
  }))
})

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
    scene.fog = new THREE.FogExp2(0x09080f, 0.0013)

    camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 2000)
    camera.position.set(0, 88, 276)

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x09080f, 1)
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

    scene.add(new THREE.AmbientLight(0x9a92a8, 0.68))
    const roseLight = new THREE.PointLight(0xe86a92, 1.5, 580)
    scene.add(roseLight)
    const goldLight = new THREE.PointLight(0xe6b87d, 1.2, 620)
    goldLight.position.set(160, 90, 130)
    scene.add(goldLight)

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
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.analytics-grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 16px;
  margin-bottom: 20px;
}

.analytics-card {
  padding: 20px 22px;
  border-radius: 18px;
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(15, 13, 24, 0.96));
  border: 1px solid $glass-border;

  .analytics-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;

    h3 {
      margin: 0 0 3px;
      font-family: $font-serif;
      font-size: 16px;
      color: $text-primary;
    }

    span {
      font-size: 12px;
      color: $text-muted;
    }
  }
}

.chart-legend {
  display: flex;
  gap: 12px;
  font-size: 11.5px;
  color: $text-secondary;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .swatch {
    width: 8px;
    height: 8px;
    border-radius: 2px;

    &.rose {
      background: #e86a92;
    }
    &.gold {
      background: #e6b87d;
    }
    &.plum {
      background: #a78bfa;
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
  gap: 10px;
}

.dist-row {
  .dist-meta {
    display: flex;
    justify-content: space-between;
    font-size: 12.5px;
    margin-bottom: 4px;
  }

  .dist-name {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: $text-primary;
  }

  .dist-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.35);
  }

  .dist-count {
    color: $accent-color;
    font-variant-numeric: tabular-nums;
  }

  .dist-track {
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    overflow: hidden;
  }

  .dist-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.35s ease;
  }
}

.kpi-card {
  padding: 18px 20px;
  border-radius: 16px;
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(15, 13, 24, 0.96));
  border: 1px solid $glass-border;
  cursor: pointer;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: rgba($accent-color, 0.42);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
  }

  .kpi-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .kpi-label {
    font-size: 13px;
    color: $text-secondary;
  }

  .kpi-value {
    font-family: $font-display-en;
    font-size: 32px;
    font-weight: 600;
    line-height: 1.1;
    color: $text-primary;
    font-variant-numeric: tabular-nums;
    margin-bottom: 6px;
  }

  .kpi-sub {
    font-size: 12px;
    color: $text-muted;
  }
}

.galaxy-header {
  position: relative;
  padding: 24px 30px;
  margin-bottom: 20px;
  background: linear-gradient(135deg, rgba($primary-color, 0.14) 0%, rgba($accent-color, 0.08) 55%, rgba(19, 17, 30, 0.92) 100%);
  border: 1px solid $glass-border;
  border-radius: 20px;

  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 18px;
  }

  .title-section {
    .main-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: $font-serif;
      font-size: 26px;
      font-weight: 700;
      background: linear-gradient(95deg, $primary-light, $accent-color);
      background-clip: text;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin: 0 0 6px;

      .title-icon {
        -webkit-text-fill-color: $accent-color;
      }
    }

    .subtitle {
      font-size: 13.5px;
      color: $text-secondary;
      margin: 0;
    }
  }

  .header-stats {
    display: flex;
    gap: 32px;
  }

  .header-stat {
    text-align: center;

    .value {
      display: block;
      font-family: $font-display-en;
      font-size: 28px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: $accent-color;
      line-height: 1.15;
    }

    .label {
      font-size: 12px;
      color: $text-secondary;
    }
  }

  .type-switcher {
    display: flex;
    gap: 10px;

    .switch-btn {
      padding: 7px 18px;
      border: 1px solid $glass-border;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.03);
      color: $text-secondary;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: rgba($accent-color, 0.45);
        color: $text-primary;
      }

      &.active {
        background: linear-gradient(135deg, rgba($primary-color, 0.24), rgba($accent-color, 0.16));
        border-color: rgba($accent-color, 0.55);
        color: $text-primary;
      }
    }
  }
}

.galaxy-container {
  position: relative;
  height: 540px;
  background: radial-gradient(ellipse at center, #141024 0%, #09080f 100%);
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid $glass-border;
  box-shadow: $shadow-lg;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(9, 8, 15, 0.85);
  z-index: 100;

  .fallback-title {
    font-family: $font-serif;
    font-size: 18px;
    color: $text-primary;
    margin: 0;
  }

  p {
    color: $text-secondary;
    font-size: 13.5px;
    margin: 0;
  }
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 2px solid rgba($accent-color, 0.22);
  border-top-color: $primary-color;
  border-right-color: $accent-color;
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
  padding: 14px 16px;
  background: rgba(16, 14, 26, 0.96);
  backdrop-filter: blur(14px);
  border: 1px solid rgba($accent-color, 0.3);
  border-radius: 14px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.55);
  z-index: 50;
  pointer-events: none;

  .tooltip-type {
    font-size: 10px;
    letter-spacing: 1.4px;
    color: $accent-color;
    margin-bottom: 6px;
  }

  .tooltip-title {
    margin: 0 0 8px;
    font-family: $font-serif;
    font-size: 15px;
    font-weight: 600;
    color: $text-primary;
  }

  .tooltip-meta {
    display: flex;
    gap: 14px;
    font-size: 12px;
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
  width: 36px;
  height: 36px;
  border: 1px solid rgba($accent-color, 0.24);
  border-radius: 10px;
  background: rgba(16, 14, 26, 0.78);
  backdrop-filter: blur(10px);
  color: $text-primary;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: rgba($accent-color, 0.55);
    background: rgba($accent-color, 0.14);
  }

  &.active {
    background: rgba($primary-color, 0.24);
    border-color: rgba($primary-color, 0.65);
  }
}

.detail-content {
  text-align: center;

  .card-detail {
    padding: 36px 28px;
    background:
      radial-gradient(circle at top right, color-mix(in srgb, var(--card-bg) 34%, transparent), transparent 65%),
      linear-gradient(160deg, rgba(28, 22, 42, 0.96), rgba(14, 12, 24, 0.98));
    border: 1px solid rgba($accent-color, 0.25);
    border-radius: 18px;
    margin-bottom: 18px;

    .card-detail-to {
      font-size: 11px;
      letter-spacing: 1.8px;
      color: $accent-color;
      margin-bottom: 14px;
    }

    .card-message {
      font-family: $font-serif;
      font-size: 18px;
      line-height: 1.95;
      color: $text-primary;
      margin: 0 0 18px;
    }

    .card-signature {
      font-size: 13.5px;
      color: $text-secondary;
      text-align: right;
    }
  }

  .cocktail-image {
    width: 100%;
    max-height: 280px;
    object-fit: cover;
    border-radius: 14px;
    margin-bottom: 16px;
  }

  .cocktail-art-fallback {
    height: 200px;
    border-radius: 14px;
    background: radial-gradient(circle at center, rgba($accent-color, 0.14), rgba(14, 12, 24, 0.96));
    border: 1px solid $glass-border;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;

    .fallback-glass-svg {
      width: 110px;
      height: 110px;
    }
  }

  .cocktail-name {
    font-family: $font-serif;
    font-size: 22px;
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
    font-size: 13px;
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

@media (max-width: 1080px) {
  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .analytics-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .kpi-strip {
    grid-template-columns: 1fr;
  }
}
</style>
