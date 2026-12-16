import { describe, it, expect } from 'vitest'
import { inflateSync } from 'node:zlib'
import type { SliderTrailPoint } from '@lovelounge/shared'
import {
  analyzeSliderTrail,
  encodePng,
  generateSliderCaptcha,
  issueCaptchaPass,
  jigsawSdf,
  SLIDER_CAPTCHA_HEIGHT,
  SLIDER_CAPTCHA_WIDTH,
  SLIDER_PIECE_SIZE,
  verifyAndConsumeCaptchaPass
} from '../src/lib/sliderCaptcha'

function createTestKV(): KVNamespace {
  const store = new Map<string, string>()
  return {
    async get(key: string, type?: string) {
      const raw = store.get(key)
      if (raw === undefined) return null
      return type === 'json' ? JSON.parse(raw) : raw
    },
    async put(key: string, value: string, options?: KVNamespacePutOptions) {
      if (options?.expirationTtl !== undefined && options.expirationTtl < 60) {
        throw new Error(`Invalid TTL < 60: ${options.expirationTtl}`)
      }
      store.set(key, String(value))
    },
    async delete(key: string) {
      store.delete(key)
    }
  } as unknown as KVNamespace
}

function parsePngHeaderAndIdat(dataUrl: string) {
  expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true)
  const b64 = dataUrl.slice('data:image/png;base64,'.length)
  const bytes = Uint8Array.from(Buffer.from(b64, 'base64'))

  // PNG magic header
  expect(Array.from(bytes.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10])

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 0
  const idatParts: Uint8Array[] = []
  let hasIend = false

  while (offset < bytes.length) {
    const len = view.getUint32(offset, false)
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    )
    const data = bytes.subarray(offset + 8, offset + 8 + len)
    if (type === 'IHDR') {
      const ihdrView = new DataView(data.buffer, data.byteOffset, data.byteLength)
      width = ihdrView.getUint32(0, false)
      height = ihdrView.getUint32(4, false)
      colorType = data[9]
    } else if (type === 'IDAT') {
      idatParts.push(data)
    } else if (type === 'IEND') {
      hasIend = true
      break
    }
    offset += 12 + len
  }

  expect(hasIend).toBe(true)
  const rawIdat = inflateSync(Buffer.concat(idatParts))
  return { width, height, colorType, rawIdat }
}

/**
 * Generates a realistic human drag trajectory using non-linear Fitts acceleration/deceleration,
 * small vertical hand micro-tremor, and variable sampling intervals.
 */
function buildHumanTrail(targetX: number, durationMs = 760): { x: number; durationMs: number; trail: SliderTrailPoint[] } {
  const steps = 28
  const trail: SliderTrailPoint[] = [{ x: 0, y: 0, t: 0 }]
  let elapsed = 0

  for (let i = 1; i <= steps; i++) {
    const p = i / steps
    // Ease-out cubic with slight overshoot/settle near end
    const baseProgress = 1 - Math.pow(1 - p, 2.6)
    const wobble = Math.sin(p * Math.PI * 3) * (1 - p) * 1.6
    const x = Number(Math.min(SLIDER_CAPTCHA_WIDTH, Math.max(0, targetX * baseProgress + wobble)).toFixed(2))
    const y = Number((Math.sin(p * 8.4) * 2.4 + Math.cos(p * 17.1) * 0.9).toFixed(2))

    // Non-uniform frame cadence (shorter in mid-glide, longer hesitate near start/end)
    const dtWeight = p < 0.2 || p > 0.8 ? 1.5 : 0.72
    const stepMs = Math.round((durationMs / steps) * dtWeight + ((i * 7) % 9))
    elapsed += stepMs
    trail.push({ x, y, t: elapsed })
  }

  const finalX = Number(targetX.toFixed(2))
  trail[trail.length - 1] = {
    x: finalX,
    y: trail[trail.length - 1].y,
    t: trail[trail.length - 1].t + 36
  }
  const totalDuration = trail[trail.length - 1].t
  return { x: finalX, durationMs: totalDuration, trail }
}

describe('Slider Captcha Algorithm Engine', () => {
  it('generates valid PNG background (320x160 RGB) and transparent jigsaw piece (70x70 RGBA)', async () => {
    const { challenge, targetX, shape } = await generateSliderCaptcha()

    expect(challenge.captchaId.length).toBeGreaterThanOrEqual(16)
    expect(challenge.width).toBe(SLIDER_CAPTCHA_WIDTH)
    expect(challenge.height).toBe(SLIDER_CAPTCHA_HEIGHT)
    expect(challenge.pieceSize).toBe(SLIDER_PIECE_SIZE)
    expect(targetX).toBeGreaterThanOrEqual(96)
    expect(targetX).toBeLessThanOrEqual(234)
    expect(challenge.y).toBeGreaterThanOrEqual(18)
    expect(challenge.y).toBeLessThanOrEqual(72)
    expect(challenge.expiresIn).toBe(180)
    // Secret coordinate must never leak in public challenge object
    expect('targetX' in challenge).toBe(false)

    // Verify jigsaw SDF bounds
    expect(jigsawSdf(35, 35, shape)).toBeLessThan(0)
    expect(jigsawSdf(1, 1, shape)).toBeGreaterThan(0)

    const bg = parsePngHeaderAndIdat(challenge.backgroundImage)
    expect(bg.width).toBe(320)
    expect(bg.height).toBe(160)
    expect(bg.colorType).toBe(2) // RGB
    expect(bg.rawIdat.length).toBe(160 * (1 + 320 * 3))

    const piece = parsePngHeaderAndIdat(challenge.pieceImage)
    expect(piece.width).toBe(70)
    expect(piece.height).toBe(70)
    expect(piece.colorType).toBe(6) // RGBA
    expect(piece.rawIdat.length).toBe(70 * (1 + 70 * 4))

    // Confirm corner pixel (0,0) has alpha === 0 and center pixel (35,35) has alpha === 255
    const rowStride = 1 + 70 * 4
    const cornerAlpha = piece.rawIdat[1 + 3]
    const centerAlpha = piece.rawIdat[35 * rowStride + 1 + 35 * 4 + 3]
    expect(cornerAlpha).toBe(0)
    expect(centerAlpha).toBe(255)
  })

  it('rejects malformed PNG buffers cleanly', async () => {
    await expect(encodePng(10, 10, new Uint8Array(5), 3)).rejects.toThrow(/Invalid pixel buffer length/)
  })

  it('accepts realistic human drag trajectories within +/-5px tolerance', () => {
    const targetX = 168
    const exact = buildHumanTrail(targetX)
    const exactRes = analyzeSliderTrail({
      submittedX: exact.x,
      targetX,
      durationMs: exact.durationMs,
      trail: exact.trail,
      challengeAgeMs: 900
    })
    expect(exactRes.ok).toBe(true)
    expect(exactRes.score).toBeGreaterThanOrEqual(60)

    const offByFour = buildHumanTrail(targetX + 4)
    expect(
      analyzeSliderTrail({
        submittedX: offByFour.x,
        targetX,
        durationMs: offByFour.durationMs,
        trail: offByFour.trail,
        challengeAgeMs: 850
      }).ok
    ).toBe(true)

    const offBySeven = buildHumanTrail(targetX + 7)
    const missRes = analyzeSliderTrail({
      submittedX: offBySeven.x,
      targetX,
      durationMs: offBySeven.durationMs,
      trail: offBySeven.trail,
      challengeAgeMs: 850
    })
    expect(missRes.ok).toBe(false)
    expect(missRes.reason).toMatch(/对齐/)
  })

  it('blocks linear uniform bots, teleportation, superhuman speed, and too-fresh replies', () => {
    const targetX = 150

    // 1. Challenge solved unrealistically fast (< 180ms age)
    const human = buildHumanTrail(targetX)
    expect(
      analyzeSliderTrail({
        submittedX: human.x,
        targetX,
        durationMs: human.durationMs,
        trail: human.trail,
        challengeAgeMs: 50
      }).ok
    ).toBe(false)

    // 2. Linear constant-velocity synthetic bot (y=0, equal dx, fixed dt=20ms)
    const linearTrail: SliderTrailPoint[] = []
    for (let i = 0; i <= 25; i++) {
      linearTrail.push({ x: (targetX / 25) * i, y: 0, t: i * 20 })
    }
    const linearRes = analyzeSliderTrail({
      submittedX: targetX,
      targetX,
      durationMs: 500,
      trail: linearTrail,
      challengeAgeMs: 1000
    })
    expect(linearRes.ok).toBe(false)

    // 3. Teleportation jump (0 -> 148 in one step)
    const teleportTrail: SliderTrailPoint[] = [
      { x: 0, y: 0, t: 0 },
      { x: 1, y: 1, t: 80 },
      { x: 2, y: 1, t: 160 },
      { x: 146, y: 2, t: 220 },
      { x: 148, y: 2, t: 290 },
      { x: 150, y: 2, t: 360 }
    ]
    expect(
      analyzeSliderTrail({
        submittedX: 150,
        targetX,
        durationMs: 360,
        trail: teleportTrail,
        challengeAgeMs: 800
      }).ok
    ).toBe(false)

    // 4. Superhuman drag speed (< 240ms total / > 950 px/s)
    const fastTrail: SliderTrailPoint[] = [
      { x: 0, y: 0, t: 0 },
      { x: 18, y: 1.2, t: 22 },
      { x: 52, y: 2.1, t: 48 },
      { x: 98, y: 1.8, t: 74 },
      { x: 146, y: 0.9, t: 102 },
      { x: 192, y: 1.4, t: 130 },
      { x: 220, y: 1.6, t: 160 }
    ]
    expect(
      analyzeSliderTrail({
        submittedX: 220,
        targetX: 220,
        durationMs: 160,
        trail: fastTrail,
        challengeAgeMs: 800
      }).ok
    ).toBe(false)

    // 5. Non-monotonic timestamps
    const badTime = buildHumanTrail(targetX)
    badTime.trail[4].t = badTime.trail[2].t - 10
    expect(
      analyzeSliderTrail({
        submittedX: badTime.x,
        targetX,
        durationMs: badTime.durationMs,
        trail: badTime.trail,
        challengeAgeMs: 800
      }).ok
    ).toBe(false)
  })

  it('issues HMAC-signed single-use captcha pass tokens pinned to client IP', async () => {
    const kv = createTestKV()
    const secret = 'test-hmac-secret-at-least-32-chars'
    const pass = await issueCaptchaPass(kv, secret, 'captcha-123', '203.0.113.5')

    expect(pass.captchaToken).toContain('.')
    expect(pass.expiresIn).toBe(120)

    // Wrong IP is rejected (without consuming? wait: signature passes, IP mismatch rejects before delete!)
    const wrongIp = await verifyAndConsumeCaptchaPass(kv, secret, pass.captchaToken, '203.0.113.99')
    expect(wrongIp.ok).toBe(false)

    // Tampered token signature is rejected
    const tampered = await verifyAndConsumeCaptchaPass(
      kv,
      secret,
      `${pass.captchaToken}x`,
      '203.0.113.5'
    )
    expect(tampered.ok).toBe(false)

    // Valid token + matching IP succeeds once
    const firstUse = await verifyAndConsumeCaptchaPass(kv, secret, pass.captchaToken, '203.0.113.5')
    expect(firstUse.ok).toBe(true)

    // Replay with exact same token must be rejected
    const replay = await verifyAndConsumeCaptchaPass(kv, secret, pass.captchaToken, '203.0.113.5')
    expect(replay.ok).toBe(false)
  })
})
