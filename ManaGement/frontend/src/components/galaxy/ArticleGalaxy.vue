<template>
  <div class="article-galaxy" ref="containerRef">
    <!-- Loading State -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>加载星球中...</p>
    </div>
    
    <!-- Hover Tooltip -->
    <transition name="fade">
      <div 
        v-if="hoveredArticle" 
        class="article-tooltip"
        :style="tooltipStyle"
      >
        <div class="tooltip-header">
          <span class="category-dot" :style="{ background: hoveredArticle.color }"></span>
          <span class="category-name">{{ hoveredArticle.categoryName }}</span>
        </div>
        <h4 class="tooltip-title">{{ hoveredArticle.title }}</h4>
        <div class="tooltip-meta">
          <span><EyeOutlined /> {{ hoveredArticle.views || 0 }}</span>
          <span><LikeOutlined /> {{ hoveredArticle.likes || 0 }}</span>
        </div>
      </div>
    </transition>

    <!-- Controls Panel -->
    <div class="controls-panel">
      <button class="control-btn" @click="resetCamera" title="重置视角">🎯</button>
      <button class="control-btn" @click="toggleAutoRotate" :class="{ active: autoRotate }" title="自动旋转">🔄</button>
    </div>

    <!-- Stats Panel -->
    <div class="stats-panel">
      <div class="stat-item">
        <span class="stat-value">{{ articles.length }}</span>
        <span class="stat-label">星球总数</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EyeOutlined, LikeOutlined } from '@ant-design/icons-vue'

interface Article {
  id: number
  title: string
  categoryId: number
  categoryName: string
  views: number
  likes: number
  color?: string
}

const props = defineProps<{
  articles: Article[]
}>()

const emit = defineEmits<{
  (e: 'select', article: Article): void
}>()

// Refs
const containerRef = ref<HTMLElement>()
const loading = ref(true)
const autoRotate = ref(true)
const hoveredArticle = ref<Article | null>(null)
const tooltipStyle = ref<Record<string, string>>({})

// Three.js objects
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let raycaster: THREE.Raycaster
let mouse: THREE.Vector2
let animationId: number
let planetMeshes: THREE.Mesh[] = []
let starField: THREE.Points

// Category colors
const categoryColors: Record<number, string> = {
  1: '#ff6b9d',  // Pink
  2: '#4ecdc4',  // Teal
  3: '#ffe66d',  // Yellow
  4: '#95e1d3',  // Mint
  5: '#a29bfe',  // Purple
  6: '#fd79a8',  // Rose
  7: '#00cec9',  // Cyan
  8: '#fab1a0',  // Peach
}

const getCategoryColor = (categoryId: number): string => {
  return categoryColors[categoryId % 8 + 1] || '#ffffff'
}

// Initialize Three.js scene
const initScene = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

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
  renderer.setClearColor(0x0a0a0f, 1)
  containerRef.value.appendChild(renderer.domElement)

  // Controls
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.minDistance = 50
  controls.maxDistance = 500
  controls.autoRotate = autoRotate.value
  controls.autoRotateSpeed = 0.5

  // Raycaster for mouse interaction
  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()

  // Lights
  const ambientLight = new THREE.AmbientLight(0x404040, 0.5)
  scene.add(ambientLight)

  const pointLight = new THREE.PointLight(0xffffff, 1, 500)
  pointLight.position.set(0, 0, 0)
  scene.add(pointLight)

  // Create starfield background
  createStarfield()

  // Create central glow
  createCentralGlow()

  // Event listeners
  renderer.domElement.addEventListener('mousemove', onMouseMove)
  renderer.domElement.addEventListener('click', onClick)
  window.addEventListener('resize', onResize)

  loading.value = false
}

// Create starfield background
const createStarfield = () => {
  const starsGeometry = new THREE.BufferGeometry()
  const starCount = 5000
  const positions = new Float32Array(starCount * 3)
  const colors = new Float32Array(starCount * 3)

  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3
    // Spherical distribution
    const radius = 800 + Math.random() * 400
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    
    positions[i3] = radius * Math.sin(phi) * Math.cos(theta)
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
    positions[i3 + 2] = radius * Math.cos(phi)

    // Random colors (white to blue tint)
    const brightness = 0.5 + Math.random() * 0.5
    colors[i3] = brightness
    colors[i3 + 1] = brightness
    colors[i3 + 2] = brightness + Math.random() * 0.2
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

// Create central glow effect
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

  // Inner glow
  const innerGlowGeometry = new THREE.SphereGeometry(15, 32, 32)
  const innerGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xff6b9d,
    transparent: true,
    opacity: 0.3
  })
  const innerGlow = new THREE.Mesh(innerGlowGeometry, innerGlowMaterial)
  scene.add(innerGlow)
}

// Create planet meshes from articles
const createPlanets = () => {
  // Clear existing planets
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

  if (!props.articles.length) return

  props.articles.forEach((article, index) => {
    const color = getCategoryColor(article.categoryId)
    article.color = color

    // Size based on views (normalized)
    const maxViews = Math.max(...props.articles.map(a => a.views || 1))
    const sizeRatio = (article.views || 1) / maxViews
    const size = 3 + sizeRatio * 8

    // Create planet geometry
    const geometry = new THREE.SphereGeometry(size, 32, 32)
    
    // Create glowing material
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.3 + (article.likes || 0) / 100,
      metalness: 0.3,
      roughness: 0.7
    })

    const mesh = new THREE.Mesh(geometry, material)

    // Position in spherical coordinates
    const radius = 80 + Math.random() * 100
    const theta = (index / props.articles.length) * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)

    mesh.position.x = radius * Math.sin(phi) * Math.cos(theta)
    mesh.position.y = radius * Math.sin(phi) * Math.sin(theta)
    mesh.position.z = radius * Math.cos(phi)

    // Store article data
    mesh.userData = { article, originalScale: mesh.scale.clone() }

    scene.add(mesh)
    planetMeshes.push(mesh)
  })
}

// Animation loop
const animate = () => {
  animationId = requestAnimationFrame(animate)
  
  controls.update()

  // Rotate starfield slowly
  if (starField) {
    starField.rotation.y += 0.0001
  }

  // Subtle planet animation
  planetMeshes.forEach((mesh, i) => {
    mesh.rotation.y += 0.002
    mesh.position.y += Math.sin(Date.now() * 0.001 + i) * 0.01
  })

  renderer.render(scene, camera)
}

// Mouse move handler
const onMouseMove = (event: MouseEvent) => {
  if (!containerRef.value) return

  const rect = containerRef.value.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)
  const intersects = raycaster.intersectObjects(planetMeshes)

  // Reset all planets
  planetMeshes.forEach(mesh => {
    mesh.scale.copy(mesh.userData.originalScale)
  })

  if (intersects.length > 0) {
    const mesh = intersects[0].object as THREE.Mesh
    mesh.scale.multiplyScalar(1.3)
    hoveredArticle.value = mesh.userData.article
    
    // Position tooltip
    tooltipStyle.value = {
      left: `${event.clientX - (containerRef.value?.getBoundingClientRect().left || 0) + 15}px`,
      top: `${event.clientY - (containerRef.value?.getBoundingClientRect().top || 0) + 15}px`
    }
    
    renderer.domElement.style.cursor = 'pointer'
  } else {
    hoveredArticle.value = null
    renderer.domElement.style.cursor = 'grab'
  }
}

// Click handler
const onClick = () => {
  if (hoveredArticle.value) {
    emit('select', hoveredArticle.value)
  }
}

// Resize handler
const onResize = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

// Toggle auto rotate
const toggleAutoRotate = () => {
  autoRotate.value = !autoRotate.value
  controls.autoRotate = autoRotate.value
}

// Reset camera position
const resetCamera = () => {
  camera.position.set(0, 100, 300)
  controls.target.set(0, 0, 0)
  controls.update()
}

// Watch for article changes
watch(() => props.articles, () => {
  if (scene) {
    createPlanets()
  }
}, { deep: true })

// Lifecycle
onMounted(() => {
  initScene()
  createPlanets()
  animate()
})

onUnmounted(() => {
  cancelAnimationFrame(animationId)
  
  renderer?.domElement.removeEventListener('mousemove', onMouseMove)
  renderer?.domElement.removeEventListener('click', onClick)
  window.removeEventListener('resize', onResize)

  // Dispose Three.js objects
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
.article-galaxy {
  position: relative;
  width: 100%;
  height: 600px;
  background: radial-gradient(ellipse at center, #0a0a1a 0%, #050510 100%);
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

// Loading overlay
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
.article-tooltip {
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

  .tooltip-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .category-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .category-name {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.6);
  }

  .tooltip-title {
    margin: 0 0 12px;
    font-size: 14px;
    font-weight: 600;
    color: #fff;
    line-height: 1.4;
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

// Controls panel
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

// Stats panel
.stats-panel {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: flex;
  gap: 24px;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  z-index: 20;
}

.stat-item {
  text-align: center;

  .stat-value {
    display: block;
    font-size: 24px;
    font-weight: 700;
    color: #ff6b9d;
    text-shadow: 0 0 10px rgba(255, 107, 157, 0.5);
  }

  .stat-label {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.5);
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
</style>
