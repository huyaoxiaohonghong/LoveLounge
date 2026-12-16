import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type ComputedRef,
  type Ref,
  type WatchSource
} from 'vue'
import type {
  CelestialCoords,
  GalaxyEdgeType,
  GalaxyLayoutMode,
  GalaxyNodeInput,
  ProjectedLabelBox
} from '@lovelounge/shared'
import { GalaxySceneController } from './galaxyScene'

export interface GalaxyLayoutModeMeta {
  key: GalaxyLayoutMode
  label: string
  badge: string
}

export interface GalaxyEdgeFilterMeta {
  key: GalaxyEdgeType
  label: string
  shortLabel: string
}

export const GALAXY_LAYOUT_MODES: GalaxyLayoutModeMeta[] = [
  { key: 'spiral', label: '旋臂星系', badge: 'LOG SPIRAL' },
  { key: 'constellation', label: '语义星座', badge: '3D GRAPH' },
  { key: 'orbital', label: '烈酒行星仪', badge: 'ORRERY' },
  { key: 'helix', label: '时光双螺旋', badge: 'DNA HELIX' }
]

export const GALAXY_EDGE_FILTERS: GalaxyEdgeFilterMeta[] = [
  { key: 'pairing', label: '心动配对', shortLabel: '配对' },
  { key: 'spirit', label: '同源基酒', shortLabel: '基酒' },
  { key: 'style', label: '意境风格', shortLabel: '风格' }
]

export interface UseGalaxyObservatoryOptions {
  containerRef: Ref<HTMLElement | null | undefined>
  nodes: ComputedRef<GalaxyNodeInput[]>
  dataWatchSource?: WatchSource<unknown>
  enableZoom?: boolean
  autoInitOnMount?: boolean
  tourIntervalMs?: number
  initialMode?: GalaxyLayoutMode
  onInitError?: (error: unknown) => void
}

/**
 * Shared Vue 3 composable managing 3D Love Galaxy scene lifecycle, topology switching,
 * semantic edge filters, search culling, celestial telemetry, and guided auto-tour.
 */
export function useGalaxyObservatory(options: UseGalaxyObservatoryOptions) {
  const {
    containerRef,
    nodes,
    dataWatchSource,
    enableZoom = false,
    autoInitOnMount = true,
    tourIntervalMs = 5200,
    initialMode = 'spiral',
    onInitError
  } = options

  const activeMode = ref<GalaxyLayoutMode>(initialMode)
  const searchQuery = ref('')
  const enabledEdges = ref<Set<GalaxyEdgeType>>(new Set(['pairing', 'spirit', 'style']))
  const autoRotate = ref(true)
  const autoTour = ref(false)
  const hoveredNode = ref<GalaxyNodeInput | null>(null)
  const selectedNode = ref<GalaxyNodeInput | null>(null)
  const coords = ref<CelestialCoords>({ ra: '18h 36m', dec: '+38°47′' })
  const projectedLabels = ref<ProjectedLabelBox[]>([])
  const sceneFailed = ref(false)

  const currentModeMeta = computed(
    () => GALAXY_LAYOUT_MODES.find((m) => m.key === activeMode.value) ?? GALAXY_LAYOUT_MODES[0]
  )

  let controller: GalaxySceneController | null = null
  let tourTimer: number | null = null
  let tourIndex = 0
  let isUnmounted = false

  function stopTour() {
    if (tourTimer !== null) {
      window.clearInterval(tourTimer)
      tourTimer = null
    }
    autoTour.value = false
  }

  function stepTour() {
    const list = nodes.value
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
    if (nodes.value.length === 0) return
    autoTour.value = true
    stepTour()
    tourTimer = window.setInterval(stepTour, tourIntervalMs)
  }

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

  function warpSerendipity() {
    stopTour()
    const list = nodes.value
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

  function disposeScene() {
    controller?.dispose()
    controller = null
  }

  function initScene() {
    if (isUnmounted || !containerRef.value) return
    disposeScene()
    try {
      controller = new GalaxySceneController(containerRef.value, {
        enableZoom,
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
      controller.setData(nodes.value)
      sceneFailed.value = false
    } catch (err) {
      sceneFailed.value = true
      onInitError?.(err)
    }
  }

  watch(searchQuery, (q) => {
    controller?.setFilter({
      query: q,
      visibleEdgeTypes: enabledEdges.value
    })
  })

  watch(
    dataWatchSource ?? nodes,
    () => {
      controller?.setData(nodes.value)
    },
    { flush: 'post' }
  )

  onMounted(() => {
    if (autoInitOnMount) {
      initScene()
    }
  })

  onUnmounted(() => {
    isUnmounted = true
    stopTour()
    disposeScene()
  })

  return {
    activeMode,
    searchQuery,
    enabledEdges,
    autoRotate,
    autoTour,
    hoveredNode,
    selectedNode,
    coords,
    projectedLabels,
    sceneFailed,
    currentModeMeta,
    initScene,
    disposeScene,
    switchMode,
    toggleEdgeType,
    toggleAutoRotate,
    stopTour,
    toggleAutoTour,
    warpSerendipity,
    focusStar,
    clearSelection,
    resetView
  }
}
