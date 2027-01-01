import {
  formatActivityPrimaryMetric,
  formatDuration,
  type ActivityItem,
} from '../data/mockRuns'

export type ShareAspectRatio = 'story' | 'portrait' | 'square' | 'landscape'
export type ShareSurfaceTheme = 'paper' | 'carbon' | 'vermilion' | 'transparent' | 'photo'
export type ShareLayoutStyle = 'monograph' | 'minimal' | 'ledger'
export type ShareFontStyle = 'editorial' | 'sans' | 'mono'
export type SharePhotoPlacement =
  | 'none'
  | 'background'
  | 'collage-2'
  | 'collage-3'
  | 'collage-4'
  | 'inset-card'
  | 'side-strip'
export type ShareAnimationMode = 'static' | 'draw' | 'loop'

export type ShareMetricKey =
  | 'distance'
  | 'pace'
  | 'duration'
  | 'hr'
  | 'elevation'
  | 'cadence'

export interface ShareCardConfig {
  presetId: string
  aspect: ShareAspectRatio
  surface: ShareSurfaceTheme
  layout: ShareLayoutStyle
  fontStyle: ShareFontStyle
  accentColor: string
  // Photos & collages
  photoPlacement: SharePhotoPlacement
  photoInkMode: 'light' | 'dark'
  photoDimPct: number
  photoGap: number
  photoFrameBorder: boolean
  // Route geometry & animation
  routeStrokeWidth: number
  routeScale: number // 0.35 .. 1.9
  routeOffsetX: number // -360 .. 360 (canvas px)
  routeOffsetY: number // -460 .. 460 (canvas px)
  routeRotationDeg: number // -180 .. 180
  showRouteFrame: boolean
  animationMode: ShareAnimationMode
  animationDurationSec: number // 2 .. 8
  showGhostPath: boolean
  // Copy & data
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

export interface SharePresetDefinition {
  id: string
  name: string
  description: string
  badge: string
  patch: Partial<ShareCardConfig>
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

export const PHOTO_PLACEMENT_OPTIONS: Array<{
  id: SharePhotoPlacement
  label: string
  slots: number
  hint: string
}> = [
  { id: 'none', label: 'No Photos', slots: 0, hint: 'Clean typographic poster' },
  { id: 'background', label: 'Full Backdrop', slots: 1, hint: 'Edge-to-edge photo with scrim' },
  { id: 'collage-2', label: '2-Up Split', slots: 2, hint: 'Two side-by-side photos above stats' },
  { id: 'collage-3', label: '3-Photo Grid', slots: 3, hint: 'Hero shot + two detail frames' },
  { id: 'collage-4', label: '4-Photo Sheet', slots: 4, hint: '2×2 editorial contact sheet' },
  { id: 'inset-card', label: 'Inset Print', slots: 1, hint: 'Framed photo plate beside route' },
  { id: 'side-strip', label: 'Film Strip', slots: 3, hint: '3-frame vertical strip beside route' },
]

export const SHARE_CARD_PRESETS: SharePresetDefinition[] = [
  {
    id: 'monograph-classic',
    name: 'Editorial Monograph',
    description: 'Rag chalk paper, route plate & full splits summary',
    badge: '4:5',
    patch: {
      aspect: 'portrait',
      surface: 'paper',
      layout: 'monograph',
      fontStyle: 'editorial',
      accentColor: '#C83219',
      photoPlacement: 'none',
      routeScale: 1,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 5,
      showRouteFrame: true,
      animationMode: 'draw',
      showElevation: true,
      showZones: true,
    },
  },
  {
    id: 'carbon-story-anim',
    name: 'Animated Story',
    description: 'Dark carbon 9:16 with bold animated GPX trace',
    badge: '9:16',
    patch: {
      aspect: 'story',
      surface: 'carbon',
      layout: 'minimal',
      fontStyle: 'editorial',
      accentColor: '#C83219',
      photoPlacement: 'none',
      routeScale: 1.15,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 6.5,
      showRouteFrame: false,
      animationMode: 'loop',
      animationDurationSec: 3.5,
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'editorial-collage-3',
    name: '3-Photo Collage',
    description: 'Hero + 2 detail photos with floating route overlay',
    badge: '3P',
    patch: {
      aspect: 'portrait',
      surface: 'paper',
      layout: 'monograph',
      fontStyle: 'editorial',
      accentColor: '#C83219',
      photoPlacement: 'collage-3',
      photoGap: 12,
      photoDimPct: 16,
      photoFrameBorder: true,
      routeScale: 0.72,
      routeOffsetX: 0,
      routeOffsetY: 12,
      routeRotationDeg: 0,
      routeStrokeWidth: 5.5,
      showRouteFrame: false,
      animationMode: 'draw',
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'carbon-duet',
    name: 'Split Duet',
    description: '2-up photo header on carbon with chalk trace',
    badge: '2P',
    patch: {
      aspect: 'portrait',
      surface: 'carbon',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#F5F2EA',
      photoPlacement: 'collage-2',
      photoGap: 12,
      photoDimPct: 12,
      photoFrameBorder: false,
      routeScale: 0.78,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 5.5,
      showRouteFrame: false,
      animationMode: 'draw',
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'contact-sheet-4',
    name: 'Contact Sheet',
    description: '2×2 square photo collage with crisp route & stats',
    badge: '4P',
    patch: {
      aspect: 'square',
      surface: 'paper',
      layout: 'minimal',
      fontStyle: 'mono',
      accentColor: '#C83219',
      photoPlacement: 'collage-4',
      photoGap: 10,
      photoDimPct: 18,
      photoFrameBorder: true,
      routeScale: 0.82,
      routeOffsetX: 0,
      routeOffsetY: -10,
      routeRotationDeg: 0,
      routeStrokeWidth: 6,
      showRouteFrame: false,
      animationMode: 'draw',
      showElevation: false,
      showZones: false,
    },
  },
  {
    id: 'inset-polaroid',
    name: 'Inset Print',
    description: 'Framed photo card paired beside an offset route',
    badge: '1P',
    patch: {
      aspect: 'portrait',
      surface: 'paper',
      layout: 'monograph',
      fontStyle: 'editorial',
      accentColor: '#C83219',
      photoPlacement: 'inset-card',
      photoDimPct: 0,
      photoFrameBorder: true,
      routeScale: 0.78,
      routeOffsetX: 215,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 5.5,
      showRouteFrame: false,
      animationMode: 'draw',
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'film-strip-story',
    name: 'Film Strip Story',
    description: 'Vertical 3-photo strip + tall route & ledger',
    badge: '9:16',
    patch: {
      aspect: 'story',
      surface: 'carbon',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#C83219',
      photoPlacement: 'side-strip',
      photoGap: 12,
      photoDimPct: 8,
      photoFrameBorder: true,
      routeScale: 0.85,
      routeOffsetX: 145,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 6,
      showRouteFrame: false,
      animationMode: 'draw',
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'transparent-sticker',
    name: 'Sticker Overlay',
    description: 'Transparent PNG with route & metrics for Stories',
    badge: 'PNG',
    patch: {
      aspect: 'square',
      surface: 'transparent',
      layout: 'minimal',
      fontStyle: 'mono',
      photoPlacement: 'none',
      photoInkMode: 'light',
      accentColor: '#F5F2EA',
      routeScale: 1.05,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 7,
      showRouteFrame: false,
      animationMode: 'static',
      showElevation: false,
      showZones: false,
    },
  },
]

export function createDefaultShareConfig(activity: ActivityItem): ShareCardConfig {
  return {
    presetId: 'monograph-classic',
    aspect: 'portrait',
    surface: 'paper',
    layout: 'monograph',
    fontStyle: 'editorial',
    accentColor: '#C83219',
    photoPlacement: 'none',
    photoInkMode: 'light',
    photoDimPct: 40,
    photoGap: 12,
    photoFrameBorder: true,
    routeStrokeWidth: 5,
    routeScale: 1,
    routeOffsetX: 0,
    routeOffsetY: 0,
    routeRotationDeg: 0,
    showRouteFrame: true,
    animationMode: 'draw',
    animationDurationSec: 3.5,
    showGhostPath: true,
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
  slotBg: string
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
  const isFullBgPhoto = config.surface === 'photo' || config.photoPlacement === 'background'
  const isLightInk =
    config.surface === 'carbon' ||
    config.surface === 'vermilion' ||
    ((isFullBgPhoto || config.surface === 'transparent') && config.photoInkMode === 'light')

  const ink = isLightInk ? '#F5F2EA' : '#141311'
  const muted = hexToRgba(ink, 0.72)
  const faint = hexToRgba(ink, 0.48)
  const rule = hexToRgba(ink, 0.22)

  let bg: string | null = '#F5F2EA'
  let slotBg = '#EBE7DC'
  if (config.surface === 'carbon') {
    bg = '#111110'
    slotBg = '#1C1C1A'
  } else if (config.surface === 'vermilion') {
    bg = '#C83219'
    slotBg = '#B32B14'
  } else if (config.surface === 'transparent' || config.surface === 'photo') {
    bg = null
    slotBg = 'rgba(20, 19, 17, 0.35)'
  }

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

  return { bg, ink, muted, faint, rule, accent, slotBg, zoneBars }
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
    return { display: mono, body: mono, mono }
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

function drawCoverImageInRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.naturalWidth / Math.max(img.naturalHeight, 1)
  const boxRatio = w / Math.max(h, 1)
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio
    sx = (img.naturalWidth - sw) / 2
  } else {
    sh = img.naturalWidth / boxRatio
    sy = (img.naturalHeight - sh) / 2
  }

  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
  ctx.restore()
}

function drawPhotoSlot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  slotIndex: number,
  palette: ResolvedPalette,
  dimPct: number,
  frameBorder: boolean,
  monoFont: string,
) {
  ctx.save()
  if (img && img.complete && img.naturalWidth > 0) {
    drawCoverImageInRect(ctx, img, x, y, w, h)
    if (dimPct > 0) {
      ctx.fillStyle = `rgba(14, 14, 13, ${dimPct / 100})`
      ctx.fillRect(x, y, w, h)
    }
  } else {
    ctx.fillStyle = palette.slotBg
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = palette.rule
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y + h)
    ctx.moveTo(x + w, y)
    ctx.lineTo(x, y + h)
    ctx.stroke()

    ctx.fillStyle = palette.faint
    ctx.font = `400 20px ${monoFont}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`PHOTO 0${slotIndex + 1}`, x + w / 2, y + h / 2)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }

  if (frameBorder) {
    ctx.strokeStyle = palette.rule
    ctx.lineWidth = 2.5
    ctx.strokeRect(x, y, w, h)
  }
  ctx.restore()
}

/**
 * Samples an activity's GPS path (or fallback SVG path) into uniform arc-length
 * points normalized to `[-1, 1]` around `(0, 0)` for smooth transform & animation.
 */
export function sampleActivityRoutePoints(
  activity: ActivityItem,
  samples = 240,
): Array<[number, number]> {
  let raw: Array<[number, number]> = []

  if (activity.gpsPath && activity.gpsPath.length >= 2) {
    const pts = activity.gpsPath
    const midLatRad = ((pts[0][0] + pts[pts.length - 1][0]) / 2) * (Math.PI / 180)
    const cosLat = Math.max(Math.cos(midLatRad), 0.2)
    // Convert to screen-like Y-down coordinates
    const projected = pts.map(([lat, lng]) => [lng * cosLat, -lat] as [number, number])

    // Uniform arc-length resample
    const cum: number[] = [0]
    for (let i = 1; i < projected.length; i++) {
      const dx = projected[i][0] - projected[i - 1][0]
      const dy = projected[i][1] - projected[i - 1][1]
      cum.push(cum[i - 1] + Math.hypot(dx, dy))
    }
    const total = cum[cum.length - 1]
    if (total > 0) {
      for (let k = 0; k <= samples; k++) {
        const target = (k / samples) * total
        let seg = 0
        while (seg < cum.length - 2 && cum[seg + 1] < target) seg++
        const segLen = Math.max(cum[seg + 1] - cum[seg], 1e-9)
        const t = Math.max(0, Math.min(1, (target - cum[seg]) / segLen))
        raw.push([
          projected[seg][0] + (projected[seg + 1][0] - projected[seg][0]) * t,
          projected[seg][1] + (projected[seg + 1][1] - projected[seg][1]) * t,
        ])
      }
    }
  } else if (typeof document !== 'undefined' && activity.svgPath) {
    const svgNS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(svgNS, 'svg')
    const pathEl = document.createElementNS(svgNS, 'path')
    pathEl.setAttribute('d', activity.svgPath)
    svg.appendChild(pathEl)
    try {
      const len = pathEl.getTotalLength()
      if (Number.isFinite(len) && len > 0) {
        for (let i = 0; i <= samples; i++) {
          const pt = pathEl.getPointAtLength((i / samples) * len)
          raw.push([pt.x, pt.y])
        }
      }
    } catch {
      raw = []
    }
  }

  if (raw.length < 2) return []

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const [x, y] of raw) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }

  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const halfSpan = Math.max(maxX - minX, maxY - minY, 1e-6) / 2

  return raw.map(([x, y]) => [(x - cx) / halfSpan, (y - cy) / halfSpan])
}

function drawCollageInBox(
  ctx: CanvasRenderingContext2D,
  placement: SharePhotoPlacement,
  images: HTMLImageElement[],
  x: number,
  y: number,
  w: number,
  h: number,
  palette: ResolvedPalette,
  config: ShareCardConfig,
  activity: ActivityItem,
  monoFont: string,
) {
  const gap = config.photoGap
  if (placement === 'collage-2') {
    const colW = (w - gap) / 2
    drawPhotoSlot(ctx, images[0], x, y, colW, h, 0, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[1], x + colW + gap, y, colW, h, 1, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
  } else if (placement === 'collage-3') {
    const leftW = Math.round((w - gap) * 0.58)
    const rightW = w - gap - leftW
    const rightH = (h - gap) / 2
    drawPhotoSlot(ctx, images[0], x, y, leftW, h, 0, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[1], x + leftW + gap, y, rightW, rightH, 1, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[2], x + leftW + gap, y + rightH + gap, rightW, rightH, 2, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
  } else if (placement === 'collage-4') {
    const cellW = (w - gap) / 2
    const cellH = (h - gap) / 2
    drawPhotoSlot(ctx, images[0], x, y, cellW, cellH, 0, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[1], x + cellW + gap, y, cellW, cellH, 1, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[2], x, y + cellH + gap, cellW, cellH, 2, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[3], x + cellW + gap, y + cellH + gap, cellW, cellH, 3, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
  } else if (placement === 'side-strip') {
    const stripW = Math.round(w * 0.38)
    const cellH = (h - gap * 2) / 3
    drawPhotoSlot(ctx, images[0], x, y, stripW, cellH, 0, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[1], x, y + cellH + gap, stripW, cellH, 1, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
    drawPhotoSlot(ctx, images[2], x, y + (cellH + gap) * 2, stripW, cellH, 2, palette, config.photoDimPct, config.photoFrameBorder, monoFont)
  } else if (placement === 'inset-card') {
    const cardW = Math.round(w * 0.5)
    const cardH = Math.round(h * 0.92)
    const cardY = y + Math.round((h - cardH) / 2)
    if (config.photoFrameBorder) {
      ctx.save()
      ctx.fillStyle = config.surface === 'carbon' ? '#1B1B19' : '#FCFBF8'
      ctx.fillRect(x, cardY, cardW, cardH)
      ctx.strokeStyle = palette.rule
      ctx.lineWidth = 2
      ctx.strokeRect(x, cardY, cardW, cardH)
      drawPhotoSlot(
        ctx,
        images[0],
        x + 18,
        cardY + 18,
        cardW - 36,
        cardH - 78,
        0,
        palette,
        config.photoDimPct,
        false,
        monoFont,
      )
      ctx.fillStyle = palette.faint
      ctx.font = `400 18px ${monoFont}`
      ctx.textBaseline = 'bottom'
      ctx.fillText(activity.location.slice(0, 26).toUpperCase(), x + 20, cardY + cardH - 22)
      ctx.restore()
    } else {
      drawPhotoSlot(ctx, images[0], x, cardY, cardW, cardH, 0, palette, config.photoDimPct, false, monoFont)
    }
  }
}

function drawRouteInBox(
  ctx: CanvasRenderingContext2D,
  normalizedPoints: Array<[number, number]>,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: ResolvedPalette,
  config: ShareCardConfig,
  progress: number,
  overPhoto: boolean,
) {
  ctx.save()

  if (config.showRouteFrame && !overPhoto) {
    const tick = Math.min(w, h) * 0.05
    ctx.strokeStyle = palette.rule
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x, y + tick)
    ctx.lineTo(x, y)
    ctx.lineTo(x + tick, y)
    ctx.moveTo(x + w - tick, y)
    ctx.lineTo(x + w, y)
    ctx.lineTo(x + w, y + tick)
    ctx.moveTo(x, y + h - tick)
    ctx.lineTo(x, y + h)
    ctx.lineTo(x + tick, y + h)
    ctx.moveTo(x + w - tick, y + h)
    ctx.lineTo(x + w, y + h)
    ctx.lineTo(x + w, y + h - tick)
    ctx.stroke()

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

  if (normalizedPoints.length < 2) {
    ctx.restore()
    return
  }

  const centerX = x + w / 2 + config.routeOffsetX
  const centerY = y + h / 2 + config.routeOffsetY
  const baseRadius = Math.min(w, h) * 0.4 * config.routeScale
  const rotRad = (config.routeRotationDeg * Math.PI) / 180
  const cosR = Math.cos(rotRad)
  const sinR = Math.sin(rotRad)

  const canvasPts: Array<[number, number]> = normalizedPoints.map(([nx, ny]) => {
    const rx = nx * cosR - ny * sinR
    const ry = nx * sinR + ny * cosR
    return [centerX + rx * baseRadius, centerY + ry * baseRadius]
  })

  const clampedProgress =
    config.animationMode === 'static' ? 1 : Math.max(0.005, Math.min(1, progress))
  const exactIdx = clampedProgress * (canvasPts.length - 1)
  const lastIdx = Math.floor(exactIdx)
  const frac = exactIdx - lastIdx

  // Optional subtle ghost full route while animating
  if (config.showGhostPath && clampedProgress < 1 && config.animationMode !== 'static') {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(canvasPts[0][0], canvasPts[0][1])
    for (let i = 1; i < canvasPts.length; i++) {
      ctx.lineTo(canvasPts[i][0], canvasPts[i][1])
    }
    ctx.strokeStyle = palette.accent
    ctx.globalAlpha = 0.22
    ctx.lineWidth = Math.max(2, config.routeStrokeWidth * 0.6)
    ctx.setLineDash([8, 10])
    ctx.stroke()
    ctx.restore()
  }

  // Active drawn path
  ctx.beginPath()
  ctx.moveTo(canvasPts[0][0], canvasPts[0][1])
  for (let i = 1; i <= lastIdx; i++) {
    ctx.lineTo(canvasPts[i][0], canvasPts[i][1])
  }

  let headX = canvasPts[lastIdx][0]
  let headY = canvasPts[lastIdx][1]
  if (lastIdx < canvasPts.length - 1 && frac > 0) {
    const next = canvasPts[lastIdx + 1]
    headX = headX + (next[0] - headX) * frac
    headY = headY + (next[1] - headY) * frac
    ctx.lineTo(headX, headY)
  }

  // Legibility halo when overlaid on photos or transparent stickers
  if (overPhoto || config.surface === 'transparent') {
    ctx.save()
    ctx.strokeStyle = 'rgba(14, 14, 13, 0.52)'
    ctx.lineWidth = config.routeStrokeWidth + 6
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.restore()
  }

  ctx.strokeStyle = palette.accent
  ctx.lineWidth = config.routeStrokeWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()

  // Start square + moving runner / finish beacon
  const markerSize = Math.max(config.routeStrokeWidth * 1.5, 9)
  ctx.fillStyle = palette.ink
  ctx.strokeStyle = palette.bg ?? '#FCFBF8'
  ctx.lineWidth = 2.5
  ctx.fillRect(
    canvasPts[0][0] - markerSize / 2,
    canvasPts[0][1] - markerSize / 2,
    markerSize,
    markerSize,
  )
  ctx.strokeRect(
    canvasPts[0][0] - markerSize / 2,
    canvasPts[0][1] - markerSize / 2,
    markerSize,
    markerSize,
  )

  const headR = markerSize * 0.65
  ctx.beginPath()
  ctx.arc(headX, headY, headR, 0, Math.PI * 2)
  ctx.fillStyle = palette.accent
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#FCFBF8'
  ctx.stroke()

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

  ctx.strokeStyle = palette.rule
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x, chartY + chartH)
  ctx.lineTo(x + w, chartY + chartH)
  ctx.stroke()

  ctx.fillStyle = hexToRgba(palette.ink, 0.08)
  ctx.beginPath()
  ctx.moveTo(x, chartY + chartH)
  coords.forEach(([px, py]) => ctx.lineTo(px, py))
  ctx.lineTo(x + w, chartY + chartH)
  ctx.closePath()
  ctx.fill()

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
      label: activity.isRun
        ? 'AVG PACE'
        : activity.sportCategory === 'Swim'
          ? 'SWIM PACE'
          : 'AVG SPEED',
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
  const rowH = compact ? 104 : 124

  ctx.save()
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

    const valueFontSize = compact ? 44 : 54
    ctx.font = `500 ${valueFontSize}px ${fonts.mono}`
    ctx.fillStyle = item.accent ? palette.accent : palette.ink
    ctx.fillText(item.value, cx + padLeft, cy + (compact ? 46 : 52))

    if (item.unit) {
      const valW = ctx.measureText(item.value).width
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.fillText(item.unit, cx + padLeft + valW + 8, cy + (compact ? 66 : 78))
    }
  })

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
  photoImages: HTMLImageElement[],
  normalizedRoutePoints: Array<[number, number]>,
  animationProgress = 1,
) {
  const preset = ASPECT_PRESETS.find((p) => p.id === config.aspect) ?? ASPECT_PRESETS[1]
  const W = preset.width
  const H = preset.height
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const palette = resolvePalette(config)
  const fonts = getFontFamilies(config.fontStyle)
  const effectivePlacement: SharePhotoPlacement =
    config.surface === 'photo' && config.photoPlacement === 'none'
      ? 'background'
      : config.photoPlacement
  const isFullBgPhoto = effectivePlacement === 'background'
  const hasStageCollage =
    effectivePlacement !== 'none' && effectivePlacement !== 'background'

  ctx.clearRect(0, 0, W, H)

  // 1. Background Surface or Full-Bleed Photo
  if (isFullBgPhoto) {
    if (photoImages[0] && photoImages[0].complete && photoImages[0].naturalWidth > 0) {
      drawCoverImageInRect(ctx, photoImages[0], 0, 0, W, H)
      const scrimColor =
        config.photoInkMode === 'light'
          ? `rgba(14, 14, 13, ${config.photoDimPct / 100})`
          : `rgba(245, 242, 234, ${config.photoDimPct / 100})`
      ctx.fillStyle = scrimColor
      ctx.fillRect(0, 0, W, H)
    } else {
      ctx.fillStyle = config.photoInkMode === 'light' ? '#141311' : '#F5F2EA'
      ctx.fillRect(0, 0, W, H)
      drawPhotoSlot(ctx, undefined, 0, 0, W, H, 0, palette, 0, false, fonts.mono)
    }
  } else if (palette.bg) {
    ctx.fillStyle = palette.bg
    ctx.fillRect(0, 0, W, H)
  }

  const isLandscape = config.aspect === 'landscape'
  const margin = isLandscape ? 72 : 84
  const contentW = W - margin * 2
  const metrics = buildSelectedMetrics(activity, config)
  const showElev = config.showElevation && activity.elevationProfile.length >= 2

  const footerH = config.showWatermark || config.showCoordinates ? 56 : 0
  const footerY = H - margin - footerH

  const drawStageMediaAndRoute = (bx: number, by: number, bw: number, bh: number) => {
    if (hasStageCollage) {
      drawCollageInBox(
        ctx,
        effectivePlacement,
        photoImages,
        bx,
        by,
        bw,
        bh,
        palette,
        config,
        activity,
        fonts.mono,
      )
    }
    if (config.showRoute) {
      drawRouteInBox(
        ctx,
        normalizedRoutePoints,
        bx,
        by,
        bw,
        bh,
        palette,
        config,
        animationProgress,
        isFullBgPhoto || hasStageCollage,
      )
    }
  }

  // 2. Landscape Layout (2-column asymmetric split)
  if (isLandscape) {
    const hasVisual = config.showRoute || hasStageCollage
    const leftW = hasVisual ? Math.round(contentW * 0.52) : contentW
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

    const titleSize = config.fontStyle === 'mono' ? 52 : 66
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

    if (hasVisual) {
      ctx.strokeStyle = palette.rule
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(margin + leftW + 24, margin)
      ctx.lineTo(margin + leftW + 24, footerY - 24)
      ctx.stroke()

      const elevReserve = showElev ? 148 : 0
      const stageH = Math.max(footerY - margin - elevReserve - 36, 220)
      drawStageMediaAndRoute(rightX, margin, rightW, stageH)

      if (showElev) {
        drawElevationInBox(
          ctx,
          activity.elevationProfile,
          rightX,
          margin + stageH + 24,
          rightW,
          120,
          palette,
          fonts.mono,
        )
      }
    }
  } else if (config.layout === 'minimal') {
    // 3. Minimal Telemetry (visual stage on top, crisp metrics below)
    let cursorY = margin
    const hasVisual = config.showRoute || hasStageCollage

    if (hasVisual) {
      const stageH = Math.round(H * (config.aspect === 'story' ? 0.48 : 0.44))
      drawStageMediaAndRoute(margin, cursorY, contentW, stageH)
      cursorY += stageH + 34
    } else {
      cursorY += Math.round(H * 0.14)
    }

    const titleSize = config.aspect === 'story' ? 74 : 58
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
      cursorY += 42
    } else {
      cursorY += 18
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
    cursorY += metricsH + 26

    if (config.showZones && cursorY + 56 < footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts.mono)
    }
  } else if (config.layout === 'ledger') {
    // 4. Data Ledger (monumental hero figure + structured sheet + stage)
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 44
    }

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
    const metricsH = drawMetricsGrid(ctx, metrics, margin, cursorY, contentW, palette, fonts, true)
    cursorY += metricsH + 28

    const bottomReserve = (config.showZones ? 76 : 0) + 24
    const availH = footerY - cursorY - bottomReserve
    const hasVisual = config.showRoute || hasStageCollage

    if (hasVisual && availH > 140) {
      if (showElev && !hasStageCollage && availH > 160) {
        const halfW = (contentW - 36) / 2
        drawStageMediaAndRoute(margin, cursorY, halfW, availH)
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
        drawStageMediaAndRoute(margin, cursorY, contentW, availH)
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
    // 5. Editorial Monograph (flagship studio layout)
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `400 22px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 42
    }

    const titleSize = config.aspect === 'story' ? 84 : config.aspect === 'square' ? 60 : 72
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
      ctx.font = `400 25px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, contentW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 35
      })
    }

    cursorY += 26

    const metricRows = metrics.length === 0 ? 0 : metrics.length <= 3 ? 1 : 2
    const metricsReserve =
      metricRows * (config.aspect === 'square' ? 104 : 124) + (metricRows > 0 ? 26 : 0)
    const elevReserve = showElev ? 144 : 0
    const zoneReserve = config.showZones ? 70 : 0
    const stageAvailH = footerY - cursorY - metricsReserve - elevReserve - zoneReserve - 24
    const hasVisual = config.showRoute || hasStageCollage

    if (hasVisual && stageAvailH > 140) {
      drawStageMediaAndRoute(margin, cursorY, contentW, stageAvailH)
      cursorY += stageAvailH + 26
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
      cursorY += mh + 24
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
      cursorY += 140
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
