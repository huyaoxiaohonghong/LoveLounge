import { describe, expect, it } from 'vitest'
import {
  buildSemanticEdges,
  computeCelestialCoords,
  computeGalaxyLayout,
  computeResonance,
  cullProjectedLabels,
  hashStringToUnit,
  type GalaxyLayoutMode,
  type GalaxyNodeInput
} from '../../../packages/shared/src/galaxyEngine'

const SAMPLE_NODES: GalaxyNodeInput[] = [
  {
    key: 'card-1',
    kind: 'card',
    id: 1,
    title: '致晚风中的你',
    subtitle: '今晚月色真美',
    likes: 18,
    views: 120,
    createTime: '2026-12-01T20:00:00Z',
    pairedKey: 'cocktail-1',
    styleTag: 'romantic',
    colorHex: '#c95d74'
  },
  {
    key: 'card-2',
    kind: 'card',
    id: 2,
    title: '致微醺夜旅人',
    subtitle: '愿你的心事都有回响',
    likes: 6,
    views: 45,
    createTime: '2026-12-02T21:00:00Z',
    styleTag: 'romantic',
    colorHex: '#a3485e'
  },
  {
    key: 'card-3',
    kind: 'card',
    id: 3,
    title: '给清晨第一束光',
    subtitle: '别忘了早安',
    likes: 2,
    views: 19,
    createTime: '2026-12-03T08:00:00Z',
    styleTag: 'elegant',
    colorHex: '#d8b27c'
  },
  {
    key: 'cocktail-1',
    kind: 'cocktail',
    id: 1,
    title: '初恋蜜桃',
    subtitle: '温柔果香与微气泡',
    likes: 32,
    views: 260,
    createTime: '2026-12-01T20:05:00Z',
    pairedKey: 'card-1',
    groupKey: 'Gin',
    colorHex: '#d8b27c',
    alcoholContent: 14
  },
  {
    key: 'cocktail-2',
    kind: 'cocktail',
    id: 2,
    title: '星光之吻',
    subtitle: '杜松子与接骨木花',
    likes: 14,
    views: 98,
    createTime: '2026-12-02T22:00:00Z',
    groupKey: 'Gin',
    colorHex: '#6aa6c8',
    alcoholContent: 20
  },
  {
    key: 'cocktail-3',
    kind: 'cocktail',
    id: 3,
    title: '琥珀旧梦',
    subtitle: '泥煤烟熏威士忌',
    likes: 25,
    views: 210,
    createTime: '2026-12-04T23:00:00Z',
    groupKey: 'Whisky',
    colorHex: '#e88a58',
    alcoholContent: 32
  }
]

describe('galaxyEngine', () => {
  it('computes deterministic unit hashes in [0, 1)', () => {
    const a1 = hashStringToUnit('cocktail-4')
    const a2 = hashStringToUnit('cocktail-4')
    const b = hashStringToUnit('card-4')

    expect(a1).toBe(a2)
    expect(a1).toBeGreaterThanOrEqual(0)
    expect(a1).toBeLessThan(1)
    expect(a1).not.toBe(b)
  })

  it('bounds star resonance monotonically and handles negative/NaN inputs', () => {
    expect(computeResonance(0, 0)).toBe(0.55)
    expect(computeResonance(-5, Number.NaN)).toBe(0.55)
    expect(computeResonance(10, 50)).toBeGreaterThan(computeResonance(1, 5))
    expect(computeResonance(1000000, 1000000)).toBeLessThanOrEqual(2.2)
  })

  it('extracts deduplicated pairing, spirit, and style edges while ignoring dangling links', () => {
    const withDangling: GalaxyNodeInput[] = [
      ...SAMPLE_NODES,
      {
        key: 'card-99',
        kind: 'card',
        id: 99,
        title: '孤星',
        subtitle: '无配对',
        likes: 0,
        views: 0,
        pairedKey: 'cocktail-999'
      }
    ]
    const edges = buildSemanticEdges(withDangling)

    const pairingEdges = edges.filter((e) => e.type === 'pairing')
    const spiritEdges = edges.filter((e) => e.type === 'spirit')
    const styleEdges = edges.filter((e) => e.type === 'style')

    // card-1 <-> cocktail-1 should collapse to a single canonical pairing edge
    expect(pairingEdges).toHaveLength(1)
    expect(pairingEdges[0].strength).toBe(1)

    // cocktail-1 & cocktail-2 share Gin -> 1 spirit link
    expect(spiritEdges).toHaveLength(1)
    expect(spiritEdges[0].source).toBe('cocktail-1')
    expect(spiritEdges[0].target).toBe('cocktail-2')

    // card-1 & card-2 share romantic -> 1 style link
    expect(styleEdges).toHaveLength(1)
    expect(styleEdges[0].source).toBe('card-1')
    expect(styleEdges[0].target).toBe('card-2')
  })

  it('computes finite, deterministic, separated 3D layouts across all 4 modes', () => {
    const edges = buildSemanticEdges(SAMPLE_NODES)
    const modes: GalaxyLayoutMode[] = ['spiral', 'constellation', 'orbital', 'helix']

    expect(computeGalaxyLayout([], [], 'spiral')).toEqual({})

    const singleLayout = computeGalaxyLayout([SAMPLE_NODES[0]], [], 'constellation')
    expect(singleLayout['card-1'].position).toEqual({ x: 0, y: 0, z: 0 })

    for (const mode of modes) {
      const firstRun = computeGalaxyLayout(SAMPLE_NODES, edges, mode)
      const secondRun = computeGalaxyLayout(SAMPLE_NODES, edges, mode)
      expect(firstRun).toEqual(secondRun)

      const keys = Object.keys(firstRun)
      expect(keys).toHaveLength(SAMPLE_NODES.length)

      for (const k of keys) {
        const p = firstRun[k].position
        expect(Number.isFinite(p.x)).toBe(true)
        expect(Number.isFinite(p.y)).toBe(true)
        expect(Number.isFinite(p.z)).toBe(true)
      }

      // Pairwise minimum separation check
      for (let i = 0; i < keys.length; i += 1) {
        for (let j = i + 1; j < keys.length; j += 1) {
          const pa = firstRun[keys[i]].position
          const pb = firstRun[keys[j]].position
          const dist = Math.hypot(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z)
          expect(dist).toBeGreaterThan(1.3)
        }
      }
    }

    // In helix mode, paired card-1 and cocktail-1 share nearly the same vertical rung
    const helix = computeGalaxyLayout(SAMPLE_NODES, edges, 'helix')
    expect(Math.abs(helix['card-1'].position.y - helix['cocktail-1'].position.y)).toBeLessThan(2)
  })

  it('formats astronomical RA and DEC telemetry cleanly across wraps', () => {
    const zero = computeCelestialCoords(0, 0)
    expect(zero).toEqual({ ra: '00h 00m', dec: '+00°00′' })

    const south = computeCelestialCoords(-Math.PI / 2, -Math.PI / 4)
    expect(south.ra).toBe('18h 00m')
    expect(south.dec).toBe('−45°00′')

    const clamped = computeCelestialCoords(Math.PI * 2, Math.PI)
    expect(clamped.ra).toBe('00h 00m')
    expect(clamped.dec).toBe('+90°00′')
  })

  it('culls off-screen and colliding projected labels while honoring priority order', () => {
    const result = cullProjectedLabels(
      [
        { key: 'low', title: 'Low', kind: 'card', x: 300, y: 200, resonance: 0.6 },
        {
          key: 'selected',
          title: 'Selected',
          kind: 'cocktail',
          x: 310,
          y: 205,
          resonance: 0.7,
          selected: true
        },
        { key: 'far', title: 'Far', kind: 'cocktail', x: 640, y: 320, resonance: 1.8 },
        { key: 'offscreen', title: 'Offscreen', kind: 'card', x: -10, y: 200, resonance: 2.2 }
      ],
      1000,
      600,
      10
    )

    expect(result.map((r) => r.key)).toEqual(['selected', 'far'])
  })
})
