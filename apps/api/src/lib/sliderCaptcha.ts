import type { SliderCaptchaChallenge, SliderTrailPoint } from '@lovelounge/shared'
import { CACHE_KEYS, kvDelete, kvGetJson, kvSetJson } from './cache'
import { fromBase64Url, toBase64Url } from './crypto'

export const SLIDER_CAPTCHA_WIDTH = 320
export const SLIDER_CAPTCHA_HEIGHT = 160
export const SLIDER_PIECE_SIZE = 70
export const SLIDER_CHALLENGE_TTL_SEC = 180
export const SLIDER_PASS_TTL_SEC = 120
export const SLIDER_RATE_LIMIT_MAX = 40
export const SLIDER_VERIFY_RATE_LIMIT_MAX = 60
export const SLIDER_RATE_LIMIT_WINDOW_SEC = 300
export const SLIDER_TOLERANCE_PX = 5
export const SLIDER_MAX_ATTEMPTS = 3
export const SLIDER_MIN_AGE_MS = 180
export const SLIDER_MIN_DURATION_MS = 240
export const SLIDER_MAX_DURATION_MS = 15000
export const SLIDER_MIN_TRAIL_POINTS = 6
export const SLIDER_MAX_TRAIL_POINTS = 240

type TabKind = -1 | 0 | 1

export interface JigsawShape {
  top: TabKind
  right: TabKind
  bottom: TabKind
  left: TabKind
  offsetX: number
  offsetY: number
}

export interface StoredCaptchaChallenge {
  captchaId: string
  targetX: number
  targetY: number
  width: number
  height: number
  pieceSize: number
  ip: string
  createdAt: number
  expiresAt: number
  attempts: number
}

export interface GeneratedCaptchaResult {
  challenge: SliderCaptchaChallenge
  targetX: number
  shape: JigsawShape
}

export interface TrailAnalysisResult {
  ok: boolean
  score: number
  reason?: string
  metrics: {
    diffX: number
    durationMs: number
    pointCount: number
    avgSpeed: number
    speedCv: number
    stdY: number
    dtCv: number
  }
}

export interface CaptchaPassResult {
  captchaToken: string
  expiresIn: number
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// ---------- Cryptographic CSPRNG & HMAC Helpers ----------

function randomUint32(): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0]
}

function randomInt(min: number, maxInclusive: number): number {
  const span = maxInclusive - min + 1
  if (span <= 1) return min
  const maxUnbiased = Math.floor(0x1_0000_0000 / span) * span
  let value = randomUint32()
  while (value >= maxUnbiased) {
    value = randomUint32()
  }
  return min + (value % span)
}

function randomFloat(min = 0, max = 1): number {
  return min + (randomUint32() / 0x1_0000_0000) * (max - min)
}

function randomId(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return toBase64Url(bytes)
}

async function importCaptchaHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(`slider-captcha:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

function uint8ToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

// ---------- Pure-TypeScript Web Standard PNG Encoder ----------

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    c = CRC32_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function writeUint32BE(buf: Uint8Array, offset: number, value: number): void {
  buf[offset] = (value >>> 24) & 0xff
  buf[offset + 1] = (value >>> 16) & 0xff
  buf[offset + 2] = (value >>> 8) & 0xff
  buf[offset + 3] = value & 0xff
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length)
  writeUint32BE(chunk, 0, data.length)
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i)
  }
  chunk.set(data, 8)
  const crc = crc32(chunk.subarray(4, 8 + data.length))
  writeUint32BE(chunk, 8 + data.length, crc)
  return chunk
}

async function zlibCompress(raw: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate')
  const writer = cs.writable.getWriter()
  const view = new Uint8Array(raw.byteLength)
  view.set(raw)
  const writePromise = writer.write(view).then(() => writer.close())
  const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer())
  await writePromise
  return compressed
}

/**
 * Encode RGB (channels = 3) or RGBA (channels = 4) pixel buffer into a valid PNG binary
 * using Web Standard CompressionStream('deflate') (RFC 1950 zlib format for IDAT).
 */
export async function encodePng(
  width: number,
  height: number,
  pixels: Uint8Array,
  channels: 3 | 4
): Promise<Uint8Array> {
  const expectedLength = width * height * channels
  if (pixels.length !== expectedLength) {
    throw new Error(`Invalid pixel buffer length: expected ${expectedLength}, got ${pixels.length}`)
  }

  const rowBytes = width * channels
  const scanlines = new Uint8Array(height * (1 + rowBytes))
  for (let y = 0; y < height; y++) {
    const srcOffset = y * rowBytes
    const dstOffset = y * (1 + rowBytes)
    scanlines[dstOffset] = 0 // Filter type 0 (None)
    scanlines.set(pixels.subarray(srcOffset, srcOffset + rowBytes), dstOffset + 1)
  }

  const ihdr = new Uint8Array(13)
  writeUint32BE(ihdr, 0, width)
  writeUint32BE(ihdr, 4, height)
  ihdr[8] = 8 // Bit depth: 8
  ihdr[9] = channels === 4 ? 6 : 2 // Color type: 6 (RGBA) or 2 (RGB)
  ihdr[10] = 0 // Compression method
  ihdr[11] = 0 // Filter method
  ihdr[12] = 0 // Interlace method

  const compressedIdat = await zlibCompress(scanlines)

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdrChunk = makePngChunk('IHDR', ihdr)
  const idatChunk = makePngChunk('IDAT', compressedIdat)
  const iendChunk = makePngChunk('IEND', new Uint8Array(0))

  const out = new Uint8Array(signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length)
  let offset = 0
  for (const part of [signature, ihdrChunk, idatChunk, iendChunk]) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}

// ---------- Jigsaw SDF & Geometry Helpers ----------

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function smoothUnion(d1: number, d2: number, k = 1.6): number {
  const h = clamp(0.5 + (0.5 * (d2 - d1)) / k, 0, 1)
  return mix(d2, d1, h) - k * h * (1 - h)
}

function smoothSubtraction(d1: number, d2: number, k = 1.6): number {
  const h = clamp(0.5 - (0.5 * (d2 + d1)) / k, 0, 1)
  return mix(d1, -d2, h) + k * h * (1 - h)
}

function sdRoundedBox(px: number, py: number, hx: number, hy: number, r: number): number {
  const qx = Math.abs(px) - (hx - r)
  const qy = Math.abs(py) - (hy - r)
  const ox = Math.max(qx, 0)
  const oy = Math.max(qy, 0)
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r
}

function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const pax = px - ax
  const pay = py - ay
  const bax = bx - ax
  const bay = by - ay
  const denom = bax * bax + bay * bay
  const h = denom > 0 ? clamp((pax * bax + pay * bay) / denom, 0, 1) : 0
  return Math.hypot(pax - bax * h, pay - bay * h)
}

export function createRandomJigsawShape(excludeSignature?: string): JigsawShape {
  const pickNonZero = (): TabKind => (randomInt(0, 1) === 0 ? -1 : 1)
  const pickAny = (): TabKind => {
    const r = randomInt(0, 2)
    return r === 0 ? -1 : r === 1 ? 0 : 1
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const shape: JigsawShape = {
      top: pickNonZero(),
      right: pickNonZero(),
      bottom: pickAny(),
      left: pickAny(),
      offsetX: randomFloat(-2.5, 2.5),
      offsetY: randomFloat(-2.5, 2.5)
    }
    const sig = `${shape.top}:${shape.right}:${shape.bottom}:${shape.left}`
    if (!excludeSignature || sig !== excludeSignature) {
      return shape
    }
  }

  return {
    top: 1,
    right: -1,
    bottom: 1,
    left: 0,
    offsetX: 0,
    offsetY: 0
  }
}

/**
 * Signed distance field in local [0, PIECE_SIZE) x [0, PIECE_SIZE) coordinates.
 * Negative values are strictly inside the jigsaw silhouette; positive values are outside.
 */
export function jigsawSdf(lx: number, ly: number, shape: JigsawShape): number {
  const halfSize = 21 // core [14..56] inside 70x70
  const center = SLIDER_PIECE_SIZE * 0.5 // 35
  const tabRadius = 7.2
  const tabCenterDist = halfSize + 3.2 // max reach = 35 + 24.2 + 7.2 = 66.4 < 70

  let d = sdRoundedBox(lx - center, ly - center, halfSize, halfSize, 3.0)

  const applyEdge = (kind: TabKind, cx: number, cy: number, insetX: number, insetY: number) => {
    if (kind === 1) {
      const tabD = Math.hypot(lx - cx, ly - cy) - tabRadius
      d = smoothUnion(d, tabD, 1.5)
    } else if (kind === -1) {
      const slotD = Math.hypot(lx - insetX, ly - insetY) - tabRadius
      d = smoothSubtraction(d, slotD, 1.5)
    }
  }

  // Top edge
  applyEdge(
    shape.top,
    center + shape.offsetX,
    center - tabCenterDist,
    center + shape.offsetX,
    center - halfSize + 3.0
  )
  // Right edge
  applyEdge(
    shape.right,
    center + tabCenterDist,
    center + shape.offsetY,
    center + halfSize - 3.0,
    center + shape.offsetY
  )
  // Bottom edge
  applyEdge(
    shape.bottom,
    center - shape.offsetX,
    center + tabCenterDist,
    center - shape.offsetX,
    center + halfSize - 3.0
  )
  // Left edge
  applyEdge(
    shape.left,
    center - tabCenterDist,
    center - shape.offsetY,
    center - halfSize + 3.0,
    center - shape.offsetY
  )

  return d
}

// ---------- Starlit Atelier Procedural Scene Renderer ----------

interface NebulaPalette {
  baseTop: [number, number, number]
  baseBottom: [number, number, number]
  glowA: [number, number, number]
  glowB: [number, number, number]
  ringColor: [number, number, number]
  goldAccent: [number, number, number]
}

const ATELIER_PALETTES: NebulaPalette[] = [
  {
    baseTop: [13, 10, 16],
    baseBottom: [24, 17, 19],
    glowA: [192, 128, 72],
    glowB: [134, 62, 88],
    ringColor: [216, 178, 124],
    goldAccent: [238, 206, 152]
  },
  {
    baseTop: [10, 12, 18],
    baseBottom: [20, 21, 30],
    glowA: [84, 126, 158],
    glowB: [186, 142, 92],
    ringColor: [208, 176, 128],
    goldAccent: [242, 216, 168]
  },
  {
    baseTop: [16, 10, 14],
    baseBottom: [27, 15, 22],
    glowA: [176, 86, 108],
    glowB: [208, 164, 104],
    ringColor: [222, 182, 134],
    goldAccent: [244, 212, 162]
  },
  {
    baseTop: [10, 15, 14],
    baseBottom: [18, 24, 21],
    glowA: [92, 148, 132],
    glowB: [198, 154, 96],
    ringColor: [212, 180, 128],
    goldAccent: [238, 212, 164]
  }
]

function hash2d(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff
}

function valueNoise2d(x: number, y: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash2d(xi, yi, seed)
  const b = hash2d(xi + 1, yi, seed)
  const c = hash2d(xi, yi + 1, seed)
  const d = hash2d(xi + 1, yi + 1, seed)
  return mix(mix(a, b, u), mix(c, d, u), v)
}

function fbmNoise(x: number, y: number, seed: number): number {
  return (
    0.58 * valueNoise2d(x, y, seed) +
    0.28 * valueNoise2d(x * 2.03 + 7.1, y * 2.03 + 3.4, seed + 17) +
    0.14 * valueNoise2d(x * 4.11 + 13.7, y * 4.11 + 9.2, seed + 53)
  )
}

/**
 * Generate a fresh Starlit Atelier jigsaw puzzle captcha challenge.
 * Returns both the public base64 PNG payloads and the private targetX coordinate.
 */
export async function generateSliderCaptcha(): Promise<GeneratedCaptchaResult> {
  const width = SLIDER_CAPTCHA_WIDTH
  const height = SLIDER_CAPTCHA_HEIGHT
  const pieceSize = SLIDER_PIECE_SIZE

  const targetX = randomInt(96, 234)
  const targetY = randomInt(18, 72)

  // Place one subtle ghost decoy at >= 76px away horizontally to thwart simplistic CV solvers
  const decoyX = targetX <= 162 ? randomInt(targetX + 76, 242) : randomInt(76, targetX - 76)
  const decoyY = clamp(targetY + randomInt(-14, 14), 16, height - pieceSize - 16)

  const shape = createRandomJigsawShape()
  const decoyShape = createRandomJigsawShape(`${shape.top}:${shape.right}:${shape.bottom}:${shape.left}`)
  const palette = ATELIER_PALETTES[randomInt(0, ATELIER_PALETTES.length - 1)]
  const seed = randomInt(1, 999999)

  // Off-center nebula glow centers & radius
  const gx1 = randomFloat(width * 0.16, width * 0.48)
  const gy1 = randomFloat(height * 0.18, height * 0.78)
  const gx2 = randomFloat(width * 0.54, width * 0.88)
  const gy2 = randomFloat(height * 0.22, height * 0.82)
  const beamAngle = randomFloat(0.28, 0.62)
  const phase = randomFloat(0, Math.PI * 2)

  // Astrolabe orbital rings
  const orbX = randomFloat(width * 0.28, width * 0.76)
  const orbY = randomFloat(height * 0.3, height * 0.72)
  const orbR1 = randomFloat(36, 54)
  const orbR2 = orbR1 + randomFloat(18, 28)

  // Constellation polyline nodes across the scene
  const starNodes: Array<[number, number]> = []
  const nodeCount = randomInt(4, 6)
  for (let i = 0; i < nodeCount; i++) {
    const nx = mix(24, width - 24, i / (nodeCount - 1)) + randomFloat(-10, 10)
    const ny = randomFloat(24, height - 24)
    starNodes.push([nx, ny])
  }

  // Twinkling background star field
  const stars: Array<{ x: number; y: number; r: number; warm: boolean; bright: number }> = []
  for (let i = 0; i < 24; i++) {
    stars.push({
      x: randomFloat(6, width - 6),
      y: randomFloat(6, height - 6),
      r: randomFloat(1.1, 2.3),
      warm: randomInt(0, 2) !== 0,
      bright: randomFloat(0.55, 1.0)
    })
  }

  // 1. Render crisp procedural scene into RGB buffer
  const sceneRgb = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y++) {
    const vNorm = y / (height - 1)
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3

      // Base vertical twilight gradient + fBm organic nebula cloud
      const cloud = fbmNoise(x * 0.022, y * 0.026, seed)
      const band = 0.5 + 0.5 * Math.sin(x * 0.018 * Math.cos(beamAngle) + y * 0.024 * Math.sin(beamAngle) + phase + cloud * 2.4)

      let r = mix(palette.baseTop[0], palette.baseBottom[0], vNorm)
      let g = mix(palette.baseTop[1], palette.baseBottom[1], vNorm)
      let b = mix(palette.baseTop[2], palette.baseBottom[2], vNorm)

      // Twin Gaussian nebula blooms modulated by fBm noise
      const d1Sq = (x - gx1) * (x - gx1) * 0.00018 + (y - gy1) * (y - gy1) * 0.00042
      const d2Sq = (x - gx2) * (x - gx2) * 0.00016 + (y - gy2) * (y - gy2) * 0.00046
      const gWeight1 = Math.exp(-d1Sq) * (0.45 + 0.55 * cloud)
      const gWeight2 = Math.exp(-d2Sq) * (0.45 + 0.55 * (1 - cloud * 0.6))

      r += palette.glowA[0] * gWeight1 * 0.52 + palette.glowB[0] * gWeight2 * 0.44
      g += palette.glowA[1] * gWeight1 * 0.48 + palette.glowB[1] * gWeight2 * 0.40
      b += palette.glowA[2] * gWeight1 * 0.46 + palette.glowB[2] * gWeight2 * 0.44

      // Silk ribbon caustic arcs + subtle Art-Deco diagonal sheen
      const ribbon = Math.pow(band, 3) * (0.14 + 0.1 * cloud)
      r += palette.ringColor[0] * ribbon
      g += palette.ringColor[1] * ribbon
      b += palette.ringColor[2] * ribbon

      // Astrolabe concentric rings
      const orbDist = Math.hypot(x - orbX, y - orbY)
      const ring1 = Math.max(0, 1 - Math.abs(orbDist - orbR1) * 1.05) * 0.28
      const ring2 = Math.max(0, 1 - Math.abs(orbDist - orbR2) * 0.9) * 0.18
      const ringTotal = ring1 + ring2
      r = mix(r, palette.ringColor[0], ringTotal)
      g = mix(g, palette.ringColor[1], ringTotal)
      b = mix(b, palette.ringColor[2], ringTotal)

      // Constellation wireframe connections
      let minSeg = 999
      for (let i = 0; i < starNodes.length - 1; i++) {
        const dSeg = sdSegment(
          x,
          y,
          starNodes[i][0],
          starNodes[i][1],
          starNodes[i + 1][0],
          starNodes[i + 1][1]
        )
        if (dSeg < minSeg) minSeg = dSeg
      }
      if (minSeg < 1.35) {
        const lineAlpha = clamp(1 - minSeg / 1.35, 0, 1) * 0.42
        r = mix(r, palette.goldAccent[0], lineAlpha)
        g = mix(g, palette.goldAccent[1], lineAlpha)
        b = mix(b, palette.goldAccent[2], lineAlpha)
      }

      // Constellation vertex halos
      for (let i = 0; i < starNodes.length; i++) {
        const nd = Math.hypot(x - starNodes[i][0], y - starNodes[i][1])
        if (nd < 5.5) {
          const core = Math.exp(-nd * nd * 0.45) * 0.85
          r = mix(r, 255, core)
          g = mix(g, 240, core)
          b = mix(b, 206, core)
        }
      }

      // Subtle starfield dust & film grain (helps prevent solid-block compression patterns)
      const grain = (hash2d(x, y, seed + 91) - 0.5) * 6.5
      sceneRgb[idx] = clamp(Math.round(r + grain), 0, 255)
      sceneRgb[idx + 1] = clamp(Math.round(g + grain), 0, 255)
      sceneRgb[idx + 2] = clamp(Math.round(b + grain), 0, 255)
    }
  }

  // Stamp twinkling stars via small bounding boxes
  for (const star of stars) {
    const minX = Math.max(0, Math.floor(star.x - 5))
    const maxX = Math.min(width - 1, Math.ceil(star.x + 5))
    const minY = Math.max(0, Math.floor(star.y - 5))
    const maxY = Math.min(height - 1, Math.ceil(star.y + 5))
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = Math.abs(x - star.x)
        const dy = Math.abs(y - star.y)
        const d = Math.hypot(dx, dy)
        const spike = Math.exp(-(dx * 1.7 + dy * 0.35)) + Math.exp(-(dy * 1.7 + dx * 0.35))
        const glow = clamp((Math.exp(-(d * d) / (star.r * star.r)) + spike * 0.35) * star.bright, 0, 1)
        if (glow > 0.02) {
          const idx = (y * width + x) * 3
          const tr = star.warm ? 255 : 226
          const tg = star.warm ? 236 : 238
          const tb = star.warm ? 198 : 255
          sceneRgb[idx] = clamp(Math.round(mix(sceneRgb[idx], tr, glow)), 0, 255)
          sceneRgb[idx + 1] = clamp(Math.round(mix(sceneRgb[idx + 1], tg, glow)), 0, 255)
          sceneRgb[idx + 2] = clamp(Math.round(mix(sceneRgb[idx + 2], tb, glow)), 0, 255)
        }
      }
    }
  }

  // 2. Carve puzzle piece RGBA (70x70) BEFORE darkening background holes
  const pieceRgba = new Uint8Array(pieceSize * pieceSize * 4)
  for (let ly = 0; ly < pieceSize; ly++) {
    const sy = targetY + ly
    for (let lx = 0; lx < pieceSize; lx++) {
      const sx = targetX + lx
      const pIdx = (ly * pieceSize + lx) * 4
      const d = jigsawSdf(lx, ly, shape)
      const dShadow = jigsawSdf(lx - 1.5, ly - 2.2, shape)

      if (d < 1.0) {
        const sIdx = (sy * width + sx) * 3
        let r = sceneRgb[sIdx]
        let g = sceneRgb[sIdx + 1]
        let b = sceneRgb[sIdx + 2]

        // Crisp illuminated gold bevel edge along the silhouette contour
        const rimMask = clamp(1 - Math.abs(d + 0.5) / 1.45, 0, 1)
        const isTopLeft = lx + ly < pieceSize
        const bevelColor = isTopLeft ? [246, 224, 184] : [184, 140, 84]
        r = mix(r, bevelColor[0], rimMask * 0.85)
        g = mix(g, bevelColor[1], rimMask * 0.85)
        b = mix(b, bevelColor[2], rimMask * 0.85)

        // Subtle inner highlight boost so the piece reads crisply above the dark hole
        const insideBoost = clamp(-d * 0.08, 0, 1) * 14
        const alpha = Math.round(clamp(0.5 - d, 0, 1) * 255)

        pieceRgba[pIdx] = clamp(Math.round(r + insideBoost), 0, 255)
        pieceRgba[pIdx + 1] = clamp(Math.round(g + insideBoost), 0, 255)
        pieceRgba[pIdx + 2] = clamp(Math.round(b + insideBoost), 0, 255)
        pieceRgba[pIdx + 3] = alpha
      } else if (dShadow < 2.8) {
        // Soft obsidian ambient occlusion drop shadow under the floating piece
        const shadowAlpha = clamp(1 - (dShadow - 0.2) / 2.6, 0, 1) * 0.42
        pieceRgba[pIdx] = 6
        pieceRgba[pIdx + 1] = 5
        pieceRgba[pIdx + 2] = 9
        pieceRgba[pIdx + 3] = Math.round(shadowAlpha * 255)
      } else {
        pieceRgba[pIdx] = 0
        pieceRgba[pIdx + 1] = 0
        pieceRgba[pIdx + 2] = 0
        pieceRgba[pIdx + 3] = 0
      }
    }
  }

  // 3. Punch subtle decoy ghost slot into background (no bright gold rim)
  for (let ly = 0; ly < pieceSize; ly++) {
    const sy = decoyY + ly
    if (sy < 0 || sy >= height) continue
    for (let lx = 0; lx < pieceSize; lx++) {
      const sx = decoyX + lx
      if (sx < 0 || sx >= width) continue
      const d = jigsawSdf(lx, ly, decoyShape)
      if (d < 0.8) {
        const inside = clamp(0.6 - d, 0, 1) * 0.2
        const sIdx = (sy * width + sx) * 3
        sceneRgb[sIdx] = clamp(Math.round(mix(sceneRgb[sIdx], 8, inside)), 0, 255)
        sceneRgb[sIdx + 1] = clamp(Math.round(mix(sceneRgb[sIdx + 1], 7, inside)), 0, 255)
        sceneRgb[sIdx + 2] = clamp(Math.round(mix(sceneRgb[sIdx + 2], 12, inside)), 0, 255)
      }
    }
  }

  // 4. Punch real recessed cutout slot with recessed obsidian depth + brushed gold bevel
  for (let ly = 0; ly < pieceSize; ly++) {
    const sy = targetY + ly
    for (let lx = 0; lx < pieceSize; lx++) {
      const sx = targetX + lx
      const d = jigsawSdf(lx, ly, shape)
      const dInnerShadow = jigsawSdf(lx - 2.0, ly - 2.0, shape)
      const sIdx = (sy * width + sx) * 3

      if (d < 1.2) {
        const holeWeight = clamp(0.5 - d, 0, 1)
        const shadowEdge = d < 0 && dInnerShadow > 0 ? clamp(1 - Math.abs(dInnerShadow) / 2.4, 0, 1) : 0
        // Recess interior to deep obsidian-bronze
        let r = mix(sceneRgb[sIdx], 8, holeWeight * 0.62)
        let g = mix(sceneRgb[sIdx + 1], 7, holeWeight * 0.62)
        let b = mix(sceneRgb[sIdx + 2], 12, holeWeight * 0.62)

        // Deep top-left inner cast shadow inside hole
        r = mix(r, 4, shadowEdge * 0.45)
        g = mix(g, 3, shadowEdge * 0.45)
        b = mix(b, 6, shadowEdge * 0.45)

        // Warm brushed-gold edge highlight along the hole rim
        const rimMask = clamp(1 - Math.abs(d) / 1.35, 0, 1)
        r = mix(r, 218, rimMask * 0.68)
        g = mix(g, 178, rimMask * 0.68)
        b = mix(b, 124, rimMask * 0.68)

        sceneRgb[sIdx] = clamp(Math.round(r), 0, 255)
        sceneRgb[sIdx + 1] = clamp(Math.round(g), 0, 255)
        sceneRgb[sIdx + 2] = clamp(Math.round(b), 0, 255)
      }
    }
  }

  // 5. Encode PNG binaries concurrently using Web Standard CompressionStream
  const [bgPng, piecePng] = await Promise.all([
    encodePng(width, height, sceneRgb, 3),
    encodePng(pieceSize, pieceSize, pieceRgba, 4)
  ])

  const captchaId = randomId(16)
  return {
    challenge: {
      captchaId,
      backgroundImage: `data:image/png;base64,${uint8ToBase64(bgPng)}`,
      pieceImage: `data:image/png;base64,${uint8ToBase64(piecePng)}`,
      width,
      height,
      pieceSize,
      y: targetY,
      expiresIn: SLIDER_CHALLENGE_TTL_SEC
    },
    targetX,
    shape
  }
}

// ---------- Multi-Dimensional Trajectory Anti-Bot Analysis ----------

function meanAndStd(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 0 }
  let sum = 0
  for (const v of values) sum += v
  const mean = sum / values.length
  let sq = 0
  for (const v of values) {
    const diff = v - mean
    sq += diff * diff
  }
  return { mean, std: Math.sqrt(sq / values.length) }
}

/**
 * Validate slider puzzle alignment AND human drag physics:
 * - Position tolerance (+/-5 px)
 * - Duration window [240ms, 15000ms]
 * - Trajectory integrity (monotonic timestamps, continuous start/end, no teleports)
 * - Velocity variation CV & Fitts deceleration
 * - Y-axis micro-tremor & sampling interval jitter
 */
export function analyzeSliderTrail(input: {
  submittedX: number
  targetX: number
  durationMs: number
  trail: SliderTrailPoint[]
  challengeAgeMs?: number
}): TrailAnalysisResult {
  const { submittedX, targetX, durationMs, trail, challengeAgeMs } = input
  const diffX = Math.abs(submittedX - targetX)
  const emptyMetrics = {
    diffX,
    durationMs: Number.isFinite(durationMs) ? durationMs : 0,
    pointCount: Array.isArray(trail) ? trail.length : 0,
    avgSpeed: 0,
    speedCv: 0,
    stdY: 0,
    dtCv: 0
  }

  if (!Number.isFinite(submittedX) || !Number.isFinite(durationMs)) {
    return { ok: false, score: 0, reason: '验证轨迹参数异常', metrics: emptyMetrics }
  }

  if (typeof challengeAgeMs === 'number' && challengeAgeMs < SLIDER_MIN_AGE_MS) {
    return { ok: false, score: 0, reason: '操作速度过快，请重试', metrics: emptyMetrics }
  }

  if (!Array.isArray(trail) || trail.length < SLIDER_MIN_TRAIL_POINTS) {
    return { ok: false, score: 0, reason: '拖拽轨迹过短，请完整拖动滑块', metrics: emptyMetrics }
  }

  if (trail.length > SLIDER_MAX_TRAIL_POINTS) {
    return { ok: false, score: 0, reason: '验证轨迹异常，请重新验证', metrics: emptyMetrics }
  }

  if (durationMs < SLIDER_MIN_DURATION_MS || durationMs > SLIDER_MAX_DURATION_MS) {
    return {
      ok: false,
      score: 0,
      reason: durationMs < SLIDER_MIN_DURATION_MS ? '操作过快，请自然拖动滑块' : '验证操作超时，请重试',
      metrics: emptyMetrics
    }
  }

  for (const pt of trail) {
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y) || !Number.isFinite(pt.t)) {
      return { ok: false, score: 0, reason: '轨迹数据损坏', metrics: emptyMetrics }
    }
    if (pt.t < 0 || pt.x < -8 || pt.x > SLIDER_CAPTCHA_WIDTH) {
      return { ok: false, score: 0, reason: '轨迹坐标超出合法范围', metrics: emptyMetrics }
    }
  }

  // Monotonic timestamps & start/end boundary consistency
  for (let i = 1; i < trail.length; i++) {
    if (trail[i].t < trail[i - 1].t) {
      return { ok: false, score: 0, reason: '轨迹时序异常', metrics: emptyMetrics }
    }
  }

  const first = trail[0]
  const last = trail[trail.length - 1]
  const trailSpan = last.t - first.t

  if (first.x > 18 || Math.abs(last.x - submittedX) > 6) {
    return { ok: false, score: 0, reason: '滑块起止位置异常', metrics: emptyMetrics }
  }

  if (trailSpan < 180 || Math.abs(durationMs - trailSpan) > Math.max(300, durationMs * 0.4)) {
    return { ok: false, score: 0, reason: '轨迹时长与拖动时间不一致', metrics: emptyMetrics }
  }

  // Alignment check (checked after basic structural integrity)
  if (diffX > SLIDER_TOLERANCE_PX) {
    return { ok: false, score: 15, reason: '拼图位置未对齐，请重试', metrics: emptyMetrics }
  }

  // Collect interval speeds, step jumps, and reversals
  const dts: number[] = []
  const speeds: number[] = []
  const ys: number[] = [first.y]
  let maxJumpX = 0
  let movingSteps = 0
  let reversals = 0
  let prevDir = 0

  for (let i = 1; i < trail.length; i++) {
    const dx = trail[i].x - trail[i - 1].x
    const dt = trail[i].t - trail[i - 1].t
    ys.push(trail[i].y)

    if (Math.abs(dx) > maxJumpX) {
      maxJumpX = Math.abs(dx)
    }
    if (Math.abs(dx) > 0.1) {
      movingSteps++
      const dir = dx > 0 ? 1 : -1
      if (prevDir !== 0 && dir !== prevDir) {
        reversals++
      }
      prevDir = dir
    }
    if (dt >= 4) {
      dts.push(dt)
      speeds.push(Math.abs(dx) / (dt / 1000)) // px/s
    }
  }

  const avgSpeed = submittedX / (durationMs / 1000)
  const { mean: meanSpeed, std: stdSpeed } = meanAndStd(speeds)
  const speedCv = meanSpeed > 1 ? stdSpeed / meanSpeed : 0
  const { std: stdY } = meanAndStd(ys)
  const { mean: meanDt, std: stdDt } = meanAndStd(dts)
  const dtCv = meanDt > 0 ? stdDt / meanDt : 0

  const metrics = {
    diffX,
    durationMs,
    pointCount: trail.length,
    avgSpeed: Number(avgSpeed.toFixed(2)),
    speedCv: Number(speedCv.toFixed(4)),
    stdY: Number(stdY.toFixed(4)),
    dtCv: Number(dtCv.toFixed(4))
  }

  if (avgSpeed > 950) {
    return { ok: false, score: 10, reason: '拖动速度异常，请重试', metrics }
  }

  if (movingSteps < 4 || maxJumpX > Math.max(85, submittedX * 0.55)) {
    return { ok: false, score: 12, reason: '检测到跳跃式拖动，请平滑拖动滑块', metrics }
  }

  // Hard reject uniform-velocity linear bots
  if (speedCv < 0.06) {
    return { ok: false, score: 20, reason: '拖动节奏过于均匀，请重新拖动', metrics }
  }

  // Score dimensions (max 100, require >= 60)
  let score = 0

  // 1. Velocity variation (0..28)
  if (speedCv >= 0.32) score += 28
  else if (speedCv >= 0.2) score += 24
  else if (speedCv >= 0.12) score += 18
  else score += 10

  // 2. Fitts' Law deceleration near end (0..18)
  if (speeds.length >= 4) {
    const tailCount = Math.max(2, Math.floor(speeds.length * 0.25))
    const tailMean = meanAndStd(speeds.slice(-tailCount)).mean
    const peakSpeed = Math.max(...speeds)
    if (peakSpeed > 0 && tailMean < peakSpeed * 0.65) {
      score += 18
    } else if (peakSpeed > 0 && tailMean < peakSpeed * 0.85) {
      score += 10
    }
  }

  // 3. Y-axis human micro-tremor (0..26)
  if (stdY >= 0.4 && stdY <= 22) {
    score += 26
  } else if (stdY > 0.05 && stdY < 0.4) {
    score += 16
  } else if (stdY > 22 && stdY <= 48) {
    score += 14
  }

  // 4. Sampling interval irregularity (0..18)
  if (dtCv >= 0.14) score += 18
  else if (dtCv >= 0.07) score += 12
  else if (dtCv >= 0.03) score += 5

  // 5. Micro-correction or natural align dwell (0..10)
  const lastDt = dts.length > 0 ? dts[dts.length - 1] : 0
  if (reversals >= 1 || lastDt >= 28 || trail.length >= 16) {
    score += 10
  }

  // Reject purely synthetic flat scripts with zero Y-tremor AND rigid fixed intervals
  if (stdY < 0.02 && dtCv < 0.05 && score < 70) {
    return { ok: false, score, reason: '行为特征未通过校验，请重试', metrics }
  }

  if (score < 60) {
    return { ok: false, score, reason: '人机特征校验未通过，请重试', metrics }
  }

  return { ok: true, score, metrics }
}

// ---------- Single-Use HMAC Captcha Pass Token Management ----------

interface CaptchaPassPayload {
  pid: string
  cid: string
  ip: string
  iat: number
  exp: number
}

export async function issueCaptchaPass(
  kv: KVNamespace,
  secret: string,
  captchaId: string,
  clientIp: string
): Promise<CaptchaPassResult> {
  const pid = randomId(16)
  const iat = Date.now()
  const exp = iat + SLIDER_PASS_TTL_SEC * 1000
  const payload: CaptchaPassPayload = { pid, cid: captchaId, ip: clientIp, iat, exp }
  const payloadB64 = toBase64Url(JSON.stringify(payload))

  const key = await importCaptchaHmacKey(secret)
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  const captchaToken = `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`

  await kvSetJson(
    kv as KVNamespace,
    CACHE_KEYS.sliderPass(pid),
    { cid: captchaId, ip: clientIp, exp },
    SLIDER_PASS_TTL_SEC
  )

  return {
    captchaToken,
    expiresIn: SLIDER_PASS_TTL_SEC
  }
}

export async function verifyAndConsumeCaptchaPass(
  kv: KVNamespace | undefined,
  secret: string,
  captchaToken: string,
  clientIp: string
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!kv) {
    return { ok: false, reason: '验证存储服务暂不可用，请稍后重试' }
  }
  const token = (captchaToken || '').trim()
  if (!token) {
    return { ok: false, reason: '请先完成滑动拼图验证' }
  }

  const parts = token.split('.')
  if (parts.length !== 2) {
    return { ok: false, reason: '滑动验证凭证无效，请重新验证' }
  }

  const [payloadB64, sigB64] = parts
  try {
    const key = await importCaptchaHmacKey(secret)
    const validSig = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigB64),
      encoder.encode(payloadB64)
    )
    if (!validSig) {
      return { ok: false, reason: '滑动验证签名无效，请重新验证' }
    }

    const parsed = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as CaptchaPassPayload
    if (
      !parsed ||
      !parsed.pid ||
      !parsed.cid ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return { ok: false, reason: '滑动验证已过期，请重新验证' }
    }

    if (parsed.ip !== clientIp) {
      return { ok: false, reason: '登录网络环境变化，请重新完成滑动验证' }
    }

    const passKey = CACHE_KEYS.sliderPass(parsed.pid)
    const stored = await kvGetJson<{ cid: string; ip: string; exp: number }>(kv, passKey)
    if (!stored || stored.cid !== parsed.cid || stored.ip !== clientIp || stored.exp < Date.now()) {
      return { ok: false, reason: '滑动验证凭证已使用或已过期，请重新验证' }
    }

    // Consume immediately so the pass token is strictly single-use
    await kvDelete(kv, passKey)
    return { ok: true }
  } catch {
    return { ok: false, reason: '滑动验证校验失败，请重新验证' }
  }
}

// ---------- Challenge Storage & Per-IP Rate Limit State Machine ----------

async function bumpSlidingCounter(
  kv: KVNamespace | undefined,
  key: string,
  maxCount: number,
  windowSec: number
): Promise<{ allowed: boolean }> {
  if (!kv) return { allowed: true }
  const now = Date.now()
  const existing = await kvGetJson<{ count: number; resetAt: number }>(kv, key)

  if (existing && existing.resetAt > now) {
    if (existing.count >= maxCount) {
      return { allowed: false }
    }
    const remainingSec = Math.max(60, Math.ceil((existing.resetAt - now) / 1000))
    await kvSetJson(kv, key, { count: existing.count + 1, resetAt: existing.resetAt }, remainingSec)
    return { allowed: true }
  }

  await kvSetJson(kv, key, { count: 1, resetAt: now + windowSec * 1000 }, windowSec)
  return { allowed: true }
}

export async function checkAndBumpCaptchaRateLimit(
  kv: KVNamespace | undefined,
  clientIp: string
): Promise<{ allowed: boolean }> {
  return bumpSlidingCounter(
    kv,
    CACHE_KEYS.sliderRateLimit(clientIp),
    SLIDER_RATE_LIMIT_MAX,
    SLIDER_RATE_LIMIT_WINDOW_SEC
  )
}

export async function checkAndBumpCaptchaVerifyRateLimit(
  kv: KVNamespace | undefined,
  clientIp: string
): Promise<{ allowed: boolean }> {
  return bumpSlidingCounter(
    kv,
    CACHE_KEYS.sliderVerifyRateLimit(clientIp),
    SLIDER_VERIFY_RATE_LIMIT_MAX,
    SLIDER_RATE_LIMIT_WINDOW_SEC
  )
}

export async function createStoredSliderCaptcha(
  kv: KVNamespace,
  clientIp: string
): Promise<SliderCaptchaChallenge> {
  const { challenge, targetX } = await generateSliderCaptcha()
  const now = Date.now()
  const stored: StoredCaptchaChallenge = {
    captchaId: challenge.captchaId,
    targetX,
    targetY: challenge.y,
    width: challenge.width,
    height: challenge.height,
    pieceSize: challenge.pieceSize,
    ip: clientIp,
    createdAt: now,
    expiresAt: now + SLIDER_CHALLENGE_TTL_SEC * 1000,
    attempts: 0
  }

  await kvSetJson(
    kv,
    CACHE_KEYS.sliderCaptcha(challenge.captchaId),
    stored,
    SLIDER_CHALLENGE_TTL_SEC
  )
  return challenge
}

export type VerifyChallengeOutcome =
  | {
      ok: true
      data: CaptchaPassResult
      analysis: TrailAnalysisResult
    }
  | {
      ok: false
      status: 400 | 403 | 429
      message: string
      needRefresh: boolean
      attemptsLeft: number
      analysis?: TrailAnalysisResult
    }

export async function verifyStoredSliderCaptcha(
  kv: KVNamespace | undefined,
  secret: string,
  clientIp: string,
  input: {
    captchaId: string
    x: number
    durationMs: number
    trail: SliderTrailPoint[]
  }
): Promise<VerifyChallengeOutcome> {
  if (!kv) {
    return {
      ok: false,
      status: 400,
      message: '验证存储服务暂不可用，请刷新重试',
      needRefresh: true,
      attemptsLeft: 0
    }
  }
  const challengeKey = CACHE_KEYS.sliderCaptcha(input.captchaId)
  const stored = await kvGetJson<StoredCaptchaChallenge>(kv, challengeKey)
  const now = Date.now()

  if (!stored || stored.expiresAt < now) {
    if (stored) {
      await kvDelete(kv, challengeKey)
    }
    return {
      ok: false,
      status: 400,
      message: '验证码已过期，请刷新拼图',
      needRefresh: true,
      attemptsLeft: 0
    }
  }

  if (stored.ip !== clientIp) {
    return {
      ok: false,
      status: 403,
      message: '验证环境与请求来源不一致，请刷新拼图',
      needRefresh: true,
      attemptsLeft: 0
    }
  }

  const analysis = analyzeSliderTrail({
    submittedX: input.x,
    targetX: stored.targetX,
    durationMs: input.durationMs,
    trail: input.trail,
    challengeAgeMs: now - stored.createdAt
  })

  if (!analysis.ok) {
    const nextAttempts = (stored.attempts || 0) + 1
    const attemptsLeft = Math.max(0, SLIDER_MAX_ATTEMPTS - nextAttempts)
    if (nextAttempts >= SLIDER_MAX_ATTEMPTS) {
      await kvDelete(kv, challengeKey)
      return {
        ok: false,
        status: 400,
        message: '验证失败次数过多，已自动为您刷新拼图',
        needRefresh: true,
        attemptsLeft: 0,
        analysis
      }
    }

    const remainingTtl = Math.max(60, Math.ceil((stored.expiresAt - now) / 1000))
    await kvSetJson(kv, challengeKey, { ...stored, attempts: nextAttempts }, remainingTtl)
    return {
      ok: false,
      status: 400,
      message: analysis.reason || '拼图验证未通过，请重试',
      needRefresh: false,
      attemptsLeft,
      analysis
    }
  }

  // Delete challenge once solved and issue single-use signed pass token
  await kvDelete(kv, challengeKey)
  const pass = await issueCaptchaPass(kv, secret, stored.captchaId, clientIp)
  return {
    ok: true,
    data: pass,
    analysis
  }
}
