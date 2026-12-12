export type GalaxyLayoutMode = 'spiral' | 'constellation' | 'orbital' | 'helix'

export type GalaxyEdgeType = 'pairing' | 'spirit' | 'style'

export interface GalaxyVec3 {
  x: number
  y: number
  z: number
}

export interface GalaxyNodeInput {
  key: string
  kind: 'card' | 'cocktail'
  id: number
  title: string
  subtitle: string
  likes: number
  views: number
  createTime?: string
  pairedKey?: string
  groupKey?: string
  styleTag?: string
  colorHex?: string
  alcoholContent?: number
}

export interface GalaxyEdge {
  id: string
  source: string
  target: string
  type: GalaxyEdgeType
  strength: number
}

export interface GalaxyNodePosition {
  key: string
  position: GalaxyVec3
  resonance: number
  clusterIndex: number
}

export interface GalaxyLabelCandidate {
  key: string
  title: string
  kind: 'card' | 'cocktail'
  x: number
  y: number
  resonance: number
  selected?: boolean
  hovered?: boolean
  matched?: boolean
}

export interface ProjectedLabelBox {
  key: string
  title: string
  kind: 'card' | 'cocktail'
  x: number
  y: number
}

export interface CelestialCoords {
  ra: string
  dec: string
}

const TAU = Math.PI * 2
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/**
 * Deterministic 32-bit FNV-1a hash normalized into [0, 1).
 */
export function hashStringToUnit(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0) / 0x100000000
}

/**
 * Maps likes & views into a bounded star resonance multiplier [0.55, 2.2].
 */
export function computeResonance(likes: number, views: number): number {
  const safeLikes = Number.isFinite(likes) ? Math.max(0, likes) : 0
  const safeViews = Number.isFinite(views) ? Math.max(0, views) : 0
  const raw = 0.55 + Math.log1p(safeLikes * 3 + safeViews * 0.25) * 0.28
  return Math.min(2.2, Number(raw.toFixed(4)))
}

function canonicalPairId(type: GalaxyEdgeType, a: string, b: string): string {
  return a < b ? `${type}:${a}--${b}` : `${type}:${b}--${a}`
}

/**
 * Extracts deterministic semantic bonds:
 * - pairing: direct Card <-> Cocktail link (strength 1.0)
 * - spirit: chain/ring links among cocktails sharing the same base spirit (strength 0.65)
 * - style: chain links among cards sharing the same aesthetic style (strength 0.45)
 */
export function buildSemanticEdges(nodes: GalaxyNodeInput[]): GalaxyEdge[] {
  const nodeMap = new Map(nodes.map((node) => [node.key, node]))
  const edges: GalaxyEdge[] = []
  const seen = new Set<string>()

  const pushEdge = (source: string, target: string, type: GalaxyEdgeType, strength: number) => {
    if (source === target) return
    if (!nodeMap.has(source) || !nodeMap.has(target)) return
    const id = canonicalPairId(type, source, target)
    if (seen.has(id)) return
    seen.add(id)
    const [a, b] = source < target ? [source, target] : [target, source]
    edges.push({ id, source: a, target: b, type, strength })
  }

  for (const node of nodes) {
    if (node.pairedKey && nodeMap.has(node.pairedKey)) {
      pushEdge(node.key, node.pairedKey, 'pairing', 1.0)
    }
  }

  const spiritGroups = new Map<string, GalaxyNodeInput[]>()
  const styleGroups = new Map<string, GalaxyNodeInput[]>()

  for (const node of nodes) {
    if (node.kind === 'cocktail' && node.groupKey) {
      const bucket = spiritGroups.get(node.groupKey) ?? []
      bucket.push(node)
      spiritGroups.set(node.groupKey, bucket)
    }
    if (node.kind === 'card' && node.styleTag) {
      const bucket = styleGroups.get(node.styleTag) ?? []
      bucket.push(node)
      styleGroups.set(node.styleTag, bucket)
    }
  }

  const connectSparseGroup = (
    group: GalaxyNodeInput[],
    type: GalaxyEdgeType,
    strength: number,
    closeRing: boolean
  ) => {
    if (group.length < 2) return
    const sorted = [...group].sort((a, b) => a.key.localeCompare(b.key))
    for (let i = 0; i < sorted.length - 1; i += 1) {
      pushEdge(sorted[i].key, sorted[i + 1].key, type, strength)
    }
    if (closeRing && sorted.length >= 3) {
      pushEdge(sorted[sorted.length - 1].key, sorted[0].key, type, strength)
    }
  }

  for (const group of spiritGroups.values()) {
    connectSparseGroup(group, 'spirit', 0.65, true)
  }

  for (const group of styleGroups.values()) {
    connectSparseGroup(group, 'style', 0.45, false)
  }

  return edges
}

function rotateTiltX(v: GalaxyVec3, angleRad: number): GalaxyVec3 {
  const cos = Math.cos(angleRad)
  const sin = Math.sin(angleRad)
  return {
    x: v.x,
    y: v.y * cos - v.z * sin,
    z: v.y * sin + v.z * cos
  }
}

function deterministicUnitVec(seedKey: string): GalaxyVec3 {
  const u = hashStringToUnit(`${seedKey}:u`) * 2 - 1
  const theta = hashStringToUnit(`${seedKey}:t`) * TAU
  const r = Math.sqrt(Math.max(0.0001, 1 - u * u))
  return {
    x: r * Math.cos(theta),
    y: u,
    z: r * Math.sin(theta)
  }
}

function applyMinSeparation(
  nodes: GalaxyNodeInput[],
  positions: Map<string, GalaxyVec3>,
  pairedMap: Map<string, string>,
  minDist = 2.15,
  passes = 8
): void {
  const keys = nodes.map((n) => n.key)
  for (let pass = 0; pass < passes; pass += 1) {
    for (let i = 0; i < keys.length; i += 1) {
      const aKey = keys[i]
      const a = positions.get(aKey)!
      for (let j = i + 1; j < keys.length; j += 1) {
        const bKey = keys[j]
        const b = positions.get(bKey)!
        const targetDist = pairedMap.get(aKey) === bKey ? 1.45 : minDist
        let dx = b.x - a.x
        let dy = b.y - a.y
        let dz = b.z - a.z
        let distSq = dx * dx + dy * dy + dz * dz

        if (distSq < 1e-6) {
          const fallback = deterministicUnitVec(`${aKey}|${bKey}|${pass}`)
          dx = fallback.x * 0.05
          dy = fallback.y * 0.05
          dz = fallback.z * 0.05
          distSq = dx * dx + dy * dy + dz * dz
        }

        const dist = Math.sqrt(distSq)
        if (dist < targetDist) {
          const push = ((targetDist - dist) / dist) * 0.5
          a.x -= dx * push
          a.y -= dy * push
          a.z -= dz * push
          b.x += dx * push
          b.y += dy * push
          b.z += dz * push
        }
      }
    }
  }
}

function buildClusterIndexMap(nodes: GalaxyNodeInput[]): Map<string, number> {
  const labels = Array.from(
    new Set(nodes.map((n) => n.groupKey || n.styleTag || n.kind))
  ).sort((a, b) => a.localeCompare(b))
  return new Map(labels.map((label, idx) => [label, idx]))
}

function buildPairedLookup(nodes: GalaxyNodeInput[]): Map<string, string> {
  const keys = new Set(nodes.map((n) => n.key))
  const paired = new Map<string, string>()
  for (const node of nodes) {
    if (node.pairedKey && keys.has(node.pairedKey)) {
      paired.set(node.key, node.pairedKey)
    }
  }
  return paired
}

function layoutSpiral(
  nodes: GalaxyNodeInput[],
  clusterMap: Map<string, number>,
  pairedMap: Map<string, string>
): Map<string, GalaxyVec3> {
  const positions = new Map<string, GalaxyVec3>()
  const armCount = 3
  const sorted = [...nodes].sort((a, b) => a.key.localeCompare(b.key))
  const total = Math.max(1, sorted.length)

  // Group paired twins so they orbit a common barycenter.
  const handled = new Set<string>()
  let slot = 0

  for (const node of sorted) {
    if (handled.has(node.key)) continue
    const clusterName = node.groupKey || node.styleTag || node.kind
    const clusterIdx = clusterMap.get(clusterName) ?? 0
    const arm = clusterIdx % armCount

    const progress = (slot + 0.5) / total
    const radius = 5.2 + Math.pow(progress, 0.72) * 21.5
    const jitterAngle = (hashStringToUnit(`${node.key}:ang`) - 0.5) * 0.62
    const jitterRadius = (hashStringToUnit(`${node.key}:rad`) - 0.5) * 2.6
    const theta = arm * (TAU / armCount) + radius * 0.24 + jitterAngle
    const thickness = Math.max(0.8, 3.6 - radius * 0.08)
    const y = (hashStringToUnit(`${node.key}:y`) - 0.5) * thickness * 2

    const rFinal = Math.max(3.5, radius + jitterRadius)
    const basePos = rotateTiltX(
      {
        x: Math.cos(theta) * rFinal,
        y,
        z: Math.sin(theta) * rFinal
      },
      0.21
    )

    const partnerKey = pairedMap.get(node.key)
    if (partnerKey && !handled.has(partnerKey)) {
      const offsetDir = deterministicUnitVec(`${node.key}:twin`)
      const halfSpan = 0.92
      positions.set(node.key, {
        x: basePos.x - offsetDir.x * halfSpan,
        y: basePos.y - offsetDir.y * halfSpan,
        z: basePos.z - offsetDir.z * halfSpan
      })
      positions.set(partnerKey, {
        x: basePos.x + offsetDir.x * halfSpan,
        y: basePos.y + offsetDir.y * halfSpan,
        z: basePos.z + offsetDir.z * halfSpan
      })
      handled.add(node.key)
      handled.add(partnerKey)
      slot += 2
    } else {
      positions.set(node.key, basePos)
      handled.add(node.key)
      slot += 1
    }
  }

  return positions
}

function layoutConstellation(
  nodes: GalaxyNodeInput[],
  edges: GalaxyEdge[]
): Map<string, GalaxyVec3> {
  const positions = new Map<string, GalaxyVec3>()
  const sorted = [...nodes].sort((a, b) => a.key.localeCompare(b.key))
  const n = sorted.length
  if (n === 0) return positions

  // Deterministic Fibonacci sphere seed
  const initRadius = 17
  sorted.forEach((node, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1)
    const yNorm = 1 - t * 2
    const rPlane = Math.sqrt(Math.max(0, 1 - yNorm * yNorm))
    const phi = i * GOLDEN_ANGLE + hashStringToUnit(node.key) * 0.4
    positions.set(node.key, {
      x: Math.cos(phi) * rPlane * initRadius,
      y: yNorm * initRadius * 0.85,
      z: Math.sin(phi) * rPlane * initRadius
    })
  })

  if (n === 1) {
    positions.set(sorted[0].key, { x: 0, y: 0, z: 0 })
    return positions
  }

  const volume = 34 * 34 * 34
  const k = Math.cbrt(volume / n) * 0.55
  const kSq = k * k
  const iterations = 110
  const disp = new Map<string, GalaxyVec3>()

  for (let iter = 0; iter < iterations; iter += 1) {
    const temp = 2.8 * (1 - iter / iterations) + 0.12
    for (const node of sorted) {
      disp.set(node.key, { x: 0, y: 0, z: 0 })
    }

    // Repulsion
    for (let i = 0; i < n; i += 1) {
      const a = sorted[i]
      const pa = positions.get(a.key)!
      const da = disp.get(a.key)!
      for (let j = i + 1; j < n; j += 1) {
        const b = sorted[j]
        const pb = positions.get(b.key)!
        const db = disp.get(b.key)!

        let dx = pa.x - pb.x
        let dy = pa.y - pb.y
        let dz = pa.z - pb.z
        let distSq = dx * dx + dy * dy + dz * dz
        if (distSq < 1e-4) {
          const jitter = deterministicUnitVec(`${a.key}:${b.key}`)
          dx = jitter.x * 0.05
          dy = jitter.y * 0.05
          dz = jitter.z * 0.05
          distSq = dx * dx + dy * dy + dz * dz
        }
        const dist = Math.sqrt(distSq)
        const force = kSq / dist
        const fx = (dx / dist) * force
        const fy = (dy / dist) * force
        const fz = (dz / dist) * force

        da.x += fx
        da.y += fy
        da.z += fz
        db.x -= fx
        db.y -= fy
        db.z -= fz
      }
    }

    // Attraction along semantic edges
    for (const edge of edges) {
      const pa = positions.get(edge.source)
      const pb = positions.get(edge.target)
      const da = disp.get(edge.source)
      const db = disp.get(edge.target)
      if (!pa || !pb || !da || !db) continue

      const dx = pa.x - pb.x
      const dy = pa.y - pb.y
      const dz = pa.z - pb.z
      const dist = Math.max(0.01, Math.sqrt(dx * dx + dy * dy + dz * dz))
      const force = ((dist * dist) / k) * (0.45 + edge.strength * 1.15)
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      const fz = (dz / dist) * force

      da.x -= fx
      da.y -= fy
      da.z -= fz
      db.x += fx
      db.y += fy
      db.z += fz
    }

    // Gentle central gravity + integrate clamped by temperature
    for (const node of sorted) {
      const p = positions.get(node.key)!
      const d = disp.get(node.key)!
      d.x -= p.x * 0.08
      d.y -= p.y * 0.08
      d.z -= p.z * 0.08

      const mag = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z)
      if (mag > 1e-6) {
        const step = Math.min(mag, temp)
        p.x += (d.x / mag) * step
        p.y += (d.y / mag) * step
        p.z += (d.z / mag) * step
      }
    }
  }

  // Center and normalize within max radius 25
  let cx = 0
  let cy = 0
  let cz = 0
  for (const p of positions.values()) {
    cx += p.x
    cy += p.y
    cz += p.z
  }
  cx /= n
  cy /= n
  cz /= n

  let maxR = 1
  for (const p of positions.values()) {
    p.x -= cx
    p.y -= cy
    p.z -= cz
    const r = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z)
    if (r > maxR) maxR = r
  }

  const targetMaxR = Math.min(25, Math.max(12, Math.sqrt(n) * 4.5))
  const scale = maxR > targetMaxR ? targetMaxR / maxR : 1
  for (const p of positions.values()) {
    p.x *= scale
    p.y *= scale
    p.z *= scale
  }

  return positions
}

function layoutOrbital(
  nodes: GalaxyNodeInput[],
  pairedMap: Map<string, string>
): Map<string, GalaxyVec3> {
  const positions = new Map<string, GalaxyVec3>()
  const cocktails = nodes
    .filter((n) => n.kind === 'cocktail')
    .sort((a, b) => a.key.localeCompare(b.key))
  const cards = nodes
    .filter((n) => n.kind === 'card')
    .sort((a, b) => a.key.localeCompare(b.key))

  const spiritKeys = Array.from(
    new Set(cocktails.map((c) => c.groupKey || 'signature'))
  ).sort((a, b) => a.localeCompare(b))
  const spiritToRing = new Map(spiritKeys.map((k, idx) => [k, idx]))

  cocktails.forEach((cocktail) => {
    const group = cocktail.groupKey || 'signature'
    const ringIdx = spiritToRing.get(group) ?? 0
    const sameRing = cocktails.filter((c) => (c.groupKey || 'signature') === group)
    const idxInRing = sameRing.findIndex((c) => c.key === cocktail.key)
    const count = Math.max(1, sameRing.length)

    const radius = 8.2 + ringIdx * 4.2
    const phaseOffset = ringIdx * 0.85
    const angle = phaseOffset + (idxInRing / count) * TAU
    const abv = cocktail.alcoholContent ?? 18
    const tilt = ((ringIdx % 2 === 0 ? 1 : -1) * (6 + Math.min(18, abv * 0.45)) * Math.PI) / 180

    const pos = rotateTiltX(
      {
        x: Math.cos(angle) * radius,
        y: (hashStringToUnit(`${cocktail.key}:oy`) - 0.5) * 1.4,
        z: Math.sin(angle) * radius
      },
      tilt
    )
    positions.set(cocktail.key, pos)
  })

  const outerRadius = 9.5 + Math.max(1, spiritKeys.length) * 4.2
  const unpairedCards = cards.filter((card) => {
    const partner = pairedMap.get(card.key)
    return !partner || !positions.has(partner)
  })

  unpairedCards.forEach((card, idx) => {
    const angle = (idx / Math.max(1, unpairedCards.length)) * TAU + 0.35
    const r = outerRadius + (hashStringToUnit(`${card.key}:or`) - 0.5) * 2.2
    const pos = rotateTiltX(
      {
        x: Math.cos(angle) * r,
        y: (hashStringToUnit(`${card.key}:oy`) - 0.5) * 3.8,
        z: Math.sin(angle) * r
      },
      -0.16
    )
    positions.set(card.key, pos)
  })

  // Paired cards orbit as luminous moons around their paired cocktail
  cards.forEach((card) => {
    if (positions.has(card.key)) return
    const partnerKey = pairedMap.get(card.key)
    const center = partnerKey ? positions.get(partnerKey) : undefined
    if (!center) return
    const moonAngle = hashStringToUnit(`${card.key}:moon`) * TAU
    const moonR = 2.05
    positions.set(card.key, {
      x: center.x + Math.cos(moonAngle) * moonR,
      y: center.y + (hashStringToUnit(`${card.key}:moony`) - 0.5) * 1.1,
      z: center.z + Math.sin(moonAngle) * moonR
    })
  })

  return positions
}

function layoutHelix(
  nodes: GalaxyNodeInput[],
  pairedMap: Map<string, string>
): Map<string, GalaxyVec3> {
  const positions = new Map<string, GalaxyVec3>()
  if (nodes.length === 0) return positions

  const timeValue = (n: GalaxyNodeInput): number => {
    if (n.createTime) {
      const parsed = Date.parse(n.createTime)
      if (Number.isFinite(parsed)) return parsed
    }
    return n.id
  }

  const ordered = [...nodes].sort((a, b) => {
    const diff = timeValue(a) - timeValue(b)
    return diff !== 0 ? diff : a.key.localeCompare(b.key)
  })

  const halfHeight = Math.min(18, Math.max(8, ordered.length * 0.58))
  const helixRadius = 8.4
  const turns = Math.max(2, ordered.length / 8)
  const placed = new Set<string>()
  const nodeMap = new Map(nodes.map((n) => [n.key, n]))

  // Build rung slots so paired Card & Cocktail stand opposite each other at the same height
  const slots: Array<{ primary: GalaxyNodeInput; secondary?: GalaxyNodeInput }> = []
  for (const node of ordered) {
    if (placed.has(node.key)) continue
    const partnerKey = pairedMap.get(node.key)
    const partner = partnerKey ? nodeMap.get(partnerKey) : undefined
    if (partner && !placed.has(partner.key) && partner.kind !== node.kind) {
      slots.push({ primary: node, secondary: partner })
      placed.add(node.key)
      placed.add(partner.key)
    } else {
      slots.push({ primary: node })
      placed.add(node.key)
    }
  }

  const slotCount = Math.max(1, slots.length)
  slots.forEach((slot, idx) => {
    const progress = slotCount === 1 ? 0.5 : idx / (slotCount - 1)
    const y = (progress - 0.5) * 2 * halfHeight
    const baseAngle = progress * turns * TAU

    const placeOnStrand = (item: GalaxyNodeInput) => {
      const strandOffset = item.kind === 'card' ? 0 : Math.PI
      const theta = baseAngle + strandOffset
      const r = helixRadius + (hashStringToUnit(`${item.key}:hr`) - 0.5) * 0.9
      positions.set(item.key, {
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r
      })
    }

    placeOnStrand(slot.primary)
    if (slot.secondary) {
      placeOnStrand(slot.secondary)
    }
  })

  return positions
}

/**
 * Computes deterministic 3D coordinates for every node in the chosen galaxy topology.
 */
export function computeGalaxyLayout(
  nodes: GalaxyNodeInput[],
  edges: GalaxyEdge[],
  mode: GalaxyLayoutMode
): Record<string, GalaxyNodePosition> {
  if (nodes.length === 0) return {}

  const clusterMap = buildClusterIndexMap(nodes)
  const pairedMap = buildPairedLookup(nodes)

  let rawPositions: Map<string, GalaxyVec3>
  switch (mode) {
    case 'constellation':
      rawPositions = layoutConstellation(nodes, edges)
      break
    case 'orbital':
      rawPositions = layoutOrbital(nodes, pairedMap)
      break
    case 'helix':
      rawPositions = layoutHelix(nodes, pairedMap)
      break
    case 'spiral':
    default:
      rawPositions = layoutSpiral(nodes, clusterMap, pairedMap)
      break
  }

  applyMinSeparation(nodes, rawPositions, pairedMap)

  const result: Record<string, GalaxyNodePosition> = {}
  for (const node of nodes) {
    const pos = rawPositions.get(node.key) ?? { x: 0, y: 0, z: 0 }
    const clusterName = node.groupKey || node.styleTag || node.kind
    result[node.key] = {
      key: node.key,
      position: {
        x: Number(pos.x.toFixed(4)),
        y: Number(pos.y.toFixed(4)),
        z: Number(pos.z.toFixed(4))
      },
      resonance: computeResonance(node.likes, node.views),
      clusterIndex: clusterMap.get(clusterName) ?? 0
    }
  }

  return result
}

/**
 * Converts spherical azimuth & elevation radians into formatted RA / DEC celestial telemetry.
 */
export function computeCelestialCoords(
  azimuthRad: number,
  elevationRad: number
): CelestialCoords {
  const safeAz = Number.isFinite(azimuthRad) ? azimuthRad : 0
  const safeEl = Number.isFinite(elevationRad) ? elevationRad : 0

  const normalizedAz = ((safeAz % TAU) + TAU) % TAU
  const totalMinutesRa = Math.floor((normalizedAz / TAU) * 24 * 60) % (24 * 60)
  const hours = Math.floor(totalMinutesRa / 60)
  const minutes = totalMinutesRa % 60
  const ra = `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`

  const clampedEl = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, safeEl))
  const decDegTotal = (clampedEl * 180) / Math.PI
  const sign = decDegTotal >= 0 ? '+' : '−'
  const absDeg = Math.abs(decDegTotal)
  const deg = Math.floor(absDeg)
  const arcMin = Math.min(59, Math.round((absDeg - deg) * 60))
  const dec = `${sign}${String(deg).padStart(2, '0')}°${String(arcMin).padStart(2, '0')}′`

  return { ra, dec }
}

/**
 * Selects up to `maxLabels` non-overlapping screen-space labels prioritized by selection,
 * hover, search match, and resonance.
 */
export function cullProjectedLabels(
  candidates: GalaxyLabelCandidate[],
  viewportWidth: number,
  viewportHeight: number,
  maxLabels = 10
): ProjectedLabelBox[] {
  if (viewportWidth <= 0 || viewportHeight <= 0 || maxLabels <= 0) return []

  const marginX = 76
  const marginY = 26
  const boxW = 148
  const boxH = 30

  const priorityScore = (c: GalaxyLabelCandidate): number => {
    return (
      (c.selected ? 10000 : 0) +
      (c.hovered ? 5000 : 0) +
      (c.matched ? 1000 : 0) +
      c.resonance
    )
  }

  const ordered = [...candidates]
    .filter(
      (c) =>
        Number.isFinite(c.x) &&
        Number.isFinite(c.y) &&
        c.x >= marginX &&
        c.x <= viewportWidth - marginX &&
        c.y >= marginY &&
        c.y <= viewportHeight - marginY
    )
    .sort((a, b) => {
      const diff = priorityScore(b) - priorityScore(a)
      return diff !== 0 ? diff : a.key.localeCompare(b.key)
    })

  const accepted: ProjectedLabelBox[] = []
  for (const candidate of ordered) {
    if (accepted.length >= maxLabels) break
    const overlaps = accepted.some(
      (placed) =>
        Math.abs(placed.x - candidate.x) < boxW &&
        Math.abs(placed.y - candidate.y) < boxH
    )
    if (!overlaps) {
      accepted.push({
        key: candidate.key,
        title: candidate.title,
        kind: candidate.kind,
        x: Math.round(candidate.x),
        y: Math.round(candidate.y)
      })
    }
  }

  return accepted
}
