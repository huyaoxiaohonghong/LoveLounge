import type { PublicCocktailCreation, PublicLoveCard } from '@/api/portal'

const POSTER_W = 960
const POSTER_H = 1280
const SERIF_FONT = "'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif"
const SANS_FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Segoe UI', system-ui, sans-serif"

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#E86A92').replace('#', '')
  if (clean.length !== 6) return `rgba(232, 106, 146, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) return `rgba(232, 106, 146, ${alpha})`
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const lines: string[] = []
  const paragraphs = text.replace(/\r/g, '').split('\n')
  let truncated = false

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx]
    if (lines.length >= maxLines) {
      if (paragraphs.slice(pIdx).some((p) => p.length > 0)) {
        truncated = true
      }
      break
    }
    let current = ''
    const chars = Array.from(para)
    for (let cIdx = 0; cIdx < chars.length; cIdx++) {
      const ch = chars[cIdx]
      const next = current + ch
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current)
        current = ch
        if (lines.length >= maxLines) {
          truncated = true
          break
        }
      } else {
        current = next
      }
    }
    if (truncated) break
    if (current) {
      if (lines.length >= maxLines) {
        truncated = true
        break
      }
      lines.push(current)
    }
  }

  if (lines.length > maxLines) {
    lines.length = maxLines
    truncated = true
  }
  if (truncated && lines.length === maxLines) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`
  }
  return lines
}

function drawVelvetBackdrop(ctx: CanvasRenderingContext2D, accentColor: string) {
  // Base warm espresso obsidian gradient (Nocturne Editorial Salon v2)
  const bg = ctx.createLinearGradient(0, 0, POSTER_W, POSTER_H)
  bg.addColorStop(0, '#141210')
  bg.addColorStop(0.5, '#0C0B0A')
  bg.addColorStop(1, '#12100E')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  // Accent radial glow top-right
  const glow1 = ctx.createRadialGradient(POSTER_W * 0.82, POSTER_H * 0.16, 20, POSTER_W * 0.82, POSTER_H * 0.16, 460)
  glow1.addColorStop(0, hexToRgba(accentColor, 0.22))
  glow1.addColorStop(1, 'rgba(12, 11, 10, 0)')
  ctx.fillStyle = glow1
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  // Champagne radial glow bottom-left
  const glow2 = ctx.createRadialGradient(POSTER_W * 0.18, POSTER_H * 0.84, 20, POSTER_W * 0.18, POSTER_H * 0.84, 420)
  glow2.addColorStop(0, 'rgba(216, 178, 124, 0.14)')
  glow2.addColorStop(1, 'rgba(12, 11, 10, 0)')
  ctx.fillStyle = glow2
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  // Subtle deterministic starfield dots
  for (let i = 0; i < 64; i++) {
    const sx = ((i * 173 + 47) % (POSTER_W - 80)) + 40
    const sy = ((i * 257 + 89) % (POSTER_H - 80)) + 40
    const r = (i % 3) * 0.65 + 0.8
    ctx.fillStyle = i % 4 === 0 ? 'rgba(216, 178, 124, 0.42)' : 'rgba(244, 237, 227, 0.22)'
    ctx.beginPath()
    ctx.arc(sx, sy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Outer & inner champagne stationery frame
  ctx.strokeStyle = 'rgba(216, 178, 124, 0.36)'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 42, 42, POSTER_W - 84, POSTER_H - 84, 24)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(216, 178, 124, 0.16)'
  ctx.lineWidth = 1.2
  drawRoundedRect(ctx, 58, 58, POSTER_W - 116, POSTER_H - 116, 16)
  ctx.stroke()

  // Corner ticks
  const tick = 22
  ctx.strokeStyle = 'rgba(216, 178, 124, 0.65)'
  ctx.lineWidth = 2
  const corners = [
    [74, 74, 1, 1],
    [POSTER_W - 74, 74, -1, 1],
    [74, POSTER_H - 74, 1, -1],
    [POSTER_W - 74, POSTER_H - 74, -1, -1]
  ]
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath()
    ctx.moveTo(cx + dx * tick, cy)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx, cy + dy * tick)
    ctx.stroke()
  }
}

function drawGlasswareIllustration(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseEn: string,
  baseColor: string
) {
  const lower = (baseEn || '').toLowerCase()
  const variant =
    lower.includes('whiskey') || lower.includes('brandy')
      ? 'rocks'
      : lower.includes('rum') || lower.includes('tequila')
        ? 'highball'
        : 'coupe'

  ctx.save()
  ctx.translate(cx, cy)

  // Soft halo behind glass
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 130)
  halo.addColorStop(0, hexToRgba(baseColor, 0.34))
  halo.addColorStop(1, 'rgba(9, 8, 15, 0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 130, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(230, 184, 125, 0.88)'
  ctx.lineWidth = 4
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  if (variant === 'rocks') {
    // Liquid
    const liq = ctx.createLinearGradient(0, -10, 0, 82)
    liq.addColorStop(0, hexToRgba(baseColor, 0.86))
    liq.addColorStop(1, 'rgba(139, 69, 19, 0.72)')
    ctx.fillStyle = liq
    ctx.beginPath()
    ctx.moveTo(-58, -6)
    ctx.lineTo(58, -6)
    ctx.lineTo(50, 76)
    ctx.lineTo(-50, 76)
    ctx.closePath()
    ctx.fill()

    // Ice cube
    ctx.save()
    ctx.rotate(-0.18)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'
    ctx.lineWidth = 2
    drawRoundedRect(ctx, -26, 6, 48, 44, 8)
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Glass rim
    ctx.strokeStyle = 'rgba(230, 184, 125, 0.88)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-66, -64)
    ctx.lineTo(66, -64)
    ctx.lineTo(52, 80)
    ctx.lineTo(-52, 80)
    ctx.closePath()
    ctx.stroke()
  } else if (variant === 'highball') {
    // Straw + lime garnish
    ctx.beginPath()
    ctx.moveTo(34, -108)
    ctx.lineTo(2, 72)
    ctx.stroke()

    ctx.fillStyle = 'rgba(230, 184, 125, 0.22)'
    ctx.beginPath()
    ctx.arc(46, -68, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Liquid
    const liq = ctx.createLinearGradient(0, -44, 0, 82)
    liq.addColorStop(0, hexToRgba(baseColor, 0.82))
    liq.addColorStop(1, 'rgba(232, 106, 146, 0.72)')
    ctx.fillStyle = liq
    ctx.beginPath()
    ctx.moveTo(-42, -40)
    ctx.lineTo(42, -40)
    ctx.lineTo(36, 80)
    ctx.lineTo(-36, 80)
    ctx.closePath()
    ctx.fill()

    // Bubbles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    for (const [bx, by, br] of [
      [-14, -8, 4.5],
      [12, 22, 3.6],
      [-6, 48, 5]
    ]) {
      ctx.beginPath()
      ctx.arc(bx, by, br, 0, Math.PI * 2)
      ctx.fill()
    }

    // Tall glass
    ctx.beginPath()
    ctx.moveTo(-46, -80)
    ctx.lineTo(46, -80)
    ctx.lineTo(38, 84)
    ctx.lineTo(-38, 84)
    ctx.closePath()
    ctx.stroke()
  } else {
    // Coupe / Martini
    const liq = ctx.createLinearGradient(-56, -42, 56, 12)
    liq.addColorStop(0, hexToRgba(baseColor, 0.86))
    liq.addColorStop(1, 'rgba(232, 106, 146, 0.78)')
    ctx.fillStyle = liq
    ctx.beginPath()
    ctx.moveTo(-58, -44)
    ctx.lineTo(58, -44)
    ctx.lineTo(0, 12)
    ctx.closePath()
    ctx.fill()

    // Pick + cherry
    ctx.beginPath()
    ctx.moveTo(34, -92)
    ctx.lineTo(-14, -4)
    ctx.stroke()
    ctx.fillStyle = '#E86A92'
    ctx.beginPath()
    ctx.arc(26, -58, 10.5, 0, Math.PI * 2)
    ctx.fill()

    // Martini silhouette
    ctx.beginPath()
    ctx.moveTo(-82, -68)
    ctx.lineTo(82, -68)
    ctx.lineTo(7, 16)
    ctx.lineTo(7, 84)
    ctx.lineTo(48, 84)
    ctx.lineTo(48, 92)
    ctx.lineTo(-48, 92)
    ctx.lineTo(-48, 84)
    ctx.lineTo(-7, 84)
    ctx.lineTo(-7, 16)
    ctx.closePath()
    ctx.stroke()
  }

  ctx.restore()
}

function loadImageSafe(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('海报生成失败'))
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      resolve()
    }, 'image/png')
  })
}

function getStyleLabel(style: string): string {
  const map: Record<string, string> = {
    romantic: '浪漫风格',
    elegant: '优雅风格',
    cute: '可爱风格',
    simple: '简约风格'
  }
  return map[style] || '浪漫风格'
}

export async function downloadLoveCardPoster(card: PublicLoveCard, siteName = 'LoveLounge') {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {})
  }

  const canvas = document.createElement('canvas')
  canvas.width = POSTER_W
  canvas.height = POSTER_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 Canvas 海报导出')

  const accent = card.backgroundColor || '#E86A92'
  drawVelvetBackdrop(ctx, accent)

  // Header Edition
  ctx.fillStyle = '#E6B87D'
  ctx.font = `600 19px ${SANS_FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`${siteName.toUpperCase()} · STARLIGHT STATIONERY`, POSTER_W / 2, 134)

  // Thin divider
  ctx.strokeStyle = 'rgba(230, 184, 125, 0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(220, 162)
  ctx.lineTo(POSTER_W - 220, 162)
  ctx.stroke()

  // Recipient
  ctx.fillStyle = '#F5EFE6'
  ctx.font = `600 32px ${SERIF_FONT}`
  ctx.fillText(`DEAR · ${card.recipientName || '远方的你'}`, POSTER_W / 2, 240)

  // Style pill
  const styleText = getStyleLabel(card.cardStyle)
  ctx.font = `500 18px ${SANS_FONT}`
  const pillW = ctx.measureText(styleText).width + 44
  ctx.fillStyle = hexToRgba(accent, 0.2)
  ctx.strokeStyle = hexToRgba(accent, 0.6)
  ctx.lineWidth = 1.5
  drawRoundedRect(ctx, (POSTER_W - pillW) / 2, 266, pillW, 38, 19)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#F5EFE6'
  ctx.fillText(styleText, POSTER_W / 2, 291)

  // Inner Letter Card
  ctx.fillStyle = 'rgba(20, 17, 32, 0.78)'
  ctx.strokeStyle = 'rgba(230, 184, 125, 0.24)'
  ctx.lineWidth = 1.5
  drawRoundedRect(ctx, 108, 344, POSTER_W - 216, 540, 26)
  ctx.fill()
  ctx.stroke()

  // Quote ornament
  ctx.fillStyle = 'rgba(230, 184, 125, 0.28)'
  ctx.font = `700 116px ${SERIF_FONT}`
  ctx.textAlign = 'left'
  ctx.fillText('“', 140, 444)

  // Wrapped letter content
  ctx.fillStyle = '#F5EFE6'
  ctx.font = `500 34px ${SERIF_FONT}`
  ctx.textAlign = 'left'
  const lines = wrapTextLines(ctx, card.content, POSTER_W - 300, 8)
  const lineH = 58
  const startY = Math.max(460, 595 - (lines.length * lineH) / 2)
  lines.forEach((line, idx) => {
    ctx.fillText(line, 152, startY + idx * lineH)
  })

  // Wax Seal emblem
  const sealX = POSTER_W - 184
  const sealY = 824
  const sealGrad = ctx.createRadialGradient(sealX - 10, sealY - 10, 6, sealX, sealY, 42)
  sealGrad.addColorStop(0, accent)
  sealGrad.addColorStop(1, '#6C1D3D')
  ctx.fillStyle = sealGrad
  ctx.beginPath()
  ctx.arc(sealX, sealY, 40, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(230, 184, 125, 0.55)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(sealX, sealY, 33, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `600 28px ${SANS_FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('♥', sealX, sealY + 10)

  // Signature inside card
  ctx.textAlign = 'left'
  ctx.fillStyle = '#E6B87D'
  ctx.font = `500 24px ${SERIF_FONT}`
  ctx.fillText(`—— ${card.senderName}`, 152, 826)
  if (card.createTime) {
    ctx.fillStyle = '#A69EB5'
    ctx.font = `400 17px ${SANS_FONT}`
    ctx.fillText(card.createTime.slice(0, 10), 152, 858)
  }

  // Optional paired cocktail teaser
  if (card.pairedCocktail) {
    ctx.fillStyle = 'rgba(230, 184, 125, 0.1)'
    ctx.strokeStyle = 'rgba(230, 184, 125, 0.28)'
    ctx.lineWidth = 1.2
    drawRoundedRect(ctx, 108, 920, POSTER_W - 216, 78, 18)
    ctx.fill()
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#E6B87D'
    ctx.font = `500 20px ${SANS_FONT}`
    ctx.fillText(
      `✦ 佐酒推荐：${card.pairedCocktail.name}（${card.pairedCocktail.baseName}特调）`,
      POSTER_W / 2,
      966
    )
  }

  // Footer Brand & Direct Share URL
  ctx.textAlign = 'center'
  ctx.fillStyle = '#F5EFE6'
  ctx.font = `600 24px ${SERIF_FONT}`
  ctx.fillText(`${siteName} · 恋与酒歌`, POSTER_W / 2, 1112)

  ctx.fillStyle = '#A69EB5'
  ctx.font = `400 18px ${SANS_FONT}`
  ctx.fillText(`在星河与微醺之间，收藏每一封心动`, POSTER_W / 2, 1148)

  const shareUrl = `${window.location.origin}/?card=${card.id}`
  ctx.fillStyle = 'rgba(230, 184, 125, 0.82)'
  ctx.font = `500 17px ${SANS_FONT}`
  ctx.fillText(shareUrl, POSTER_W / 2, 1184)

  await triggerCanvasDownload(canvas, `lovelounge-letter-${card.id}.png`)
}

export async function downloadCocktailPoster(
  drink: PublicCocktailCreation,
  siteName = 'LoveLounge',
  resolvedImageUrl = ''
) {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {})
  }

  const canvas = document.createElement('canvas')
  canvas.width = POSTER_W
  canvas.height = POSTER_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 Canvas 海报导出')

  const accent = drink.baseColor && drink.baseColor !== '#FFFFFF' ? drink.baseColor : '#E6B87D'
  drawVelvetBackdrop(ctx, accent)

  // Header
  ctx.fillStyle = '#E6B87D'
  ctx.font = `600 19px ${SANS_FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`${siteName.toUpperCase()} · SPEAKEASY TASTING MENU`, POSTER_W / 2, 128)

  // Artwork Frame: inspect image orientation first so portrait 3:4 bespoke posters never crop
  const loadedImg = resolvedImageUrl ? await loadImageSafe(resolvedImageUrl) : null
  const isPortraitPoster = Boolean(loadedImg && loadedImg.height > loadedImg.width)

  if (isPortraitPoster && loadedImg) {
    // Two-column collector tasting header: Left 3:4 museum poster frame + Right editorial copy
    const frameX = 108
    const frameY = 162
    const frameW = 345
    const frameH = 460 // exact 3:4

    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 14
    ctx.fillStyle = '#0C0B0A'
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 18)
    ctx.fill()
    ctx.restore()

    ctx.save()
    drawRoundedRect(ctx, frameX + 2, frameY + 2, frameW - 4, frameH - 4, 16)
    ctx.clip()
    const scale = Math.max((frameW - 4) / loadedImg.width, (frameH - 4) / loadedImg.height)
    const dw = loadedImg.width * scale
    const dh = loadedImg.height * scale
    ctx.drawImage(
      loadedImg,
      frameX + 2 + (frameW - 4 - dw) / 2,
      frameY + 2 + (frameH - 4 - dh) / 2,
      dw,
      dh
    )
    ctx.restore()

    ctx.strokeStyle = 'rgba(216, 178, 124, 0.52)'
    ctx.lineWidth = 2
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 18)
    ctx.stroke()

    // Right Editorial Info Column
    const copyX = 486
    const copyMaxW = POSTER_W - 108 - copyX // 366px
    ctx.textAlign = 'left'

    ctx.fillStyle = '#D8B27C'
    ctx.font = `600 16px ${SANS_FONT}`
    ctx.fillText(
      `${drink.baseNameEn.toUpperCase() || 'SPIRIT'} · ${drink.alcoholContent}% ABV`,
      copyX,
      206
    )

    ctx.fillStyle = '#F4EDE3'
    ctx.font = `700 40px ${SERIF_FONT}`
    const titleLines = wrapTextLines(ctx, drink.name, copyMaxW, 2)
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, copyX, 266 + idx * 52)
    })

    const afterTitleY = 266 + Math.max(1, titleLines.length - 1) * 52
    ctx.fillStyle = '#B3A89A'
    ctx.font = `500 18px ${SANS_FONT}`
    ctx.fillText(`${drink.baseName} · 调酒师 ${drink.creatorName}`, copyX, afterTitleY + 42)

    ctx.strokeStyle = 'rgba(216, 178, 124, 0.25)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(copyX, afterTitleY + 66)
    ctx.lineTo(POSTER_W - 108, afterTitleY + 66)
    ctx.stroke()

    ctx.fillStyle = 'rgba(244, 237, 227, 0.86)'
    ctx.font = `400 21px ${SERIF_FONT}`
    const descLines = wrapTextLines(
      ctx,
      drink.description || '一杯在深夜星河下缓缓绽放的微醺特调。',
      copyMaxW,
      6
    )
    descLines.forEach((line, idx) => {
      ctx.fillText(line, copyX, afterTitleY + 112 + idx * 36)
    })

    // Recipe Sheet Box cleanly below collector frame
    const boxY = 668
    const boxH = 260
    ctx.fillStyle = 'rgba(20, 18, 16, 0.88)'
    ctx.strokeStyle = 'rgba(216, 178, 124, 0.24)'
    ctx.lineWidth = 1.4
    drawRoundedRect(ctx, 108, boxY, POSTER_W - 216, boxH, 20)
    ctx.fill()
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#D8B27C'
    ctx.font = `600 18px ${SANS_FONT}`
    ctx.fillText('特调配方手记 · RECIPE PROPORTIONS', 142, boxY + 44)

    const recipeItems = [
      { name: `基酒 · ${drink.baseName}`, amount: `${drink.alcoholContent}% ABV` },
      ...drink.ingredients.slice(0, 5).map((ing) => ({
        name: ing.name || '特调配料',
        amount: `${ing.amount} ${ing.unit}`
      }))
    ]

    recipeItems.forEach((row, idx) => {
      const ry = boxY + 88 + idx * 31
      ctx.fillStyle = '#F4EDE3'
      ctx.font = `400 19px ${SANS_FONT}`
      ctx.textAlign = 'left'
      ctx.fillText(row.name, 142, ry)
      ctx.fillStyle = '#D8B27C'
      ctx.textAlign = 'right'
      ctx.fillText(row.amount, POSTER_W - 142, ry)
    })

    if (drink.pairedCard) {
      ctx.textAlign = 'center'
      ctx.fillStyle = '#E395A6'
      ctx.font = `400 20px ${SERIF_FONT}`
      const excerpt = `♥ 相伴信笺：“${drink.pairedCard.excerpt.slice(0, 34)}${drink.pairedCard.excerpt.length > 34 ? '…' : ''}”`
      ctx.fillText(excerpt, POSTER_W / 2, 985)
    }
  } else {
    // Original centered layout for fallback vector glassware or landscape uploads
    const artX = 108
    const artY = 160
    const artW = POSTER_W - 216
    const artH = 340
    ctx.fillStyle = 'rgba(18, 15, 30, 0.92)'
    ctx.strokeStyle = 'rgba(230, 184, 125, 0.25)'
    ctx.lineWidth = 1.5
    drawRoundedRect(ctx, artX, artY, artW, artH, 24)
    ctx.fill()
    ctx.stroke()

    let drawnPhoto = false
    if (loadedImg) {
      ctx.save()
      drawRoundedRect(ctx, artX + 2, artY + 2, artW - 4, artH - 4, 22)
      ctx.clip()
      const scale = Math.max(artW / loadedImg.width, artH / loadedImg.height)
      const dw = loadedImg.width * scale
      const dh = loadedImg.height * scale
      ctx.drawImage(loadedImg, artX + (artW - dw) / 2, artY + (artH - dh) / 2, dw, dh)
      ctx.restore()
      drawnPhoto = true
    }
    if (!drawnPhoto) {
      drawGlasswareIllustration(ctx, POSTER_W / 2, artY + artH / 2 + 6, drink.baseNameEn, accent)
    }

    // Title & Spirit Pill
    ctx.fillStyle = '#F5EFE6'
    ctx.font = `700 42px ${SERIF_FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(drink.name, POSTER_W / 2, 568)

    ctx.fillStyle = '#E6B87D'
    ctx.font = `500 20px ${SANS_FONT}`
    ctx.fillText(
      `${drink.baseName} · ${drink.baseNameEn} · ${drink.alcoholContent}% ABV`,
      POSTER_W / 2,
      608
    )

    // Description
    ctx.fillStyle = 'rgba(245, 239, 230, 0.82)'
    ctx.font = `400 22px ${SERIF_FONT}`
    const descLines = wrapTextLines(
      ctx,
      drink.description || '一杯在深夜星河下缓缓绽放的微醺特调。',
      POSTER_W - 260,
      3
    )
    descLines.forEach((line, idx) => {
      ctx.fillText(line, POSTER_W / 2, 658 + idx * 36)
    })

    // Recipe Sheet Box
    const boxY = 776
    const boxH = 224
    ctx.fillStyle = 'rgba(20, 17, 32, 0.82)'
    ctx.strokeStyle = 'rgba(230, 184, 125, 0.22)'
    ctx.lineWidth = 1.4
    drawRoundedRect(ctx, 108, boxY, POSTER_W - 216, boxH, 22)
    ctx.fill()
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#E6B87D'
    ctx.font = `600 18px ${SANS_FONT}`
    ctx.fillText('特调配方手记 · RECIPE PROPORTIONS', 142, boxY + 42)

    const recipeItems = [
      { name: `基酒 · ${drink.baseName}`, amount: `${drink.alcoholContent}% ABV` },
      ...drink.ingredients.slice(0, 4).map((ing) => ({
        name: ing.name || '特调配料',
        amount: `${ing.amount} ${ing.unit}`
      }))
    ]

    recipeItems.forEach((row, idx) => {
      const ry = boxY + 84 + idx * 30
      ctx.fillStyle = '#F5EFE6'
      ctx.font = `400 19px ${SANS_FONT}`
      ctx.textAlign = 'left'
      ctx.fillText(row.name, 142, ry)
      ctx.fillStyle = '#E6B87D'
      ctx.textAlign = 'right'
      ctx.fillText(row.amount, POSTER_W - 142, ry)
    })

    // Paired Card Quote if linked
    if (drink.pairedCard) {
      ctx.textAlign = 'center'
      ctx.fillStyle = '#F59BB8'
      ctx.font = `400 19px ${SERIF_FONT}`
      const excerpt = `♥ 相伴信笺：“${drink.pairedCard.excerpt.slice(0, 34)}${drink.pairedCard.excerpt.length > 34 ? '…' : ''}”`
      ctx.fillText(excerpt, POSTER_W / 2, 1048)
    }
  }

  // Footer
  ctx.textAlign = 'center'
  ctx.fillStyle = '#F5EFE6'
  ctx.font = `600 23px ${SERIF_FONT}`
  ctx.fillText(`${siteName} · 调酒师 ${drink.creatorName}`, POSTER_W / 2, 1126)

  const shareUrl = `${window.location.origin}/?cocktail=${drink.id}`
  ctx.fillStyle = 'rgba(230, 184, 125, 0.84)'
  ctx.font = `500 17px ${SANS_FONT}`
  ctx.fillText(shareUrl, POSTER_W / 2, 1168)

  await triggerCanvasDownload(canvas, `lovelounge-cocktail-${drink.id}.png`)
}
