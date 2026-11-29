<template>
  <div class="love-galaxy-page">
    <!-- Header Section -->
    <div class="galaxy-header">
      <div class="header-content">
        <div class="title-section">
          <h1 class="main-title">
            <span class="title-icon">💕</span>
            Love Galaxy
          </h1>
          <p class="subtitle">探索 {{ totalItems }} 颗星球组成的爱情宇宙</p>
        </div>
        <div class="header-stats">
          <div class="header-stat">
            <span class="value">{{ loveCards.length }}</span>
            <span class="label">💌 恋爱卡片</span>
          </div>
          <div class="header-stat">
            <span class="value">{{ cocktails.length }}</span>
            <span class="label">🍹 鸡尾酒</span>
          </div>
          <div class="header-stat">
            <span class="value">{{ totalLikes.toLocaleString() }}</span>
            <span class="label">❤️ 总点赞</span>
          </div>
        </div>
      </div>
      <!-- 类型切换 -->
      <div class="type-switcher">
        <button 
          class="switch-btn" 
          :class="{ active: activeType === 'all' }"
          @click="activeType = 'all'"
        >
          🌌 全部
        </button>
        <button 
          class="switch-btn" 
          :class="{ active: activeType === 'card' }"
          @click="activeType = 'card'"
        >
          💌 卡片
        </button>
        <button 
          class="switch-btn" 
          :class="{ active: activeType === 'cocktail' }"
          @click="activeType = 'cocktail'"
        >
          🍹 鸡尾酒
        </button>
      </div>
    </div>

    <!-- 3D Galaxy View -->
    <div class="galaxy-container" ref="containerRef">
      <!-- Loading State -->
      <div v-if="loading" class="loading-overlay">
        <div class="loading-spinner"></div>
        <p>加载星球中...</p>
      </div>
      
      <!-- Hover Tooltip -->
      <transition name="fade">
        <div 
          v-if="hoveredItem" 
          class="item-tooltip"
          :style="tooltipStyle"
        >
          <div class="tooltip-type">
            {{ hoveredItem.type === 'card' ? '💌 恋爱卡片' : '🍹 鸡尾酒' }}
          </div>
          <h4 class="tooltip-title">{{ hoveredItem.title }}</h4>
          <div class="tooltip-meta">
            <span><EyeOutlined /> {{ hoveredItem.views }}</span>
            <span><HeartOutlined /> {{ hoveredItem.likes }}</span>
          </div>
        </div>
      </transition>

      <!-- Controls Panel -->
      <div class="controls-panel">
        <button class="control-btn" @click="resetCamera" title="重置视角">🎯</button>
        <button class="control-btn" @click="toggleAutoRotate" :class="{ active: autoRotate }" title="自动旋转">🔄</button>
      </div>
    </div>

    <!-- Detail Modal -->
    <a-modal
      v-model:open="detailVisible"
      :title="null"
      width="500px"
      :footer="null"
      centered
    >
      <div v-if="selectedItem" class="detail-content">
        <!-- 卡片详情 -->
        <template v-if="selectedItem.type === 'card'">
          <div class="card-detail" :style="{ '--card-bg': selectedItem.color }">
            <p class="card-message">{{ selectedItem.content }}</p>
            <div class="card-signature">
              —— {{ selectedItem.senderName || '匿名' }}
            </div>
          </div>
        </template>
        
        <!-- 鸡尾酒详情 -->
        <template v-else>
          <img :src="resolveAssetUrl(selectedItem.imageUrl) || defaultImage" class="cocktail-image" />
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
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EyeOutlined, HeartOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { getLoveCardGalaxyData, likeLoveCard, type LoveCard } from '@/api/loveCard'
import { getCocktailGalaxyData, likeCocktailCreation, type CocktailCreation } from '@/api/cocktail'
import { resolveAssetUrl } from '@/utils/request'

const defaultImage = 'https://placehold.co/400x400/1a0a2e/ff6b9d?text=Cocktail'

interface GalaxyItem {
  id: number
  type: 'card' | 'cocktail'
  title: string
  content: string
  color: string
  views: number
  likes: number
  imageUrl?: string
  senderName?: string
}

// Data
const loveCards = ref<LoveCard[]>([])
const cocktails = ref<CocktailCreation[]>([])
const activeType = ref<'all' | 'card' | 'cocktail'>('all')
const loading = ref(true)
const autoRotate = ref(true)
const hoveredItem = ref<GalaxyItem | null>(null)
const selectedItem = ref<GalaxyItem | null>(null)
const detailVisible = ref(false)
const tooltipStyle = ref<Record<string, string>>({})

// Three.js refs
const containerRef = ref<HTMLElement>()
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let raycaster: THREE.Raycaster
let mouse: THREE.Vector2
let animationId: number
let planetMeshes: THREE.Mesh[] = []
let starField: THREE.Points

// Computed
const galaxyItems = computed<GalaxyItem[]>(() => {
  const items: GalaxyItem[] = []
  
  if (activeType.value === 'all' || activeType.value === 'card') {
    loveCards.value.forEach(card => {
      items.push({
        id: card.id,
        type: 'card',
        title: card.recipientName || '匿名留言',
        content: card.content,
        color: card.backgroundColor || '#FF6B9D',
        views: card.viewCount,
        likes: card.likeCount,
        senderName: card.recipientName
      })
    })
  }
  
  if (activeType.value === 'all' || activeType.value === 'cocktail') {
    cocktails.value.forEach(cocktail => {
      items.push({
        id: cocktail.id,
        type: 'cocktail',
        title: cocktail.name,
        content: cocktail.description,
        color: '#C084FC',
        views: cocktail.viewCount,
        likes: cocktail.likeCount,
        imageUrl: cocktail.imageUrl
      })
    })
  }
  
  return items
})

const totalItems = computed(() => galaxyItems.value.length)
const totalLikes = computed(() => 
  loveCards.value.reduce((sum, c) => sum + c.likeCount, 0) +
  cocktails.value.reduce((sum, c) => sum + c.likeCount, 0)
)

const handleLikeSelected = async () => {
  if (!selectedItem.value) return
  try {
    if (selectedItem.value.type === 'card') {
      await likeLoveCard(selectedItem.value.id)
      const target = loveCards.value.find(c => c.id === selectedItem.value?.id)
      if (target) target.likeCount += 1
    } else {
      await likeCocktailCreation(selectedItem.value.id)
      const target = cocktails.value.find(c => c.id === selectedItem.value?.id)
      if (target) target.likeCount += 1
    }
    selectedItem.value.likes += 1
    message.success('点赞成功')
  } catch (e) {
    console.error(e)
  }
}

// 获取数据
const fetchData = async () => {
  loading.value = true
  try {
    const [cardsRes, cocktailsRes] = await Promise.allSettled([
      getLoveCardGalaxyData(),
      getCocktailGalaxyData()
    ])
    
    // 处理恋爱卡片结果
    if (cardsRes.status === 'fulfilled') {
      const data = (cardsRes.value as any).data || cardsRes.value
      loveCards.value = Array.isArray(data) ? data : []
    } else {
      console.warn('Failed to fetch love cards:', cardsRes.reason)
      loveCards.value = []
    }
    
    // 处理鸡尾酒结果
    if (cocktailsRes.status === 'fulfilled') {
      const data = (cocktailsRes.value as any).data || cocktailsRes.value
      cocktails.value = Array.isArray(data) ? data : []
    } else {
      console.warn('Failed to fetch cocktails:', cocktailsRes.reason)
      cocktails.value = []
    }
  } catch (e) {
    console.error('Failed to fetch galaxy data', e)
    loveCards.value = []
    cocktails.value = []
  } finally {
    loading.value = false
  }
}

// Initialize Three.js scene
const initScene = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth || 800
  const height = containerRef.value.clientHeight || 600

  // Scene
  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x0a0a0a, 0.0015)

  // Camera
  camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000)
  camera.position.set(0, 100, 300)

  // Renderer
  renderer = new THREE.WebGLRenderer({ 
    antialias: true, 
    alpha: true,
    powerPreference: 'high-performance'
  })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x09080f, 1)
  containerRef.value.appendChild(renderer.domElement)

  // Controls
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.minDistance = 50
  controls.maxDistance = 500
  controls.autoRotate = autoRotate.value
  controls.autoRotateSpeed = 0.5

  // Raycaster
  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()

  // Lights
  const ambientLight = new THREE.AmbientLight(0x404040, 0.5)
  scene.add(ambientLight)

  const pointLight = new THREE.PointLight(0xff6b9d, 1, 500)
  pointLight.position.set(0, 0, 0)
  scene.add(pointLight)

  // Create starfield
  createStarfield()
  createCentralGlow()

  // Event listeners
  renderer.domElement.addEventListener('mousemove', onMouseMove)
  renderer.domElement.addEventListener('click', onClick)
  window.addEventListener('resize', onResize)
}

// Create starfield background
const createStarfield = () => {
  const starsGeometry = new THREE.BufferGeometry()
  const starCount = 5000
  const positions = new Float32Array(starCount * 3)
  const colors = new Float32Array(starCount * 3)

  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3
    const radius = 800 + Math.random() * 400
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    
    positions[i3] = radius * Math.sin(phi) * Math.cos(theta)
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
    positions[i3 + 2] = radius * Math.cos(phi)

    const brightness = 0.5 + Math.random() * 0.5
    colors[i3] = brightness
    colors[i3 + 1] = brightness * 0.8
    colors[i3 + 2] = brightness + Math.random() * 0.3
  }

  starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  starsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const starsMaterial = new THREE.PointsMaterial({
    size: 1.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true
  })

  starField = new THREE.Points(starsGeometry, starsMaterial)
  scene.add(starField)
}

// Create central glow
const createCentralGlow = () => {
  const glowGeometry = new THREE.SphereGeometry(30, 32, 32)
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0xff6b9d,
    transparent: true,
    opacity: 0.1,
    side: THREE.BackSide
  })
  const glow = new THREE.Mesh(glowGeometry, glowMaterial)
  scene.add(glow)

  const innerGlowGeometry = new THREE.SphereGeometry(15, 32, 32)
  const innerGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xff6b9d,
    transparent: true,
    opacity: 0.3
  })
  const innerGlow = new THREE.Mesh(innerGlowGeometry, innerGlowMaterial)
  scene.add(innerGlow)
}

// Create planet meshes
const createPlanets = () => {
  // Clear existing
  planetMeshes.forEach(mesh => {
    scene.remove(mesh)
    mesh.geometry.dispose()
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(m => m.dispose())
    } else {
      mesh.material.dispose()
    }
  })
  planetMeshes = []

  if (!galaxyItems.value.length) return

  galaxyItems.value.forEach((item, index) => {
    const maxLikes = Math.max(...galaxyItems.value.map(i => i.likes || 1))
    const sizeRatio = (item.likes || 1) / maxLikes
    const size = 4 + sizeRatio * 10

    // Different shape for different types
    let geometry: THREE.BufferGeometry
    if (item.type === 'card') {
      geometry = new THREE.SphereGeometry(size, 32, 32)
    } else {
      geometry = new THREE.IcosahedronGeometry(size, 1)
    }

    const color = new THREE.Color(item.color)
    const material = new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 0.3 + sizeRatio * 0.3,
      metalness: 0.3,
      roughness: 0.7
    })

    const mesh = new THREE.Mesh(geometry, material)

    // Position
    const radius = 80 + Math.random() * 100
    const theta = (index / galaxyItems.value.length) * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)

    mesh.position.x = radius * Math.sin(phi) * Math.cos(theta)
    mesh.position.y = radius * Math.sin(phi) * Math.sin(theta)
    mesh.position.z = radius * Math.cos(phi)

    mesh.userData = { item, originalScale: mesh.scale.clone() }

    scene.add(mesh)
    planetMeshes.push(mesh)
  })
}

// Animation loop
const animate = () => {
  animationId = requestAnimationFrame(animate)
  
  controls.update()

  if (starField) {
    starField.rotation.y += 0.0001
  }

  planetMeshes.forEach((mesh, i) => {
    mesh.rotation.y += 0.003
    mesh.position.y += Math.sin(Date.now() * 0.001 + i) * 0.015
  })

  renderer.render(scene, camera)
}

// Mouse handlers
const onMouseMove = (event: MouseEvent) => {
  if (!containerRef.value) return

  const rect = containerRef.value.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)
  const intersects = raycaster.intersectObjects(planetMeshes)

  planetMeshes.forEach(mesh => {
    mesh.scale.copy(mesh.userData.originalScale)
  })

  if (intersects.length > 0) {
    const mesh = intersects[0].object as THREE.Mesh
    mesh.scale.multiplyScalar(1.3)
    hoveredItem.value = mesh.userData.item
    
    tooltipStyle.value = {
      left: `${event.clientX - (containerRef.value?.getBoundingClientRect().left || 0) + 15}px`,
      top: `${event.clientY - (containerRef.value?.getBoundingClientRect().top || 0) + 15}px`
    }
    
    renderer.domElement.style.cursor = 'pointer'
  } else {
    hoveredItem.value = null
    renderer.domElement.style.cursor = 'grab'
  }
}

const onClick = () => {
  if (hoveredItem.value) {
    selectedItem.value = hoveredItem.value
    detailVisible.value = true
  }
}

const onResize = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

const toggleAutoRotate = () => {
  autoRotate.value = !autoRotate.value
  controls.autoRotate = autoRotate.value
}

const resetCamera = () => {
  camera.position.set(0, 100, 300)
  controls.target.set(0, 0, 0)
  controls.update()
}

// Watch for data changes
watch(galaxyItems, () => {
  if (scene) {
    createPlanets()
  }
}, { deep: true })

onMounted(async () => {
  await fetchData()
  initScene()
  createPlanets()
  animate()
})

onUnmounted(() => {
  cancelAnimationFrame(animationId)
  
  renderer?.domElement.removeEventListener('mousemove', onMouseMove)
  renderer?.domElement.removeEventListener('click', onClick)
  window.removeEventListener('resize', onResize)

  planetMeshes.forEach(mesh => {
    mesh.geometry.dispose()
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(m => m.dispose())
    } else {
      mesh.material.dispose()
    }
  })
  
  renderer?.dispose()
  controls?.dispose()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.love-galaxy-page {
  min-height: calc(100vh - 120px);
}

// Header
.galaxy-header {
  position: relative;
  padding: 28px 34px;
  margin-bottom: 22px;
  background: linear-gradient(135deg, rgba($primary-color, 0.14) 0%, rgba($accent-color, 0.08) 55%, rgba(19, 17, 30, 0.92) 100%);
  border: 1px solid $glass-border;
  border-radius: 20px;
  overflow: hidden;

  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 20px;
  }

  .title-section {
    .main-title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: $font-serif;
      font-size: 30px;
      font-weight: 700;
      background: linear-gradient(95deg, $primary-light, $accent-color);
      background-clip: text;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin: 0 0 6px;

      .title-icon {
        font-size: 30px;
        -webkit-text-fill-color: initial;
      }
    }

    .subtitle {
      font-size: 14.5px;
      color: $text-secondary;
      margin: 0;
    }
  }

  .header-stats {
    display: flex;
    gap: 36px;
  }

  .header-stat {
    text-align: center;

    .value {
      display: block;
      font-family: $font-display-en;
      font-size: 30px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: $accent-color;
      line-height: 1.15;
    }

    .label {
      font-size: 12.5px;
      color: $text-secondary;
    }
  }

  .type-switcher {
    display: flex;
    gap: 10px;
    justify-content: flex-start;

    .switch-btn {
      padding: 8px 20px;
      border: 1px solid $glass-border;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.03);
      color: $text-secondary;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.24s ease;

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

// Galaxy container
.galaxy-container {
  position: relative;
  height: 580px;
  background: radial-gradient(ellipse at center, #141024 0%, #09080f 100%);
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid $glass-border;
  box-shadow: $shadow-lg;
}

// Loading
.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.8);
  z-index: 100;
  
  p {
    margin-top: 16px;
    color: rgba(255, 255, 255, 0.7);
    font-size: 14px;
  }
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 107, 157, 0.3);
  border-top-color: #ff6b9d;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// Tooltip
.item-tooltip {
  position: absolute;
  max-width: 280px;
  padding: 16px;
  background: rgba(20, 20, 30, 0.95);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  z-index: 50;
  pointer-events: none;

  .tooltip-type {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.5);
    margin-bottom: 6px;
  }

  .tooltip-title {
    margin: 0 0 10px;
    font-size: 14px;
    font-weight: 600;
    color: #fff;
  }

  .tooltip-meta {
    display: flex;
    gap: 16px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.5);

    span {
      display: flex;
      align-items: center;
      gap: 4px;
    }
  }
}

// Controls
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
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  color: #fff;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.2);
    transform: scale(1.05);
  }

  &.active {
    background: rgba(255, 107, 157, 0.3);
    border: 1px solid rgba(255, 107, 157, 0.5);
  }
}

// Transitions
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

// Detail Modal
.detail-content {
  text-align: center;

  .card-detail {
    padding: 40px;
    background: linear-gradient(135deg, var(--card-bg), rgba(255, 255, 255, 0.15));
    border-radius: 16px;
    margin-bottom: 20px;

    .card-message {
      font-size: 18px;
      line-height: 2;
      color: #fff;
      margin: 0 0 16px;
    }

    .card-signature {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.7);
      font-style: italic;
    }
  }

  .cocktail-image {
    width: 100%;
    max-height: 300px;
    object-fit: cover;
    border-radius: 12px;
    margin-bottom: 16px;
  }

  .cocktail-name {
    font-size: 24px;
    font-weight: 700;
    color: #fff;
    margin: 0 0 8px;
  }

  .cocktail-desc {
    color: rgba(255, 255, 255, 0.7);
    line-height: 1.8;
    margin: 0 0 16px;
  }

  .detail-stats {
    display: flex;
    justify-content: center;
    gap: 24px;
    color: rgba(255, 255, 255, 0.5);
    font-size: 13px;
  }
}
</style>
