import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  buildSemanticEdges,
  computeCelestialCoords,
  computeGalaxyLayout,
  cullProjectedLabels,
  hashStringToUnit,
  type CelestialCoords,
  type GalaxyEdge,
  type GalaxyEdgeType,
  type GalaxyLabelCandidate,
  type GalaxyLayoutMode,
  type GalaxyNodeInput,
  type GalaxyNodePosition,
  type ProjectedLabelBox
} from '@lovelounge/shared'

export interface GalaxySceneOptions {
  enableZoom: boolean
  initialMode?: GalaxyLayoutMode
  onHoverChange?: (node: GalaxyNodeInput | null) => void
  onSelectChange?: (node: GalaxyNodeInput | null) => void
  onCoordsChange?: (coords: CelestialCoords) => void
  onLabelsUpdate?: (labels: ProjectedLabelBox[]) => void
  onManualInteract?: () => void
}

export interface GalaxyFilterState {
  query: string
  visibleEdgeTypes: Set<GalaxyEdgeType>
}

interface NodeVisual {
  node: GalaxyNodeInput
  layout: GalaxyNodePosition
  group: THREE.Group
  coreMesh: THREE.Mesh
  coreMaterial: THREE.MeshStandardMaterial
  haloSprite: THREE.Sprite
  haloMaterial: THREE.SpriteMaterial
  ringMesh: THREE.Mesh
  ringMaterial: THREE.MeshBasicMaterial
  baseScale: number
  phase: number
  baseColor: THREE.Color
  morphStart: THREE.Vector3
  morphTarget: THREE.Vector3
  matched: boolean
}

interface EdgeVisual {
  edge: GalaxyEdge
  line: THREE.Line
  material: THREE.LineBasicMaterial
  positions: Float32Array
  photon?: {
    sprite: THREE.Sprite
    material: THREE.SpriteMaterial
    speed: number
    offset: number
  }
  p0: THREE.Vector3
  pCtrl: THREE.Vector3
  p2: THREE.Vector3
}

interface ShootingStar {
  line: THREE.Line
  material: THREE.LineBasicMaterial
  start: THREE.Vector3
  dir: THREE.Vector3
  age: number
  duration: number
}

const EDGE_SEGMENTS = 20
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 14, 38)
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0)

function createGlowTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const center = size / 2
  const grad = ctx.createRadialGradient(center, center, 1, center, center, center)
  grad.addColorStop(0, 'rgba(255, 250, 240, 1)')
  grad.addColorStop(0.22, 'rgba(255, 232, 198, 0.85)')
  grad.addColorStop(0.55, 'rgba(216, 178, 124, 0.28)')
  grad.addColorStop(1, 'rgba(12, 11, 10, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

function easeOutCubic(t: number): number {
  const inv = 1 - Math.max(0, Math.min(1, t))
  return 1 - inv * inv * inv
}

function parseHexColor(input: string | undefined, fallback: number): THREE.Color {
  if (input && /^#[0-9a-fA-F]{6}$/.test(input.trim())) {
    return new THREE.Color(input.trim())
  }
  return new THREE.Color(fallback)
}

function resolveNodeColor(node: GalaxyNodeInput): THREE.Color {
  if (node.kind === 'card') {
    const fallback = 0xc95d74
    const parsed = parseHexColor(node.colorHex, fallback)
    // Gently pull extreme hues toward Nocturne Velvet Rose & Champagne Gold palette
    return parsed.lerp(new THREE.Color(0xd8b27c), 0.25)
  }
  const cocktailFallback = 0xd8b27c
  return parseHexColor(node.colorHex, cocktailFallback).lerp(new THREE.Color(0xf4ede3), 0.12)
}

function edgeColorHex(type: GalaxyEdgeType): number {
  switch (type) {
    case 'pairing':
      return 0xd8b27c
    case 'spirit':
      return 0x6aa6c8
    case 'style':
    default:
      return 0xc95d74
  }
}

export class GalaxySceneController {
  private container: HTMLElement
  private options: GalaxySceneOptions
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer
  private controls: OrbitControls
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2(-9, -9)

  private glowTexture: THREE.CanvasTexture
  private starGroup = new THREE.Group()
  private edgeGroup = new THREE.Group()
  private orbitalGuideGroup = new THREE.Group()
  private fxGroup = new THREE.Group()

  private cardGeometry: THREE.OctahedronGeometry
  private cocktailGeometry: THREE.IcosahedronGeometry
  private ringGeometry: THREE.RingGeometry

  private focusHalo: THREE.Mesh
  private focusHaloMat: THREE.MeshBasicMaterial
  private rippleRing: THREE.Mesh
  private rippleMat: THREE.MeshBasicMaterial
  private rippleProgress = 1

  private deepDust: THREE.Points
  private spiralDust: THREE.Points

  private nodes: GalaxyNodeInput[] = []
  private edges: GalaxyEdge[] = []
  private mode: GalaxyLayoutMode = 'spiral'
  private filterQuery = ''
  private visibleEdgeTypes = new Set<GalaxyEdgeType>(['pairing', 'spirit', 'style'])

  private nodeVisuals = new Map<string, NodeVisual>()
  private clickableMeshes: THREE.Object3D[] = []
  private edgeVisuals: EdgeVisual[] = []
  private shootingStars: ShootingStar[] = []

  private selectedKey: string | null = null
  private hoveredKey: string | null = null

  private morphProgress = 1
  private morphDuration = 0.9

  private flyProgress = 1
  private flyDuration = 0.95
  private flyCamStart = new THREE.Vector3()
  private flyCamEnd = new THREE.Vector3()
  private flyTargetStart = new THREE.Vector3()
  private flyTargetEnd = new THREE.Vector3()

  private reducedMotion = false
  private isVisible = true
  private isTabActive = true
  private disposed = false
  private animId: number | null = null
  private lastFrameTime = performance.now()
  private elapsedTime = 0
  private nextMeteorDelay = 2.5
  private lastCoordsKey = ''
  private lastLabelsSignature = ''
  private labelTickCounter = 0
  private viewportWidth = 0
  private viewportHeight = 0
  private contextLost = false

  private tmpOffset = new THREE.Vector3()
  private tmpProj = new THREE.Vector3()
  private tmpHead = new THREE.Vector3()
  private tmpTail = new THREE.Vector3()

  private pointerDownPos = { x: 0, y: 0 }
  private resizeObserver: ResizeObserver | null = null
  private intersectionObserver: IntersectionObserver | null = null
  private onVisibilityBound: () => void
  private onContextLostBound: (e: Event) => void
  private onContextRestoredBound: () => void
  private onPointerMoveBound: (e: PointerEvent) => void
  private onPointerDownBound: (e: PointerEvent) => void
  private onClickBound: (e: MouseEvent) => void
  private onPointerLeaveBound: () => void

  constructor(container: HTMLElement, options: GalaxySceneOptions) {
    this.container = container
    this.options = options
    this.mode = options.initialMode ?? 'spiral'
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0c0b0a)
    this.scene.fog = new THREE.FogExp2(0x0c0b0a, 0.0085)

    const width = Math.max(container.clientWidth, 320)
    const height = Math.max(container.clientHeight, 320)
    this.viewportWidth = width
    this.viewportHeight = height

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 240)
    this.camera.position.copy(DEFAULT_CAMERA_POS)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    })
    this.renderer.setSize(width, height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    container.appendChild(this.renderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.055
    this.controls.enableZoom = options.enableZoom
    this.controls.enablePan = false
    this.controls.minDistance = 11
    this.controls.maxDistance = 72
    this.controls.autoRotate = !this.reducedMotion
    this.controls.autoRotateSpeed = 0.28

    this.controls.addEventListener('start', () => {
      // Cancel scripted fly-to and alert UI to pause Auto-Tour when user drags manually
      this.flyProgress = 1
      this.options.onManualInteract?.()
    })

    // Studio Nocturne 3-point atmospheric lighting
    this.scene.add(new THREE.AmbientLight(0x9a8f82, 0.7))
    const keyLight = new THREE.PointLight(0xd8b27c, 2.4, 140)
    keyLight.position.set(18, 24, 22)
    this.scene.add(keyLight)

    const rimLight = new THREE.PointLight(0xc95d74, 1.8, 120)
    rimLight.position.set(-24, -14, -18)
    this.scene.add(rimLight)

    const coolFill = new THREE.PointLight(0x6aa6c8, 1.1, 110)
    coolFill.position.set(0, -28, 16)
    this.scene.add(coolFill)

    this.glowTexture = createGlowTexture()
    this.cardGeometry = new THREE.OctahedronGeometry(0.46, 0)
    this.cocktailGeometry = new THREE.IcosahedronGeometry(0.49, 1)
    this.ringGeometry = new THREE.RingGeometry(0.66, 0.74, 32)

    this.focusHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf4ede3,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    })
    this.focusHalo = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.08, 48), this.focusHaloMat)
    this.focusHalo.visible = false
    this.fxGroup.add(this.focusHalo)

    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0xd8b27c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    })
    this.rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.86, 48), this.rippleMat)
    this.rippleRing.visible = false
    this.fxGroup.add(this.rippleRing)

    this.deepDust = this.createDeepDustField(420)
    this.spiralDust = this.createSpiralNebulaDust(260)

    this.scene.add(this.deepDust)
    this.scene.add(this.spiralDust)
    this.scene.add(this.orbitalGuideGroup)
    this.scene.add(this.edgeGroup)
    this.scene.add(this.starGroup)
    this.scene.add(this.fxGroup)

    this.onPointerMoveBound = this.handlePointerMove.bind(this)
    this.onPointerDownBound = this.handlePointerDown.bind(this)
    this.onClickBound = this.handleClick.bind(this)
    this.onPointerLeaveBound = this.handlePointerLeave.bind(this)
    this.onVisibilityBound = () => {
      this.isTabActive = !document.hidden
      if (this.isTabActive) {
        this.resumeLoop()
      } else {
        this.pauseLoop()
      }
    }
    this.onContextLostBound = (e: Event) => {
      e.preventDefault()
      this.contextLost = true
      this.pauseLoop()
    }
    this.onContextRestoredBound = () => {
      this.contextLost = false
      this.lastLabelsSignature = ''
      this.resumeLoop()
    }

    const dom = this.renderer.domElement
    dom.addEventListener('pointermove', this.onPointerMoveBound)
    dom.addEventListener('pointerdown', this.onPointerDownBound)
    dom.addEventListener('click', this.onClickBound)
    dom.addEventListener('pointerleave', this.onPointerLeaveBound)
    dom.addEventListener('webglcontextlost', this.onContextLostBound)
    dom.addEventListener('webglcontextrestored', this.onContextRestoredBound)
    document.addEventListener('visibilitychange', this.onVisibilityBound)

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(container)

    if ('IntersectionObserver' in window) {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries[0]?.isIntersecting ?? true
          if (this.isVisible) {
            this.resumeLoop()
          } else {
            this.pauseLoop()
          }
        },
        { threshold: 0.05 }
      )
      this.intersectionObserver.observe(container)
    }

    this.resumeLoop()
  }

  private createDeepDustField(count: number): THREE.Points {
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const palette = [
      new THREE.Color(0xf4ede3),
      new THREE.Color(0xd8b27c),
      new THREE.Color(0xc95d74),
      new THREE.Color(0x6aa6c8)
    ]

    for (let i = 0; i < count; i += 1) {
      const r = 34 + hashStringToUnit(`dust:r:${i}`) * 52
      const theta = hashStringToUnit(`dust:t:${i}`) * Math.PI * 2
      const phi = Math.acos(2 * hashStringToUnit(`dust:p:${i}`) - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)

      const color = palette[i % palette.length]
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.24,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true
    })

    return new THREE.Points(geo, mat)
  }

  private createSpiralNebulaDust(count: number): THREE.Points {
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const gold = new THREE.Color(0xd8b27c)
    const rose = new THREE.Color(0xc95d74)

    for (let i = 0; i < count; i += 1) {
      const arm = i % 3
      const radius = 3.5 + hashStringToUnit(`neb:r:${i}`) * 24
      const spread = (hashStringToUnit(`neb:s:${i}`) - 0.5) * 1.15
      const theta = arm * ((Math.PI * 2) / 3) + radius * 0.24 + spread
      const y = (hashStringToUnit(`neb:y:${i}`) - 0.5) * 3.4
      const tilt = 0.21
      const zRaw = Math.sin(theta) * radius
      positions[i * 3] = Math.cos(theta) * radius
      positions[i * 3 + 1] = y * Math.cos(tilt) - zRaw * Math.sin(tilt)
      positions[i * 3 + 2] = y * Math.sin(tilt) + zRaw * Math.cos(tilt)

      const c = i % 2 === 0 ? gold : rose
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })

    return new THREE.Points(geo, mat)
  }

  public setData(nodes: GalaxyNodeInput[]): void {
    this.nodes = [...nodes]
    this.edges = buildSemanticEdges(this.nodes)
    this.rebuildSceneObjects()
  }

  public setMode(nextMode: GalaxyLayoutMode): void {
    if (this.mode === nextMode) return
    this.mode = nextMode
    if (this.nodes.length === 0) return

    const layoutMap = computeGalaxyLayout(this.nodes, this.edges, this.mode)
    for (const [key, vis] of this.nodeVisuals.entries()) {
      const nextLayout = layoutMap[key]
      if (!nextLayout) continue
      vis.layout = nextLayout
      vis.morphStart.copy(vis.group.position)
      vis.morphTarget.set(
        nextLayout.position.x,
        nextLayout.position.y,
        nextLayout.position.z
      )
    }

    this.morphProgress = this.reducedMotion ? 1 : 0
    if (this.reducedMotion) {
      for (const vis of this.nodeVisuals.values()) {
        vis.group.position.copy(vis.morphTarget)
      }
      this.updateAllEdgeGeometries()
    }

    this.rebuildOrbitalGuides()
    this.updateNebulaVisibility()
  }

  public setFilter(filter: GalaxyFilterState): void {
    this.filterQuery = filter.query.trim().toLowerCase()
    this.visibleEdgeTypes = new Set(filter.visibleEdgeTypes)
    this.applyVisualHighlighting()
  }

  public focusNode(key: string | null): void {
    if (!key) {
      this.selectedKey = null
      this.focusHalo.visible = false
      this.options.onSelectChange?.(null)
      this.applyVisualHighlighting()
      return
    }

    const vis = this.nodeVisuals.get(key)
    if (!vis) return

    this.selectedKey = key
    this.focusHalo.visible = true
    this.rippleRing.visible = true
    this.rippleProgress = this.reducedMotion ? 1 : 0
    this.options.onSelectChange?.(vis.node)
    this.applyVisualHighlighting()

    // Smooth camera fly-to framing star cleanly on the center-left so docked card never obscures it
    const targetPos = vis.morphTarget.clone()
    const outward = targetPos.clone()
    if (outward.lengthSq() < 0.2) {
      outward.set(0.3, 0.25, 1)
    }
    outward.normalize()

    const distance = 15.5
    const upOffset = new THREE.Vector3(0, 3.2, 0)
    const camGoal = targetPos
      .clone()
      .addScaledVector(outward, distance)
      .add(upOffset)

    this.flyCamStart.copy(this.camera.position)
    this.flyCamEnd.copy(camGoal)
    this.flyTargetStart.copy(this.controls.target)
    this.flyTargetEnd.copy(targetPos)
    this.flyProgress = this.reducedMotion ? 1 : 0

    if (this.reducedMotion) {
      this.camera.position.copy(this.flyCamEnd)
      this.controls.target.copy(this.flyTargetEnd)
      this.controls.update()
    }
  }

  public resetCamera(): void {
    this.selectedKey = null
    this.focusHalo.visible = false
    this.options.onSelectChange?.(null)
    this.applyVisualHighlighting()

    this.flyCamStart.copy(this.camera.position)
    this.flyCamEnd.copy(DEFAULT_CAMERA_POS)
    this.flyTargetStart.copy(this.controls.target)
    this.flyTargetEnd.copy(DEFAULT_TARGET)
    this.flyProgress = this.reducedMotion ? 1 : 0

    if (this.reducedMotion) {
      this.camera.position.copy(DEFAULT_CAMERA_POS)
      this.controls.target.copy(DEFAULT_TARGET)
      this.controls.update()
    }
  }

  public setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled && !this.reducedMotion
  }

  private updateNebulaVisibility(): void {
    const spiralMat = this.spiralDust.material as THREE.PointsMaterial
    spiralMat.opacity = this.mode === 'spiral' ? 0.44 : 0.14
  }

  private clearGroup(group: THREE.Group, disposeGeometries: boolean): void {
    while (group.children.length > 0) {
      const child = group.children[0]
      group.remove(child)
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (disposeGeometries && mesh.geometry) {
          mesh.geometry.dispose()
        }
        const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose())
        } else if (mat) {
          mat.dispose()
        }
      })
    }
  }

  private rebuildOrbitalGuides(): void {
    this.clearGroup(this.orbitalGuideGroup, true)
    if (this.mode !== 'orbital' || this.nodes.length === 0) return

    const cocktails = this.nodes.filter((n) => n.kind === 'cocktail')
    const spiritKeys = Array.from(
      new Set(cocktails.map((c) => c.groupKey || 'signature'))
    ).sort((a, b) => a.localeCompare(b))

    const addOrbitRing = (radius: number, tilt: number, colorHex: number, opacity: number) => {
      const segments = 96
      const pts: THREE.Vector3[] = []
      for (let i = 0; i <= segments; i += 1) {
        const a = (i / segments) * Math.PI * 2
        const x = Math.cos(a) * radius
        const zRaw = Math.sin(a) * radius
        pts.push(new THREE.Vector3(x, -zRaw * Math.sin(tilt), zRaw * Math.cos(tilt)))
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts)
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity
      })
      this.orbitalGuideGroup.add(new THREE.Line(geo, mat))
    }

    spiritKeys.forEach((key, idx) => {
      const matching = cocktails.find((c) => (c.groupKey || 'signature') === key)
      const abv = matching?.alcoholContent ?? 18
      const tilt = ((idx % 2 === 0 ? 1 : -1) * (6 + Math.min(18, abv * 0.45)) * Math.PI) / 180
      addOrbitRing(8.2 + idx * 4.2, tilt, 0xd8b27c, 0.16)
    })

    const outerRadius = 9.5 + Math.max(1, spiritKeys.length) * 4.2
    addOrbitRing(outerRadius, -0.16, 0xc95d74, 0.18)
  }

  private rebuildSceneObjects(): void {
    // Clear previous node visuals (keep shared geometries)
    for (const vis of this.nodeVisuals.values()) {
      this.starGroup.remove(vis.group)
      vis.coreMaterial.dispose()
      vis.haloMaterial.dispose()
      vis.ringMaterial.dispose()
    }
    this.nodeVisuals.clear()
    this.clickableMeshes = []

    this.clearGroup(this.edgeGroup, true)
    this.edgeVisuals = []

    const layoutMap = computeGalaxyLayout(this.nodes, this.edges, this.mode)

    for (const node of this.nodes) {
      const layout = layoutMap[node.key]
      if (!layout) continue

      const baseColor = resolveNodeColor(node)
      const baseScale = 0.72 + (layout.resonance - 0.55) * 0.52

      const group = new THREE.Group()
      group.position.set(layout.position.x, layout.position.y, layout.position.z)

      const coreGeo = node.kind === 'card' ? this.cardGeometry : this.cocktailGeometry
      const coreMaterial = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.38,
        transparent: true,
        opacity: 1
      })
      const coreMesh = new THREE.Mesh(coreGeo, coreMaterial)
      coreMesh.scale.setScalar(baseScale)
      coreMesh.userData = { nodeKey: node.key }
      group.add(coreMesh)

      const haloMaterial = new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: baseColor,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
      const haloSprite = new THREE.Sprite(haloMaterial)
      haloSprite.scale.setScalar(baseScale * 3.1)
      group.add(haloSprite)

      const ringMaterial = new THREE.MeshBasicMaterial({
        color: node.kind === 'card' ? 0xc95d74 : 0xd8b27c,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      })
      const ringMesh = new THREE.Mesh(this.ringGeometry, ringMaterial)
      ringMesh.scale.setScalar(baseScale * 1.15)
      ringMesh.rotation.x = Math.PI * (0.36 + hashStringToUnit(`${node.key}:rx`) * 0.25)
      ringMesh.rotation.y = hashStringToUnit(`${node.key}:ry`) * Math.PI
      group.add(ringMesh)

      this.starGroup.add(group)
      this.clickableMeshes.push(coreMesh)

      this.nodeVisuals.set(node.key, {
        node,
        layout,
        group,
        coreMesh,
        coreMaterial,
        haloSprite,
        haloMaterial,
        ringMesh,
        ringMaterial,
        baseScale,
        phase: hashStringToUnit(`${node.key}:ph`) * Math.PI * 2,
        baseColor,
        morphStart: group.position.clone(),
        morphTarget: group.position.clone(),
        matched: true
      })
    }

    // Build curved filaments + animated photon beads on pairing bonds
    let photonCount = 0
    for (const edge of this.edges) {
      const a = this.nodeVisuals.get(edge.source)
      const b = this.nodeVisuals.get(edge.target)
      if (!a || !b) continue

      const positions = new Float32Array((EDGE_SEGMENTS + 1) * 3)
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

      const material = new THREE.LineBasicMaterial({
        color: edgeColorHex(edge.type),
        transparent: true,
        opacity: edge.type === 'pairing' ? 0.65 : edge.type === 'spirit' ? 0.34 : 0.26
      })
      const line = new THREE.Line(geo, material)
      this.edgeGroup.add(line)

      let photon: EdgeVisual['photon']
      if (edge.type === 'pairing' && photonCount < 24) {
        const photonMat = new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xf4ede3,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
        const sprite = new THREE.Sprite(photonMat)
        sprite.scale.setScalar(0.55)
        this.edgeGroup.add(sprite)
        photon = {
          sprite,
          material: photonMat,
          speed: 0.28 + hashStringToUnit(edge.id) * 0.18,
          offset: hashStringToUnit(`${edge.id}:off`)
        }
        photonCount += 1
      }

      const ev: EdgeVisual = {
        edge,
        line,
        material,
        positions,
        photon,
        p0: new THREE.Vector3(),
        pCtrl: new THREE.Vector3(),
        p2: new THREE.Vector3()
      }
      this.updateEdgeGeometry(ev)
      this.edgeVisuals.push(ev)
    }

    if (this.selectedKey && !this.nodeVisuals.has(this.selectedKey)) {
      this.selectedKey = null
      this.focusHalo.visible = false
      this.options.onSelectChange?.(null)
    }

    this.rebuildOrbitalGuides()
    this.updateNebulaVisibility()
    this.applyVisualHighlighting()
  }

  private updateEdgeGeometry(ev: EdgeVisual): void {
    const a = this.nodeVisuals.get(ev.edge.source)
    const b = this.nodeVisuals.get(ev.edge.target)
    if (!a || !b) return

    ev.p0.copy(a.group.position)
    ev.p2.copy(b.group.position)
    ev.pCtrl.copy(ev.p0).add(ev.p2).multiplyScalar(0.5)

    // Bow curve subtly outward along perpendicular/radial lift
    const dist = ev.p0.distanceTo(ev.p2)
    const arcLift = Math.min(2.6, Math.max(0.35, dist * 0.14))
    ev.pCtrl.y += ev.edge.type === 'pairing' ? arcLift : -arcLift * 0.55

    for (let i = 0; i <= EDGE_SEGMENTS; i += 1) {
      const t = i / EDGE_SEGMENTS
      const inv = 1 - t
      const x = inv * inv * ev.p0.x + 2 * inv * t * ev.pCtrl.x + t * t * ev.p2.x
      const y = inv * inv * ev.p0.y + 2 * inv * t * ev.pCtrl.y + t * t * ev.p2.y
      const z = inv * inv * ev.p0.z + 2 * inv * t * ev.pCtrl.z + t * t * ev.p2.z
      ev.positions[i * 3] = x
      ev.positions[i * 3 + 1] = y
      ev.positions[i * 3 + 2] = z
    }

    const posAttr = ev.line.geometry.getAttribute('position') as THREE.BufferAttribute
    posAttr.needsUpdate = true
  }

  private updateAllEdgeGeometries(): void {
    for (const ev of this.edgeVisuals) {
      this.updateEdgeGeometry(ev)
    }
  }

  private applyVisualHighlighting(): void {
    this.lastLabelsSignature = ''
    const q = this.filterQuery
    const focusKey = this.selectedKey || this.hoveredKey
    const connectedKeys = new Set<string>()
    if (focusKey) {
      connectedKeys.add(focusKey)
      for (const ev of this.edgeVisuals) {
        if (!this.visibleEdgeTypes.has(ev.edge.type)) continue
        if (ev.edge.source === focusKey) connectedKeys.add(ev.edge.target)
        if (ev.edge.target === focusKey) connectedKeys.add(ev.edge.source)
      }
    }

    for (const vis of this.nodeVisuals.values()) {
      const haystack = `${vis.node.title} ${vis.node.subtitle} ${vis.node.groupKey ?? ''} ${vis.node.styleTag ?? ''}`.toLowerCase()
      const matched = q === '' || haystack.includes(q)
      vis.matched = matched

      const isFocused = vis.node.key === this.selectedKey || vis.node.key === this.hoveredKey
      const isNeighbor = focusKey ? connectedKeys.has(vis.node.key) : true

      let targetOpacity = 1
      if (!matched) {
        targetOpacity = 0.2
      } else if (focusKey && !isNeighbor) {
        targetOpacity = 0.34
      }

      vis.coreMaterial.opacity = targetOpacity
      vis.haloMaterial.opacity = isFocused ? 0.92 : targetOpacity * 0.52
      vis.ringMaterial.opacity = isFocused ? 0.85 : targetOpacity * 0.3
      vis.coreMaterial.emissiveIntensity = isFocused ? 1.25 : matched ? 0.72 : 0.25
    }

    for (const ev of this.edgeVisuals) {
      const typeVisible = this.visibleEdgeTypes.has(ev.edge.type)
      const aMatched = this.nodeVisuals.get(ev.edge.source)?.matched ?? true
      const bMatched = this.nodeVisuals.get(ev.edge.target)?.matched ?? true
      const touchesFocus =
        !focusKey || ev.edge.source === focusKey || ev.edge.target === focusKey

      ev.line.visible = typeVisible && (aMatched || bMatched)
      const baseOpacity =
        ev.edge.type === 'pairing' ? 0.68 : ev.edge.type === 'spirit' ? 0.36 : 0.28

      if (focusKey) {
        ev.material.opacity = touchesFocus ? Math.min(0.95, baseOpacity + 0.32) : 0.08
      } else if (q !== '') {
        ev.material.opacity = aMatched && bMatched ? baseOpacity : 0.1
      } else {
        ev.material.opacity = baseOpacity
      }

      if (ev.photon) {
        ev.photon.sprite.visible = ev.line.visible && (!focusKey || touchesFocus)
      }
    }
  }

  private spawnShootingStar(): void {
    const start = new THREE.Vector3(
      (Math.random() - 0.5) * 60,
      18 + Math.random() * 18,
      -26 - Math.random() * 24
    )
    const dir = new THREE.Vector3(
      (Math.random() - 0.5) * 1.4,
      -0.6 - Math.random() * 0.5,
      (Math.random() - 0.5) * 0.6
    ).normalize()

    const pts = [start.clone(), start.clone().addScaledVector(dir, -4.5)]
    const geo = new THREE.BufferGeometry().setFromPoints(pts)
    const material = new THREE.LineBasicMaterial({
      color: 0xf4ede3,
      transparent: true,
      opacity: 0.7
    })
    const line = new THREE.Line(geo, material)
    this.fxGroup.add(line)

    this.shootingStars.push({
      line,
      material,
      start,
      dir,
      age: 0,
      duration: 1.15
    })
  }

  private updateShootingStars(dt: number): void {
    if (this.reducedMotion) return
    this.nextMeteorDelay -= dt
    if (this.nextMeteorDelay <= 0 && this.shootingStars.length < 2) {
      this.spawnShootingStar()
      this.nextMeteorDelay = 3.8 + Math.random() * 4.5
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i -= 1) {
      const m = this.shootingStars[i]
      m.age += dt
      const progress = m.age / m.duration
      if (progress >= 1) {
        this.fxGroup.remove(m.line)
        m.line.geometry.dispose()
        m.material.dispose()
        this.shootingStars.splice(i, 1)
        continue
      }

      const travel = progress * 36
      this.tmpHead.copy(m.start).addScaledVector(m.dir, travel)
      this.tmpTail.copy(this.tmpHead).addScaledVector(m.dir, -5.2)
      const attr = m.line.geometry.getAttribute('position') as THREE.BufferAttribute
      attr.setXYZ(0, this.tmpHead.x, this.tmpHead.y, this.tmpHead.z)
      attr.setXYZ(1, this.tmpTail.x, this.tmpTail.y, this.tmpTail.z)
      attr.needsUpdate = true
      m.material.opacity = Math.sin(progress * Math.PI) * 0.72
    }
  }

  private emitTelemetryAndLabels(): void {
    this.tmpOffset.copy(this.camera.position).sub(this.controls.target)
    const radius = Math.max(0.001, this.tmpOffset.length())
    const azimuth = Math.atan2(this.tmpOffset.x, this.tmpOffset.z)
    const elevation = Math.asin(Math.max(-1, Math.min(1, this.tmpOffset.y / radius)))
    const coords = computeCelestialCoords(azimuth, elevation)
    const coordsKey = `${coords.ra}|${coords.dec}`
    if (coordsKey !== this.lastCoordsKey) {
      this.lastCoordsKey = coordsKey
      this.options.onCoordsChange?.(coords)
    }

    this.labelTickCounter += 1
    if (this.labelTickCounter % 2 !== 0) return

    const width = this.viewportWidth
    const height = this.viewportHeight
    if (width <= 0 || height <= 0) return

    const candidates: GalaxyLabelCandidate[] = []
    for (const vis of this.nodeVisuals.values()) {
      vis.group.getWorldPosition(this.tmpProj)
      this.tmpProj.project(this.camera)
      if (this.tmpProj.z < -1 || this.tmpProj.z > 1) continue
      const sx = (this.tmpProj.x * 0.5 + 0.5) * width
      const sy = (-this.tmpProj.y * 0.5 + 0.5) * height
      candidates.push({
        key: vis.node.key,
        title: vis.node.title,
        kind: vis.node.kind,
        x: sx,
        y: sy,
        resonance: vis.layout.resonance,
        selected: vis.node.key === this.selectedKey,
        hovered: vis.node.key === this.hoveredKey,
        matched: this.filterQuery !== '' && vis.matched
      })
    }

    const maxLabels = width < 640 ? 6 : 11
    const labels = cullProjectedLabels(candidates, width, height, maxLabels)
    const sig = labels.map((l) => `${l.key}:${l.x}:${l.y}`).join('|')
    if (sig !== this.lastLabelsSignature) {
      this.lastLabelsSignature = sig
      this.options.onLabelsUpdate?.(labels)
    }
  }

  private pauseLoop(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId)
      this.animId = null
    }
  }

  private resumeLoop(): void {
    if (this.disposed || this.contextLost || !this.isVisible || !this.isTabActive) return
    if (this.animId !== null) return
    this.lastFrameTime = performance.now()
    this.startLoop()
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed || this.contextLost || !this.isVisible || !this.isTabActive) {
        this.animId = null
        return
      }
      this.animId = requestAnimationFrame(tick)

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000))
      this.lastFrameTime = now
      this.elapsedTime += dt

      // Morph nodes smoothly between topologies
      if (this.morphProgress < 1) {
        this.morphProgress = Math.min(1, this.morphProgress + dt / this.morphDuration)
        const eased = easeOutCubic(this.morphProgress)
        for (const vis of this.nodeVisuals.values()) {
          vis.group.position.lerpVectors(vis.morphStart, vis.morphTarget, eased)
        }
        this.updateAllEdgeGeometries()
      }

      // Smooth camera fly-to
      if (this.flyProgress < 1) {
        this.flyProgress = Math.min(1, this.flyProgress + dt / this.flyDuration)
        const eased = easeOutCubic(this.flyProgress)
        this.camera.position.lerpVectors(this.flyCamStart, this.flyCamEnd, eased)
        this.controls.target.lerpVectors(this.flyTargetStart, this.flyTargetEnd, eased)
      }

      // Animate star shimmer, photon beads, spotlight & ripple
      if (!this.reducedMotion) {
        this.deepDust.rotation.y += dt * 0.014
        this.spiralDust.rotation.y += dt * 0.022

        for (const vis of this.nodeVisuals.values()) {
          const pulse = 1 + Math.sin(this.elapsedTime * 1.9 + vis.phase) * 0.075
          const hoverBoost =
            vis.node.key === this.selectedKey
              ? 1.38
              : vis.node.key === this.hoveredKey
                ? 1.25
                : 1
          vis.coreMesh.scale.setScalar(vis.baseScale * pulse * hoverBoost)
          vis.coreMesh.rotation.y += dt * 0.42
          vis.ringMesh.rotation.z += dt * 0.25
          vis.haloSprite.scale.setScalar(vis.baseScale * 3.1 * pulse * hoverBoost)
        }

        for (const ev of this.edgeVisuals) {
          if (!ev.photon || !ev.photon.sprite.visible) continue
          const raw = (this.elapsedTime * ev.photon.speed + ev.photon.offset) % 1
          const inv = 1 - raw
          ev.photon.sprite.position.set(
            inv * inv * ev.p0.x + 2 * inv * raw * ev.pCtrl.x + raw * raw * ev.p2.x,
            inv * inv * ev.p0.y + 2 * inv * raw * ev.pCtrl.y + raw * raw * ev.p2.y,
            inv * inv * ev.p0.z + 2 * inv * raw * ev.pCtrl.z + raw * raw * ev.p2.z
          )
        }

        this.updateShootingStars(dt)
      }

      if (this.selectedKey) {
        const focused = this.nodeVisuals.get(this.selectedKey)
        if (focused) {
          this.focusHalo.position.copy(focused.group.position)
          this.focusHalo.quaternion.copy(this.camera.quaternion)
          const haloPulse = 1 + Math.sin(this.elapsedTime * 3.4) * 0.1
          this.focusHalo.scale.setScalar(focused.baseScale * 1.45 * haloPulse)

          if (this.rippleProgress < 1) {
            this.rippleProgress = Math.min(1, this.rippleProgress + dt * 1.15)
            this.rippleRing.position.copy(focused.group.position)
            this.rippleRing.quaternion.copy(this.camera.quaternion)
            this.rippleRing.scale.setScalar(1 + this.rippleProgress * 4.2)
            this.rippleMat.opacity = (1 - this.rippleProgress) * 0.78
            if (this.rippleProgress >= 1) {
              this.rippleRing.visible = false
            }
          }
        }
      }

      this.controls.update()
      this.renderer.render(this.scene, this.camera)
      this.emitTelemetryAndLabels()
    }

    this.animId = requestAnimationFrame(tick)
  }

  private pickNodeAtClientPoint(clientX: number, clientY: number): NodeVisual | null {
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObjects(this.clickableMeshes, false)
    const hitKey = hits[0]?.object?.userData?.nodeKey as string | undefined
    return hitKey ? (this.nodeVisuals.get(hitKey) ?? null) : null
  }

  private handlePointerMove(e: PointerEvent): void {
    const hit = this.pickNodeAtClientPoint(e.clientX, e.clientY)
    const nextHover = hit?.node.key ?? null
    this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab'
    if (nextHover !== this.hoveredKey) {
      this.hoveredKey = nextHover
      this.options.onHoverChange?.(hit?.node ?? null)
      this.applyVisualHighlighting()
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    this.pointerDownPos = { x: e.clientX, y: e.clientY }
  }

  private handleClick(e: MouseEvent): void {
    const dx = e.clientX - this.pointerDownPos.x
    const dy = e.clientY - this.pointerDownPos.y
    if (dx * dx + dy * dy > 36) return

    const hit = this.pickNodeAtClientPoint(e.clientX, e.clientY)
    if (hit) {
      this.options.onManualInteract?.()
      this.focusNode(hit.node.key)
    }
  }

  private handlePointerLeave(): void {
    if (this.hoveredKey !== null) {
      this.hoveredKey = null
      this.options.onHoverChange?.(null)
      this.applyVisualHighlighting()
    }
  }

  private handleResize(): void {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (width <= 0 || height <= 0) return
    this.viewportWidth = width
    this.viewportHeight = height
    this.lastLabelsSignature = ''
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  public dispose(): void {
    this.disposed = true
    this.pauseLoop()

    const dom = this.renderer.domElement
    dom.removeEventListener('pointermove', this.onPointerMoveBound)
    dom.removeEventListener('pointerdown', this.onPointerDownBound)
    dom.removeEventListener('click', this.onClickBound)
    dom.removeEventListener('pointerleave', this.onPointerLeaveBound)
    dom.removeEventListener('webglcontextlost', this.onContextLostBound)
    dom.removeEventListener('webglcontextrestored', this.onContextRestoredBound)
    document.removeEventListener('visibilitychange', this.onVisibilityBound)

    this.resizeObserver?.disconnect()
    this.intersectionObserver?.disconnect()

    for (const vis of this.nodeVisuals.values()) {
      vis.coreMaterial.dispose()
      vis.haloMaterial.dispose()
      vis.ringMaterial.dispose()
    }
    this.nodeVisuals.clear()

    this.clearGroup(this.edgeGroup, true)
    this.clearGroup(this.orbitalGuideGroup, true)
    this.clearGroup(this.fxGroup, true)

    this.cardGeometry.dispose()
    this.cocktailGeometry.dispose()
    this.ringGeometry.dispose()
    this.glowTexture.dispose()

    this.deepDust.geometry.dispose()
    ;(this.deepDust.material as THREE.Material).dispose()
    this.spiralDust.geometry.dispose()
    ;(this.spiralDust.material as THREE.Material).dispose()

    this.controls.dispose()
    this.renderer.dispose()
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom)
    }
  }
}
