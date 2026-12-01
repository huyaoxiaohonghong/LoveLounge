<template>
  <div class="public-galaxy">
    <div class="galaxy-toolbar">
      <div class="filter-pills">
        <button
          type="button"
          class="pill-btn"
          :class="{ active: activeType === 'all' }"
          @click="activeType = 'all'"
        >
          全部星辰 <span>{{ loveCards.length + cocktails.length }}</span>
        </button>
        <button
          type="button"
          class="pill-btn"
          :class="{ active: activeType === 'card' }"
          @click="activeType = 'card'"
        >
          恋爱卡片 <span>{{ loveCards.length }}</span>
        </button>
        <button
          type="button"
          class="pill-btn"
          :class="{ active: activeType === 'cocktail' }"
          @click="activeType = 'cocktail'"
        >
          特调鸡尾酒 <span>{{ cocktails.length }}</span>
        </button>
      </div>

      <div class="galaxy-hint">
        <span class="coord-tag">RA 18h 36m · DEC +38° 47′</span>
        <span>拖拽旋转星河 · 悬停预览 · 点击星球展信</span>
      </div>
    </div>

    <div ref="containerRef" class="galaxy-stage">
      <!-- Stitch Top-Left Live Telemetry Pill -->
      <div v-if="!webglError && !loading" class="live-telemetry-pill">
        <span class="telemetry-dot"></span>
        <span>LIVE NODE TRACKING · {{ loveCards.length + cocktails.length }} CONSTELLATIONS</span>
      </div>

      <!-- Subtle corner framing ticks -->
      <span class="corner tl" aria-hidden="true"></span>
      <span class="corner tr" aria-hidden="true"></span>
      <span class="corner bl" aria-hidden="true"></span>
      <span class="corner br" aria-hidden="true"></span>

      <!-- Loading overlay -->
      <div v-if="loading" class="stage-overlay">
        <div class="orbit-loader"></div>
        <p>正在点亮星河观测台...</p>
      </div>

      <!-- WebGL fallback -->
      <div v-else-if="webglError" class="stage-overlay fallback">
        <p class="fallback-title">当前设备未启用 WebGL 3D 渲染</p>
        <p class="fallback-desc">你可以直接向下浏览完整的恋爱卡片墙与深夜微醺酒单</p>
      </div>

      <!-- Hover tooltip -->
      <transition name="fade">
        <div v-if="hoveredItem" class="planet-tooltip" :style="tooltipStyle">
          <div class="tooltip-badge">
            {{ hoveredItem.type === 'card' ? 'LOVE LETTER · 恋爱卡片' : 'SIGNATURE POUR · 特调' }}
          </div>
          <h4 class="tooltip-title">{{ hoveredItem.title }}</h4>
          <p class="tooltip-excerpt">{{ hoveredItem.excerpt }}</p>
          <div class="tooltip-meta">
            <span>
              <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.7" />
                <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7" />
              </svg>
              {{ hoveredItem.views }}
            </span>
            <span>
              <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                <path d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
              </svg>
              {{ hoveredItem.likes }}
            </span>
            <span class="tooltip-cta">展信细读 →</span>
          </div>
        </div>
      </transition>

      <!-- Floating controls -->
      <div v-if="!webglError" class="stage-controls">
        <button type="button" class="ctrl-btn" title="放大视角" @click="zoomCamera(0.84)">＋</button>
        <button type="button" class="ctrl-btn" title="缩小视角" @click="zoomCamera(1.18)">－</button>
        <button type="button" class="ctrl-btn" title="重置视角" @click="resetCamera">◎</button>
        <button
          type="button"
          class="ctrl-btn"
          :class="{ active: autoRotate }"
          title="切换自动旋转"
          @click="toggleAutoRotate"
        >
          ↻
        </button>
      </div>

      <!-- Bottom legend -->
      <div v-if="!webglError" class="stage-legend">
        <span class="legend-item">
          <i class="dot dot-card"></i> 柔光星体 · 恋爱卡片
        </span>
        <span class="legend-sep"></span>
        <span class="legend-item">
          <i class="dot dot-cocktail"></i> 晶格星体 · 特调鸡尾酒
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { PublicCocktailCreation, PublicLoveCard } from '@/api/portal'

interface GalaxyPlanet {
  id: number
  type: 'card' | 'cocktail'
  title: string
  excerpt: string
  color: string
  views: number
  likes: number
  card?: PublicLoveCard
  cocktail?: PublicCocktailCreation
}

const props = defineProps<{
  loveCards: PublicLoveCard[]
  cocktails: PublicCocktailCreation[]
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'select-card', card: PublicLoveCard): void
  (e: 'select-cocktail', cocktail: PublicCocktailCreation): void
}>()

const containerRef = ref<HTMLElement>()
const activeType = ref<'all' | 'card' | 'cocktail'>('all')
const autoRotate = ref(true)
const webglError = ref(false)
const hoveredItem = ref<GalaxyPlanet | null>(null)
const tooltipStyle = ref<Record<string, string>>({})

let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let raycaster: THREE.Raycaster | null = null
let mouse: THREE.Vector2 | null = null
let animationId = 0
let planetMeshes: THREE.Mesh[] = []
let starField: THREE.Points | null = null
let ringGroup: THREE.Group | null = null
let pointerDownPos = { x: 0, y: 0 }
let isPageVisible = true
let isStageInView = true
let stageObserver: IntersectionObserver | null = null

const planets = computed<GalaxyPlanet[]>(() => {
  const list: GalaxyPlanet[] = []

  if (activeType.value === 'all' || activeType.value === 'card') {
    props.loveCards.forEach((card) => {
      list.push({
        id: card.id,
        type: 'card',
        title: card.recipientName ? `致 ${card.recipientName}` : '致远方的你',
        excerpt: card.content.length > 44 ? `${card.content.slice(0, 44)}…` : card.content,
        color: card.backgroundColor || '#C95D74',
        views: card.viewCount,
        likes: card.likeCount,
        card
      })
    })
  }

  if (activeType.value === 'all' || activeType.value === 'cocktail') {
    props.cocktails.forEach((cocktail) => {
      const desc = cocktail.description || `${cocktail.baseName}特调配方`
      list.push({
        id: cocktail.id,
        type: 'cocktail',
        title: cocktail.name,
        excerpt: desc.length > 44 ? `${desc.slice(0, 44)}…` : desc,
        color: cocktail.baseColor && cocktail.baseColor !== '#FFFFFF' ? cocktail.baseColor : '#D8B27C',
        views: cocktail.viewCount,
        likes: cocktail.likeCount,
        cocktail
      })
    })
  }

  return list
})

function disposePlanets() {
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

function buildPlanets() {
  if (!scene) return
  disposePlanets()

  const list = planets.value
  if (!list.length) return

  const maxLikes = Math.max(...list.map((i) => i.likes || 1), 1)
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))

  list.forEach((item, index) => {
    const ratio = (item.likes || 1) / maxLikes
    const radiusSize = 6.5 + ratio * 7.5

    const geometry =
      item.type === 'card'
        ? new THREE.SphereGeometry(radiusSize, 32, 32)
        : new THREE.IcosahedronGeometry(radiusSize * 1.05, 1)

    const color = new THREE.Color(item.color)
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.34 + ratio * 0.32,
      metalness: item.type === 'cocktail' ? 0.5 : 0.18,
      roughness: item.type === 'cocktail' ? 0.32 : 0.52
    })

    const mesh = new THREE.Mesh(geometry, material)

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
      phase: index * 0.9,
      originalScale: mesh.scale.clone()
    }

    scene!.add(mesh)
    planetMeshes.push(mesh)
  })
}

function initScene() {
  if (!containerRef.value) return
  try {
    const width = containerRef.value.clientWidth || 960
    const height = containerRef.value.clientHeight || 520

    scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x090807, 0.00125)

    camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 2000)
    camera.position.set(0, 82, 268)

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x090807, 1)
    containerRef.value.appendChild(renderer.domElement)

    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.enableZoom = false
    controls.minDistance = 120
    controls.maxDistance = 440
    controls.autoRotate = autoRotate.value
    controls.autoRotateSpeed = 0.42

    raycaster = new THREE.Raycaster()
    mouse = new THREE.Vector2()

    // Nocturne Editorial Salon Lighting (Warm Champagne + Amber + Bordeaux)
    scene.add(new THREE.AmbientLight(0xd8b27c, 0.62))

    const champagneLight = new THREE.PointLight(0xd8b27c, 1.85, 680)
    champagneLight.position.set(0, 22, 0)
    scene.add(champagneLight)

    const amberLight = new THREE.PointLight(0xe88a58, 1.3, 620)
    amberLight.position.set(170, 95, 140)
    scene.add(amberLight)

    const bordeauxLight = new THREE.PointLight(0xc95d74, 1.05, 620)
    bordeauxLight.position.set(-165, -70, -120)
    scene.add(bordeauxLight)

    // Warm alabaster & champagne starfield
    const starCount = 2800
    const starsGeo = new THREE.BufferGeometry()
    const positions = new Float32Array(starCount * 3)
    const colors = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3
      const r = 500 + Math.random() * 540
      const t = Math.random() * Math.PI * 2
      const p = Math.acos(2 * Math.random() - 1)
      positions[i3] = r * Math.sin(p) * Math.cos(t)
      positions[i3 + 1] = r * Math.sin(p) * Math.sin(t)
      positions[i3 + 2] = r * Math.cos(p)

      const b = 0.52 + Math.random() * 0.48
      colors[i3] = b
      colors[i3 + 1] = b * 0.9
      colors[i3 + 2] = b * 0.78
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

    // Central luminous champagne core
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(12, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xd8b27c, transparent: true, opacity: 0.28 })
    )
    scene.add(core)

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(28, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0xc95d74,
        transparent: true,
        opacity: 0.08,
        side: THREE.BackSide
      })
    )
    scene.add(halo)

    // Champagne & bordeaux celestial astrolabe rings
    ringGroup = new THREE.Group()
    ;[104, 152, 186].forEach((r, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.3, r + 0.3, 128),
        new THREE.MeshBasicMaterial({
          color: idx === 1 ? 0xc95d74 : 0xd8b27c,
          transparent: true,
          opacity: idx === 2 ? 0.09 : 0.18,
          side: THREE.DoubleSide
        })
      )
      ring.rotation.x = Math.PI / 2 + (idx === 0 ? 0.24 : idx === 1 ? -0.18 : 0.08)
      ring.rotation.y = idx === 0 ? 0.16 : idx === 1 ? -0.26 : 0.34
      ringGroup!.add(ring)
    })
    scene.add(ringGroup)

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('mousemove', onMouseMove)
    renderer.domElement.addEventListener('click', onClick)
    window.addEventListener('resize', onResize)

    buildPlanets()
    animate()
  } catch (err) {
    console.warn('WebGL init failed:', err)
    webglError.value = true
  }
}

function startLoop() {
  if (animationId || !renderer) return
  animate()
}

function stopLoop() {
  if (!animationId) return
  cancelAnimationFrame(animationId)
  animationId = 0
}

function syncLoopState() {
  if (isPageVisible && isStageInView && !webglError.value) {
    startLoop()
  } else {
    stopLoop()
  }
}

function handleVisibilityChange() {
  isPageVisible = !document.hidden
  syncLoopState()
}

function animate() {
  if (!isPageVisible || !isStageInView) {
    animationId = 0
    return
  }
  animationId = requestAnimationFrame(animate)
  if (!scene || !camera || !renderer || !controls) return

  controls.update()
  const t = Date.now() * 0.001

  if (starField) {
    starField.rotation.y += 0.00016
  }
  if (ringGroup) {
    ringGroup.rotation.z += 0.00045
  }
  planetMeshes.forEach((mesh) => {
    mesh.rotation.y += 0.0036
    mesh.position.y = mesh.userData.baseY + Math.sin(t * 1.05 + mesh.userData.phase) * 3.0
  })

  renderer.render(scene, camera)
}

function onPointerDown(event: PointerEvent) {
  pointerDownPos = { x: event.clientX, y: event.clientY }
}

function pickPlanetAt(clientX: number, clientY: number): { mesh: THREE.Mesh; rect: DOMRect } | null {
  if (!containerRef.value || !raycaster || !mouse || !camera) return null
  const rect = containerRef.value.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null
  mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(mouse, camera)
  const hits = raycaster.intersectObjects(planetMeshes)
  if (hits.length === 0) return null
  return { mesh: hits[0].object as THREE.Mesh, rect }
}

function onMouseMove(event: MouseEvent) {
  if (!renderer) return
  const picked = pickPlanetAt(event.clientX, event.clientY)
  planetMeshes.forEach((mesh) => mesh.scale.copy(mesh.userData.originalScale))

  if (picked) {
    picked.mesh.scale.multiplyScalar(1.26)
    hoveredItem.value = picked.mesh.userData.item as GalaxyPlanet

    const left = Math.min(Math.max(event.clientX - picked.rect.left + 16, 12), picked.rect.width - 284)
    const top = Math.min(Math.max(event.clientY - picked.rect.top + 16, 12), picked.rect.height - 148)
    tooltipStyle.value = { left: `${left}px`, top: `${top}px` }
    renderer.domElement.style.cursor = 'pointer'
  } else {
    hoveredItem.value = null
    renderer.domElement.style.cursor = 'grab'
  }
}

function onClick(event: MouseEvent) {
  const dx = Math.abs(event.clientX - pointerDownPos.x)
  const dy = Math.abs(event.clientY - pointerDownPos.y)
  if (dx > 8 || dy > 8) return

  // Re-raycast directly on click so mobile touch taps work without prior hover
  const picked = pickPlanetAt(event.clientX, event.clientY)
  const target = (picked?.mesh.userData.item as GalaxyPlanet | undefined) || hoveredItem.value
  if (!target) return
  if (target.type === 'card' && target.card) {
    emit('select-card', target.card)
  } else if (target.type === 'cocktail' && target.cocktail) {
    emit('select-cocktail', target.cocktail)
  }
}

function onResize() {
  if (!containerRef.value || !camera || !renderer) return
  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

function toggleAutoRotate() {
  autoRotate.value = !autoRotate.value
  if (controls) controls.autoRotate = autoRotate.value
}

function resetCamera() {
  if (!camera || !controls) return
  camera.position.set(0, 82, 268)
  controls.target.set(0, 0, 0)
  controls.update()
}

function zoomCamera(factor: number) {
  if (!camera || !controls) return
  const dir = camera.position.clone().sub(controls.target)
  const nextLen = Math.min(440, Math.max(120, dir.length() * factor))
  dir.setLength(nextLen)
  camera.position.copy(controls.target).add(dir)
  controls.update()
}

watch(planets, () => {
  if (scene) buildPlanets()
})

onMounted(() => {
  initScene()
  document.addEventListener('visibilitychange', handleVisibilityChange)
  if (containerRef.value && typeof IntersectionObserver !== 'undefined') {
    stageObserver = new IntersectionObserver(
      (entries) => {
        isStageInView = Boolean(entries[0]?.isIntersecting)
        syncLoopState()
      },
      { threshold: 0.05 }
    )
    stageObserver.observe(containerRef.value)
  }
})

onUnmounted(() => {
  stopLoop()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  stageObserver?.disconnect()
  stageObserver = null
  if (renderer) {
    renderer.domElement.removeEventListener('pointerdown', onPointerDown)
    renderer.domElement.removeEventListener('mousemove', onMouseMove)
    renderer.domElement.removeEventListener('click', onClick)
  }
  window.removeEventListener('resize', onResize)
  disposePlanets()
  controls?.dispose()
  renderer?.dispose()
})
</script>

<style lang="scss" scoped>
$serif: 'Playfair Display', 'Noto Serif SC', 'Songti SC', Georgia, serif;
$mono: 'JetBrains Mono', 'SF Mono', ui-monospace, monospace;
$gold: #d8b27c;
$rose: #c95d74;
$canvas: #0c0b0a;
$surface: #141210;
$elevated: #1c1916;
$border: #27231e;
$ivory: #f4ede3;
$muted: #b3a89a;
$dim: #7a7066;

.public-galaxy {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.galaxy-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
}

.filter-pills {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 8px;
  background: $surface;
  border: 1px solid $border;
}

.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 14px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: $muted;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  span {
    font-family: $mono;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(216, 178, 124, 0.1);
    color: $gold;
  }

  &:hover {
    color: $ivory;
  }

  &.active {
    background: $gold;
    color: #120f0c;
    font-weight: 600;

    span {
      background: rgba(18, 15, 12, 0.16);
      color: #120f0c;
    }
  }
}

.galaxy-hint {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: $dim;

  .coord-tag {
    font-family: $mono;
    font-size: 11px;
    letter-spacing: 0.6px;
    color: rgba($gold, 0.82);
    padding-right: 12px;
    border-right: 1px solid $border;
  }
}

.galaxy-stage {
  position: relative;
  height: 520px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba($gold, 0.22);
  background: radial-gradient(ellipse at center, #161310 0%, #090807 100%);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.62);
}

.live-telemetry-pill {
  position: absolute;
  top: 16px;
  left: 18px;
  z-index: 12;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(12, 11, 10, 0.84);
  backdrop-filter: blur(10px);
  border: 1px solid $border;
  font-family: $mono;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: $ivory;

  .telemetry-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #34d399;
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.7);
  }
}

.corner {
  position: absolute;
  width: 14px;
  height: 14px;
  z-index: 11;
  pointer-events: none;
  border-color: rgba($gold, 0.42);
  border-style: solid;

  &.tl {
    top: 10px;
    left: 10px;
    border-width: 1px 0 0 1px;
  }
  &.tr {
    top: 10px;
    right: 10px;
    border-width: 1px 1px 0 0;
  }
  &.bl {
    bottom: 10px;
    left: 10px;
    border-width: 0 0 1px 1px;
  }
  &.br {
    bottom: 10px;
    right: 10px;
    border-width: 0 1px 1px 0;
  }
}

.stage-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: rgba(12, 11, 10, 0.88);
  z-index: 20;

  p {
    margin: 0;
    color: $muted;
    font-size: 13.5px;
  }

  &.fallback {
    .fallback-title {
      font-family: $serif;
      font-size: 19px;
      font-weight: 600;
      color: $ivory;
    }
    .fallback-desc {
      color: $dim;
    }
  }
}

.orbit-loader {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid rgba($gold, 0.18);
  border-top-color: $gold;
  border-right-color: $rose;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.planet-tooltip {
  position: absolute;
  width: 272px;
  padding: 15px 17px;
  border-radius: 10px;
  background: rgba(20, 18, 16, 0.96);
  backdrop-filter: blur(16px);
  border: 1px solid rgba($gold, 0.34);
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.65);
  pointer-events: none;
  z-index: 15;

  .tooltip-badge {
    font-family: $mono;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: $gold;
    margin-bottom: 6px;
  }

  .tooltip-title {
    margin: 0 0 6px;
    font-family: $serif;
    font-size: 15.5px;
    font-weight: 600;
    color: $ivory;
  }

  .tooltip-excerpt {
    margin: 0 0 12px;
    font-size: 12.5px;
    line-height: 1.65;
    color: $muted;
  }

  .tooltip-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-top: 10px;
    border-top: 1px solid $border;
    font-family: $mono;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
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

    .tooltip-cta {
      margin-left: auto;
      color: $gold;
      font-weight: 500;
    }
  }
}

.stage-controls {
  position: absolute;
  bottom: 18px;
  right: 18px;
  display: flex;
  flex-direction: row;
  gap: 6px;
  z-index: 10;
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
  cursor: pointer;
  transition: all 0.2s ease;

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
  left: 18px;
  bottom: 18px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 6px 14px;
  border-radius: 8px;
  background: rgba(12, 11, 10, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid $border;
  z-index: 10;

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    color: $ivory;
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
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .galaxy-stage {
    height: 410px;
  }

  .galaxy-hint .coord-tag {
    display: none;
  }

  .live-telemetry-pill {
    font-size: 9.5px;
    padding: 4px 10px;
  }
}
</style>
