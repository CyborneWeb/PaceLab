import {
  formatActivityPrimaryMetric,
  formatDuration,
  type ActivityItem,
} from '../data/mockRuns'

export type ShareAspectRatio = 'story' | 'portrait' | 'square' | 'landscape'
export type ShareSurfaceTheme = 'paper' | 'carbon' | 'vermilion' | 'transparent' | 'photo'
export type ShareLayoutStyle = 'monograph' | 'minimal' | 'ledger'
export type ShareFontStyle = 'editorial' | 'sans' | 'mono'

export type ShareMetricKey =
  | 'distance'
  | 'pace'
  | 'duration'
  | 'hr'
  | 'elevation'
  | 'cadence'

export interface ShareCardConfig {
  aspect: ShareAspectRatio
  surface: ShareSurfaceTheme
  layout: ShareLayoutStyle
  fontStyle: ShareFontStyle
  accentColor: string
  photoInkMode: 'light' | 'dark'
  photoDimPct: number
  routeStrokeWidth: number
  customTitle: string
  customSubtitle: string
  customCaption: string
  metrics: Record<ShareMetricKey, boolean>
  showRoute: boolean
  showElevation: boolean
  showZones: boolean
  showCoordinates: boolean
  showWatermark: boolean
}

export const ASPECT_PRESETS: Array<{
  id: ShareAspectRatio
  label: string
  ratioLabel: string
  width: number
  height: number
}> = [
  { id: 'story', label: 'Story', ratioLabel: '9:16', width: 1080, height: 1920 },
  { id: 'portrait', label: 'Portrait', ratioLabel: '4:5', width: 1080, height: 1350 },
  { id: 'square', label: 'Square', ratioLabel: '1:1', width: 1080, height: 1080 },
  { id: 'landscape', label: 'Landscape', ratioLabel: '16:9', width: 1600, height: 900 },
]

export const ACCENT_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Signal Vermilion', value: '#C83219' },
  { label: 'Printer Black', value: '#141311' },
  { label: 'Chalk White', value: '#F5F2EA' },
  { label: 'Forest Oxide', value: '#1C6B4A' },
  { label: 'Cobalt Print', value: '#234E8E' },
  { label: 'Raw Ochre', value: '#B57B1B' },
]

export function createDefaultShareConfig(activity: ActivityItem): ShareCardConfig {
  return {
    aspect: 'portrait',
    surface: 'paper',
    layout: 'monograph',
    fontStyle: 'editorial',
    accentColor: '#C83219',
    photoInkMode: 'light',
    photoDimPct: 45,
    routeStrokeWidth: 5,
    customTitle: activity.name,
    customSubtitle: `${activity.sportLabel} · ${activity.date} · ${activity.location}`,
    customCaption: activity.description ?? '',
    metrics: {
      distance: activity.distanceKm > 0,
      pace: activity.distanceKm > 0,
      duration: true,
      hr: true,
      elevation: activity.elevationGainM > 0,
      cadence: false,
    },
    showRoute: activity.distanceKm > 0,
    showElevation: activity.elevationGainM > 0,
    showZones: true,
    showCoordinates: true,
    showWatermark: true,
  }
}

export function buildShareCaptionText(activity: ActivityItem, config: ShareCardConfig): string {
  const parts: string[] = []
  if (config.metrics.distance && activity.distanceKm > 0) {
    parts.push(`${activity.distanceKm.toFixed(2)} km`)
  }
  if (config.metrics.pace && activity.distanceKm > 0) {
    parts.push(formatActivityPrimaryMetric(activity))
  }
  if (config.metrics.duration) {
    parts.push(formatDuration(activity.movingTimeSec))
  }
  if (config.metrics.hr) {
    parts.push(`${activity.avgHr} bpm avg`)
  }
  if (config.metrics.elevation && activity.elevationGainM > 0) {
    parts.push(`+${activity.elevationGainM} m`)
  }

  const lines = [
    config.customTitle || activity.name,
    parts.join(' · '),
    config.customCaption.trim(),
    config.customSubtitle.trim(),
  ].filter(Boolean)

  return lines.join('\n')
}

interface ResolvedPalette {
  bg: string | null
  ink: string
  muted: string
  faint: string
  rule: string
  accent: string
  zoneBars: [string, string, string, string, string]
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(20, 19, 17, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function resolvePalette(config: ShareCardConfig): ResolvedPalette {
  const isLightInk =
    config.surface === 'carbon' ||
    config.surface === 'vermilion' ||
    ((config.surface === 'photo' || config.surface === 'transparent') &&
      config.photoInkMode === 'light')

  const ink = isLightInk ? '#F5F2EA' : '#141311'
  const muted = hexToRgba(ink, 0.72)
  const faint = hexToRgba(ink, 0.48)
  const rule = hexToRgba(ink, 0.22)

  let bg: string | null = '#F5F2EA'
  if (config.surface === 'carbon') bg = '#111110'
  else if (config.surface === 'vermilion') bg = '#C83219'
  else if (config.surface === 'transparent' || config.surface === 'photo') bg = null

  // Ensure accent remains visible when poster background is vermilion
  const accent =
    config.surface === 'vermilion' && config.accentColor.toUpperCase() === '#C83219'
      ? '#F5F2EA'
      : config.accentColor

  const zoneBars: [string, string, string, string, string] = [
    hexToRgba(ink, 0.18),
    hexToRgba(ink, 0.36),
    hexToRgba(ink, 0.6),
    hexToRgba(ink, 0.9),
    accent,
  ]

  return { bg, ink, muted, faint, rule, accent, zoneBars }
}

function getFontFamilies(style: ShareFontStyle): { display: string; body: string; mono: string } {
  const mono = '"IBM Plex Mono", ui-monospace, monospace'
  if (style === 'sans') {
    return {
      display: '"IBM Plex Sans", system-ui, sans-serif',
      body: '"IBM Plex Sans", system-ui, sans-serif',
      mono,
    }
  }
  if (style === 'mono') {
    return {
      display: mono,
      body: mono,
      mono,
    }
  }
  return {
    display: '"Newsreader", Georgia, serif',
    body: '"IBM Plex Sans", system-ui, sans-serif',
    mono,
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const lines: string[] = []
  let current = words[0]

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) {
        break
      }
    }
  }
  lines.push(current)

  if (lines.length > maxLines) {
    lines.length = maxLines
  }

  // Ellipsize last line if overflowed
  const lastIdx = lines.length - 1
  if (ctx.measureText(lines[lastIdx]).width > maxWidth) {
    let trimmed = lines[lastIdx]
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1)
    }
    lines[lastIdx] = `${trimmed}…`
  }

  return lines
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
) {
  const imgRatio = img.naturalWidth / Math.max(img.naturalHeight, 1)
  const canvasRatio = width / height
  let drawW = width
  let drawH = height
  let offsetX = 0
  let offsetY = 0

  if (imgRatio > canvasRatio) {
    drawW = height * imgRatio
    offsetX = (width - drawW) / 2
  } else {
    drawH = width / imgRatio
    offsetY = (height - drawH) / 2
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
}

function drawRouteInBox(
  ctx: CanvasRenderingContext2D,
  activity: ActivityItem,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: ResolvedPalette,
  strokeWidth: number,
  showFrame: boolean,
) {
  ctx.save()

  if (showFrame) {
    // Cartographic corner registration ticks
    const tick = Math.min(w, h) * 0.05
    ctx.strokeStyle = palette.rule
    ctx.lineWidth = 2
    ctx.beginPath()
    // top-left
    ctx.moveTo(x, y + tick)
    ctx.lineTo(x, y)
    ctx.lineTo(x + tick, y)
    // top-right
    ctx.moveTo(x + w - tick, y)
    ctx.lineTo(x + w, y)
    ctx.lineTo(x + w, y + tick)
    // bottom-left
    ctx.moveTo(x, y + h - tick)
    ctx.lineTo(x, y + h)
    ctx.lineTo(x + tick, y + h)
    // bottom-right
    ctx.moveTo(x + w - tick, y + h)
    ctx.lineTo(x + w, y + h)
    ctx.lineTo(x + w, y + h - tick)
    ctx.stroke()

    // Subtle crosshair
    ctx.save()
    ctx.strokeStyle = hexToRgba(palette.ink, 0.09)
    ctx.setLineDash([4, 10])
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x + w / 2, y + 18)
    ctx.lineTo(x + w / 2, y + h - 18)
    ctx.moveTo(x + 18, y + h / 2)
    ctx.lineTo(x + w - 18, y + h / 2)
    ctx.stroke()
    ctx.restore()
  }

  const pad = Math.min(w, h) * 0.1
  const innerW = w - pad * 2
  const innerH = h - pad * 2

  if (activity.gpsPath && activity.gpsPath.length >= 2) {
    const pts = activity.gpsPath
    const midLatRad = ((pts[0][0] + pts[pts.length - 1][0]) / 2) * (Math.PI / 180)
    const cosLat = Math.max(Math.cos(midLatRad), 0.2)
    const projected = pts.map(([lat, lng]) => [lng * cosLat, lat] as [number, number])

    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const [px, py] of projected) {
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
    }

    const spanX = Math.max(maxX - minX, 1e-6)
    const spanY = Math.max(maxY - minY, 1e-6)
    const scale = Math.min(innerW / spanX, innerH / spanY)
    const ox = x + (w - spanX * scale) / 2
    const oy = y + (h - spanY * scale) / 2

    const canvasPts = projected.map(
      ([px, py]) => [ox + (px - minX) * scale, oy + (maxY - py) * scale] as [number, number],
    )

    ctx.strokeStyle = palette.accent
    ctx.lineWidth = strokeWidth
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()
    canvasPts.forEach(([cx, cy], idx) => {
      if (idx === 0) ctx.moveTo(cx, cy)
      else ctx.lineTo(cx, cy)
    })
    ctx.stroke()

    const start = canvasPts[0]
    const end = canvasPts[canvasPts.length - 1]
    const markerSize = Math.max(strokeWidth * 1.4, 8)
    ctx.fillStyle = palette.ink
    ctx.fillRect(start[0] - markerSize / 2, start[1] - markerSize / 2, markerSize, markerSize)
    ctx.fillStyle = palette.accent
    ctx.beginPath()
    ctx.arc(end[0], end[1], markerSize * 0.55, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Render sample SVG path (authored in 400x300 viewBox)
    const scale = Math.min(innerW / 320, innerH / 240)
    const ox = x + (w - 400 * scale) / 2
    const oy = y + (h - 300 * scale) / 2

    ctx.save()
    ctx.translate(ox, oy)
    ctx.scale(scale, scale)
    const path = new Path2D(activity.svgPath)
    ctx.strokeStyle = palette.accent
    ctx.lineWidth = strokeWidth / scale
    ctx.lineJoin = 'round'
    ctx.lineCap = 'square'
    ctx.stroke(path)

    const markerSize = Math.max(strokeWidth * 1.5, 9) / scale
    ctx.fillStyle = palette.ink
    ctx.fillRect(
      activity.startPoint[0] - markerSize / 2,
      activity.startPoint[1] - markerSize / 2,
      markerSize,
      markerSize,
    )
    ctx.fillStyle = palette.accent
    ctx.beginPath()
    ctx.arc(activity.endPoint[0], activity.endPoint[1], markerSize * 0.55, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
}

function drawElevationInBox(
  ctx: CanvasRenderingContext2D,
  profile: number[],
  x: number,
  y: number,
  w: number,
  h: number,
  palette: ResolvedPalette,
  monoFont: string,
) {
  const safe = profile.length >= 2 ? profile : [0, 0]
  const minVal = Math.min(...safe)
  const maxVal = Math.max(...safe)
  const span = Math.max(maxVal - minVal, 10)

  ctx.save()
  ctx.font = `400 20px ${monoFont}`
  ctx.fillStyle = palette.faint
  ctx.textBaseline = 'top'
  ctx.fillText('ELEVATION PROFILE', x, y)
  const rangeText = `${minVal}–${maxVal} m`
  ctx.textAlign = 'right'
  ctx.fillText(rangeText, x + w, y)
  ctx.textAlign = 'left'

  const chartY = y + 34
  const chartH = Math.max(h - 38, 36)

  const coords = safe.map((val, idx) => {
    const px = x + (idx / Math.max(safe.length - 1, 1)) * w
    const norm = (val - minVal) / span
    const py = chartY + chartH - norm * (chartH - 8)
    return [px, py] as [number, number]
  })

  // Baseline rule
  ctx.strokeStyle = palette.rule
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x, chartY + chartH)
  ctx.lineTo(x + w, chartY + chartH)
  ctx.stroke()

  // Subtle fill
  ctx.fillStyle = hexToRgba(palette.ink, 0.08)
  ctx.beginPath()
  ctx.moveTo(x, chartY + chartH)
  coords.forEach(([px, py]) => ctx.lineTo(px, py))
  ctx.lineTo(x + w, chartY + chartH)
  ctx.closePath()
  ctx.fill()

  // Stroke
  ctx.strokeStyle = palette.accent
  ctx.lineWidth = 3
  ctx.lineJoin = 'miter'
  ctx.beginPath()
  coords.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.stroke()
  ctx.restore()
}

function drawZonesInBox(
  ctx: CanvasRenderingContext2D,
  activity: ActivityItem,
  x: number,
  y: number,
  w: number,
  palette: ResolvedPalette,
  monoFont: string,
) {
  const vals = [
    activity.zones.z1,
    activity.zones.z2,
    activity.zones.z3,
    activity.zones.z4,
    activity.zones.z5,
  ]
  const total = Math.max(
    vals.reduce((s, v) => s + v, 0),
    1,
  )
  const aerobicPct = Math.round(((vals[0] + vals[1]) / total) * 100)

  ctx.save()
  ctx.font = `400 20px ${monoFont}`
  ctx.fillStyle = palette.faint
  ctx.textBaseline = 'top'
  ctx.fillText('HEART-RATE ZONES (Z1–Z5)', x, y)
  ctx.textAlign = 'right'
  ctx.fillStyle = palette.ink
  ctx.fillText(`${aerobicPct}% Z1–Z2`, x + w, y)
  ctx.textAlign = 'left'

  const barY = y + 32
  const barH = 14
  ctx.fillStyle = hexToRgba(palette.ink, 0.1)
  ctx.fillRect(x, barY, w, barH)

  let cursor = x
  vals.forEach((v, idx) => {
    const segW = (v / total) * w
    if (segW > 0) {
      ctx.fillStyle = palette.zoneBars[idx]
      ctx.fillRect(cursor, barY, segW, barH)
      cursor += segW
    }
  })

  ctx.restore()
}

function buildSelectedMetrics(
  activity: ActivityItem,
  config: ShareCardConfig,
): Array<{ label: string; value: string; unit?: string; accent?: boolean }> {
  const list: Array<{ label: string; value: string; unit?: string; accent?: boolean }> = []
  if (config.metrics.distance && activity.distanceKm > 0) {
    list.push({ label: 'DISTANCE', value: activity.distanceKm.toFixed(2), unit: 'km' })
  }
  if (config.metrics.pace && activity.distanceKm > 0) {
    const raw = formatActivityPrimaryMetric(activity)
    const parts = raw.split(' ')
    list.push({
      label: activity.isRun ? 'AVG PACE' : activity.sportCategory === 'Swim' ? 'SWIM PACE' : 'AVG SPEED',
      value: parts[0],
      unit: parts.slice(1).join(' '),
    })
  }
  if (config.metrics.duration) {
    list.push({ label: 'MOVING TIME', value: formatDuration(activity.movingTimeSec) })
  }
  if (config.metrics.hr) {
    list.push({ label: 'AVG HR', value: String(activity.avgHr), unit: 'bpm', accent: true })
  }
  if (config.metrics.elevation && activity.elevationGainM > 0) {
    list.push({ label: 'ELEVATION', value: `+${activity.elevationGainM}`, unit: 'm' })
  }
  if (config.metrics.cadence) {
    if (activity.cadenceSpm > 0) {
      list.push({
        label: 'CADENCE',
        value: String(activity.cadenceSpm),
        unit: activity.isRun ? 'spm' : 'rpm',
      })
    } else {
      list.push({ label: 'MAX HR', value: String(activity.maxHr), unit: 'bpm' })
    }
  }
  return list
}

function drawMetricsGrid(
  ctx: CanvasRenderingContext2D,
  items: Array<{ label: string; value: string; unit?: string; accent?: boolean }>,
  x: number,
  y: number,
  w: number,
  palette: ResolvedPalette,
  fonts: { display: string; body: string; mono: string },
  compact = false,
): number {
  if (items.length === 0) return 0
  const cols = items.length <= 3 ? items.length : Math.min(3, Math.ceil(items.length / 2))
  const rows = Math.ceil(items.length / cols)
  const cellW = w / cols
  const rowH = compact ? 106 : 128

  ctx.save()
  // Top rule
  ctx.strokeStyle = palette.rule
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.stroke()

  items.forEach((item, idx) => {
    const r = Math.floor(idx / cols)
    const c = idx % cols
    const cx = x + c * cellW
    const cy = y + r * rowH

    if (r > 0 && c === 0) {
      ctx.strokeStyle = palette.rule
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(x, cy)
      ctx.lineTo(x + w, cy)
      ctx.stroke()
    }

    if (c > 0) {
      ctx.strokeStyle = palette.rule
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx, cy + 16)
      ctx.lineTo(cx, cy + rowH - 16)
      ctx.stroke()
    }

    const padLeft = c === 0 ? 0 : 24
    ctx.font = `400 20px ${fonts.mono}`
    ctx.fillStyle = palette.faint
    ctx.textBaseline = 'top'
    ctx.fillText(item.label, cx + padLeft, cy + (compact ? 18 : 22))

    const valueFontSize = compact ? 46 : 56
    ctx.font = `500 ${valueFontSize}px ${fonts.mono}`
    ctx.fillStyle = item.accent ? palette.accent : palette.ink
    ctx.fillText(item.value, cx + padLeft, cy + (compact ? 48 : 54))

    if (item.unit) {
      const valW = ctx.measureText(item.value).width
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.fillText(item.unit, cx + padLeft + valW + 8, cy + (compact ? 68 : 80))
    }
  })

  // Bottom rule
  const totalH = rows * rowH
  ctx.strokeStyle = palette.rule
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y + totalH)
  ctx.lineTo(x + w, y + totalH)
  ctx.stroke()

  ctx.restore()
  return totalH
}

export function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  activity: ActivityItem,
  config: ShareCardConfig,
  photoImage: HTMLImageElement | null,
) {
  const preset = ASPECT_PRESETS.find((p) => p.id === config.aspect) ?? ASPECT_PRESETS[1]
  const W = preset.width
  const H = preset.height
  canvas.width = W
  canvas.height = H

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const palette = resolvePalette(config)
  const fonts = getFontFamilies(config.fontStyle)

  ctx.clearRect(0, 0, W, H)

  // 1. Background
  if (config.surface === 'photo' && photoImage) {
    drawCoverImage(ctx, photoImage, W, H)
    const scrimColor =
      config.photoInkMode === 'light'
        ? `rgba(14, 14, 13, ${config.photoDimPct / 100})`
        : `rgba(245, 242, 234, ${config.photoDimPct / 100})`
    ctx.fillStyle = scrimColor
    ctx.fillRect(0, 0, W, H)
  } else if (palette.bg) {
    ctx.fillStyle = palette.bg
    ctx.fillRect(0, 0, W, H)
  }

  const isLandscape = config.aspect === 'landscape'
  const margin = isLandscape ? 72 : 84
  const contentW = W - margin * 2
  const metrics = buildSelectedMetrics(activity, config)
  const showElev = config.showElevation && activity.elevationProfile.length >= 2

  // Footer reservation
  const footerH = config.showWatermark || config.showCoordinates ? 56 : 0
  const footerY = H - margin - footerH

  // 2. Landscape Layout (2-column asymmetric split)
  if (isLandscape) {
    const leftW = config.showRoute ? Math.round(contentW * 0.54) : contentW
    const rightX = margin + leftW + 48
    const rightW = contentW - leftW - 48
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, leftW)
      cursorY += 44
    }

    const titleSize = config.fontStyle === 'mono' ? 54 : 68
    ctx.font = `400 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, leftW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.06
    })

    if (config.customCaption.trim()) {
      cursorY += 12
      ctx.font = `400 24px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, leftW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 34
      })
    }

    cursorY += 28
    const metricsH = drawMetricsGrid(ctx, metrics, margin, cursorY, leftW, palette, fonts, true)
    cursorY += metricsH + 28

    if (config.showZones && cursorY + 54 < footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, leftW, palette, fonts.mono)
    }

    if (config.showRoute) {
      // Vertical divider
      ctx.strokeStyle = palette.rule
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(margin + leftW + 24, margin)
      ctx.lineTo(margin + leftW + 24, footerY - 24)
      ctx.stroke()

      const elevReserve = showElev ? 148 : 0
      const routeH = Math.max(footerY - margin - elevReserve - 36, 220)
      drawRouteInBox(
        ctx,
        activity,
        rightX,
        margin,
        rightW,
        routeH,
        palette,
        config.routeStrokeWidth,
        config.layout !== 'minimal',
      )

      if (showElev) {
        drawElevationInBox(
          ctx,
          activity.elevationProfile,
          rightX,
          margin + routeH + 24,
          rightW,
          120,
          palette,
          fonts.mono,
        )
      }
    }
  } else if (config.layout === 'minimal') {
    // 3. Minimal Telemetry (ideal for transparent sticker & photo overlays)
    let cursorY = margin

    if (config.showRoute) {
      const routeH = Math.round(H * (config.aspect === 'story' ? 0.44 : 0.42))
      drawRouteInBox(
        ctx,
        activity,
        margin,
        cursorY,
        contentW,
        routeH,
        palette,
        config.routeStrokeWidth + 1,
        false,
      )
      cursorY += routeH + 36
    } else {
      cursorY += Math.round(H * 0.14)
    }

    const titleSize = config.aspect === 'story' ? 74 : 62
    ctx.font = `400 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, contentW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.06
    })

    if (config.customSubtitle.trim()) {
      cursorY += 10
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 44
    } else {
      cursorY += 20
    }

    const metricsH = drawMetricsGrid(
      ctx,
      metrics,
      margin,
      cursorY,
      contentW,
      palette,
      fonts,
      config.aspect === 'square',
    )
    cursorY += metricsH + 28

    if (config.showZones && cursorY + 60 < footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts.mono)
    }
  } else if (config.layout === 'ledger') {
    // 4. Data Ledger (monumental hero figure + structured sheet + route inset)
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 44
    }

    // Monumental primary metric anchor
    const heroValue =
      activity.distanceKm > 0
        ? `${activity.distanceKm.toFixed(2)}`
        : formatDuration(activity.movingTimeSec)
    const heroUnit = activity.distanceKm > 0 ? 'km' : ''
    const heroSize = config.aspect === 'story' ? 168 : 132
    ctx.font = `400 ${heroSize}px ${fonts.display}`
    ctx.fillStyle = palette.accent
    ctx.textBaseline = 'top'
    ctx.fillText(heroValue, margin, cursorY)
    if (heroUnit) {
      const vw = ctx.measureText(heroValue).width
      ctx.font = `400 42px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.fillText(heroUnit, margin + vw + 16, cursorY + heroSize * 0.56)
    }
    cursorY += heroSize * 1.02

    const titleSize = 48
    ctx.font = `400 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, contentW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.12
    })

    if (config.customCaption.trim()) {
      cursorY += 8
      ctx.font = `400 24px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, contentW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 34
      })
    }

    cursorY += 24
    const metricsH = drawMetricsGrid(
      ctx,
      metrics,
      margin,
      cursorY,
      contentW,
      palette,
      fonts,
      true,
    )
    cursorY += metricsH + 28

    const bottomReserve = (config.showZones ? 76 : 0) + 24
    const availH = footerY - cursorY - bottomReserve

    if (config.showRoute && availH > 140) {
      if (showElev && availH > 160) {
        const halfW = (contentW - 36) / 2
        drawRouteInBox(
          ctx,
          activity,
          margin,
          cursorY,
          halfW,
          availH,
          palette,
          config.routeStrokeWidth,
          true,
        )
        drawElevationInBox(
          ctx,
          activity.elevationProfile,
          margin + halfW + 36,
          cursorY + Math.max(0, (availH - 160) / 2),
          halfW,
          Math.min(availH, 160),
          palette,
          fonts.mono,
        )
      } else {
        drawRouteInBox(
          ctx,
          activity,
          margin,
          cursorY,
          contentW,
          availH,
          palette,
          config.routeStrokeWidth,
          true,
        )
      }
      cursorY += availH + 24
    } else if (showElev && availH > 100) {
      drawElevationInBox(
        ctx,
        activity.elevationProfile,
        margin,
        cursorY,
        contentW,
        Math.min(availH, 150),
        palette,
        fonts.mono,
      )
      cursorY += Math.min(availH, 150) + 24
    }

    if (config.showZones && cursorY + 54 <= footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts.mono)
    }
  } else {
    // 5. Editorial Monograph (default flagship studio layout)
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 42
    }

    const titleSize = config.aspect === 'story' ? 84 : config.aspect === 'square' ? 62 : 74
    ctx.font = `400 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, contentW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.04
    })

    if (config.customCaption.trim()) {
      cursorY += 12
      ctx.font = `400 26px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, contentW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 36
      })
    }

    cursorY += 28

    // Reserve space for bottom blocks
    const metricRows = metrics.length === 0 ? 0 : metrics.length <= 3 ? 1 : 2
    const metricsReserve = metricRows * (config.aspect === 'square' ? 106 : 128) + (metricRows > 0 ? 28 : 0)
    const elevReserve = showElev ? 148 : 0
    const zoneReserve = config.showZones ? 72 : 0
    const routeAvailH = footerY - cursorY - metricsReserve - elevReserve - zoneReserve - 24

    if (config.showRoute && routeAvailH > 140) {
      drawRouteInBox(
        ctx,
        activity,
        margin,
        cursorY,
        contentW,
        routeAvailH,
        palette,
        config.routeStrokeWidth,
        true,
      )
      cursorY += routeAvailH + 28
    }

    if (metrics.length > 0) {
      const mh = drawMetricsGrid(
        ctx,
        metrics,
        margin,
        cursorY,
        contentW,
        palette,
        fonts,
        config.aspect === 'square',
      )
      cursorY += mh + 26
    }

    if (showElev && cursorY + 115 <= footerY) {
      drawElevationInBox(
        ctx,
        activity.elevationProfile,
        margin,
        cursorY,
        contentW,
        122,
        palette,
        fonts.mono,
      )
      cursorY += 144
    }

    if (config.showZones && cursorY + 52 <= footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts.mono)
    }
  }

  // 6. Editorial Colophon Footer
  if (footerH > 0) {
    ctx.save()
    ctx.strokeStyle = palette.rule
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(margin, footerY)
    ctx.lineTo(W - margin, footerY)
    ctx.stroke()

    ctx.textBaseline = 'bottom'
    if (config.showWatermark) {
      ctx.font = `500 30px ${fonts.display}`
      ctx.fillStyle = palette.ink
      ctx.fillText('PaceLab', margin, H - margin)
      const pw = ctx.measureText('PaceLab').width
      ctx.fillStyle = palette.accent
      ctx.fillText('.', margin + pw, H - margin)
    }

    if (config.showCoordinates) {
      ctx.font = `400 20px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.textAlign = 'right'
      ctx.fillText(activity.coordinatesLabel, W - margin, H - margin - 4)
    }
    ctx.restore()
  }
}
