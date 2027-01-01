import {
  formatActivityPrimaryMetric,
  formatDuration,
  type ActivityItem,
} from '../data/mockRuns'

export type ShareAspectRatio = 'story' | 'portrait' | 'square' | 'landscape'
export type ShareSurfaceTheme = 'paper' | 'carbon' | 'vermilion' | 'transparent' | 'photo'
export type ShareLayoutStyle = 'monograph' | 'minimal' | 'ledger'
export type ShareFontStyle = 'sans' | 'mono' | 'editorial'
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
  { label: 'PaceLab Signal', value: '#E5481F' },
  { label: 'Dark Accent', value: '#F0562B' },
  { label: 'Emerald Zone', value: '#10B981' },
  { label: 'Graphite Ink', value: '#111211' },
  { label: 'Stone White', value: '#F2F3F0' },
  { label: 'Amber Tempo', value: '#F59E0B' },
]

export const PHOTO_PLACEMENT_OPTIONS: Array<{
  id: SharePhotoPlacement
  label: string
  slots: number
  hint: string
}> = [
  { id: 'none', label: 'No Photos', slots: 0, hint: 'Clean PaceLab telemetry card' },
  { id: 'background', label: 'Full Backdrop', slots: 1, hint: 'Edge-to-edge photo with scrim' },
  { id: 'collage-2', label: '2-Up Split', slots: 2, hint: 'Two side-by-side rounded photos' },
  { id: 'collage-3', label: '3-Photo Grid', slots: 3, hint: 'Hero shot + two detail frames' },
  { id: 'collage-4', label: '4-Photo Sheet', slots: 4, hint: '2×2 rounded photo grid' },
  { id: 'inset-card', label: 'Inset Card', slots: 1, hint: 'Framed photo card beside route' },
  { id: 'side-strip', label: 'Film Strip', slots: 3, hint: '3-frame vertical strip beside route' },
]

export const SHARE_CARD_PRESETS: SharePresetDefinition[] = [
  {
    id: 'monograph-classic',
    name: 'PaceLab Light',
    description: 'Warm stone surface, elevated white cards & crisp trace',
    badge: '4:5',
    patch: {
      aspect: 'portrait',
      surface: 'paper',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#E5481F',
      photoPlacement: 'none',
      routeScale: 1,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 5.5,
      showRouteFrame: true,
      animationMode: 'draw',
      showElevation: true,
      showZones: true,
    },
  },
  {
    id: 'carbon-story-anim',
    name: 'PaceLab Dark Story',
    description: 'Graphite dark 9:16 with animated GPX trace & cards',
    badge: '9:16',
    patch: {
      aspect: 'story',
      surface: 'carbon',
      layout: 'minimal',
      fontStyle: 'sans',
      accentColor: '#F0562B',
      photoPlacement: 'none',
      routeScale: 1.15,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeRotationDeg: 0,
      routeStrokeWidth: 6.5,
      showRouteFrame: true,
      animationMode: 'loop',
      animationDurationSec: 3.5,
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'editorial-collage-3',
    name: '3-Photo Collage',
    description: 'Hero + 2 rounded photos with floating route overlay',
    badge: '3P',
    patch: {
      aspect: 'portrait',
      surface: 'paper',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#E5481F',
      photoPlacement: 'collage-3',
      photoGap: 14,
      photoDimPct: 16,
      photoFrameBorder: true,
      routeScale: 0.74,
      routeOffsetX: 0,
      routeOffsetY: 8,
      routeRotationDeg: 0,
      routeStrokeWidth: 6,
      showRouteFrame: false,
      animationMode: 'draw',
      showElevation: false,
      showZones: true,
    },
  },
  {
    id: 'carbon-duet',
    name: 'Dark Duet',
    description: '2-up photo header on graphite with clean route trace',
    badge: '2P',
    patch: {
      aspect: 'portrait',
      surface: 'carbon',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#F0562B',
      photoPlacement: 'collage-2',
      photoGap: 14,
      photoDimPct: 14,
      photoFrameBorder: true,
      routeScale: 0.78,
      routeOffsetX: 0,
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
    id: 'contact-sheet-4',
    name: 'Photo Grid 2×2',
    description: '2×2 square photo collage with crisp route & stats',
    badge: '4P',
    patch: {
      aspect: 'square',
      surface: 'paper',
      layout: 'minimal',
      fontStyle: 'sans',
      accentColor: '#E5481F',
      photoPlacement: 'collage-4',
      photoGap: 12,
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
    name: 'Inset Card',
    description: 'Rounded photo card paired beside an offset route',
    badge: '1P',
    patch: {
      aspect: 'portrait',
      surface: 'paper',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#E5481F',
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
    description: 'Vertical 3-photo strip + tall route & stat cards',
    badge: '9:16',
    patch: {
      aspect: 'story',
      surface: 'carbon',
      layout: 'monograph',
      fontStyle: 'sans',
      accentColor: '#F0562B',
      photoPlacement: 'side-strip',
      photoGap: 14,
      photoDimPct: 10,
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
      fontStyle: 'sans',
      photoPlacement: 'none',
      photoInkMode: 'light',
      accentColor: '#F0562B',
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
    fontStyle: 'sans',
    accentColor: '#E5481F',
    photoPlacement: 'none',
    photoInkMode: 'light',
    photoDimPct: 38,
    photoGap: 14,
    photoFrameBorder: true,
    routeStrokeWidth: 5.5,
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
  panel: string
  inset: string
  ink: string
  muted: string
  faint: string
  rule: string
  accent: string
  emerald: string
  slotBg: string
  badgeBg: string
  isTransparent: boolean
  zoneBars: [string, string, string, string, string]
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(17, 18, 17, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function resolvePalette(config: ShareCardConfig): ResolvedPalette {
  const isFullBgPhoto = config.surface === 'photo' || config.photoPlacement === 'background'
  const isTransparent = config.surface === 'transparent'
  const isLightInk =
    config.surface === 'carbon' ||
    config.surface === 'vermilion' ||
    ((isFullBgPhoto || isTransparent) && config.photoInkMode === 'light')

  const ink = isLightInk ? '#F2F3F0' : '#111211'
  const muted = hexToRgba(ink, 0.65)
  const faint = hexToRgba(ink, 0.45)
  const rule = isLightInk ? 'rgba(242, 243, 240, 0.12)' : 'rgba(17, 18, 17, 0.09)'

  let bg: string | null = '#F4F4F1'
  let panel = '#FFFFFF'
  let inset = '#EAEAE5'
  let slotBg = '#EAEAE5'
  let badgeBg = '#111211'

  if (config.surface === 'carbon') {
    bg = '#0B0C0B'
    panel = '#141514'
    inset = '#1D1F1D'
    slotBg = '#1D1F1D'
    badgeBg = '#F2F3F0'
  } else if (config.surface === 'vermilion') {
    bg = '#E5481F'
    panel = '#D03C16'
    inset = '#BD3411'
    slotBg = '#BD3411'
    badgeBg = '#FFFFFF'
  } else if (isTransparent) {
    bg = null
    panel = isLightInk ? 'rgba(11, 12, 11, 0.56)' : 'rgba(255, 255, 255, 0.72)'
    inset = isLightInk ? 'rgba(20, 21, 20, 0.55)' : 'rgba(244, 244, 241, 0.72)'
    slotBg = 'rgba(20, 21, 20, 0.35)'
    badgeBg = isLightInk ? '#F2F3F0' : '#111211'
  } else if (config.surface === 'photo') {
    bg = null
    panel = isLightInk ? 'rgba(11, 12, 11, 0.64)' : 'rgba(255, 255, 255, 0.80)'
    inset = isLightInk ? 'rgba(20, 21, 20, 0.55)' : 'rgba(244, 244, 241, 0.78)'
    slotBg = 'rgba(20, 21, 20, 0.35)'
    badgeBg = isLightInk ? '#F2F3F0' : '#111211'
  }

  const accent =
    config.surface === 'vermilion' &&
    (config.accentColor.toUpperCase() === '#E5481F' || config.accentColor.toUpperCase() === '#C83219')
      ? '#FFFFFF'
      : config.accentColor

  const emerald = isLightInk ? '#34D399' : '#10B981'

  const zoneBars: [string, string, string, string, string] = [
    '#64748B',
    '#10B981',
    '#F59E0B',
    '#E5481F',
    '#E11D48',
  ]

  return {
    bg,
    panel,
    inset,
    ink,
    muted,
    faint,
    rule,
    accent,
    emerald,
    slotBg,
    badgeBg,
    isTransparent,
    zoneBars,
  }
}

function getFontFamilies(style: ShareFontStyle): { display: string; body: string; mono: string } {
  const mono = '"JetBrains Mono", ui-monospace, monospace'
  const sans = '"Instrument Sans", system-ui, -apple-system, sans-serif'
  if (style === 'mono') {
    return { display: mono, body: sans, mono }
  }
  if (style === 'editorial') {
    return {
      display: '"Newsreader", Georgia, serif',
      body: sans,
      mono,
    }
  }
  return {
    display: sans,
    body: sans,
    mono,
  }
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function fillRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 1.5,
) {
  roundedRectPath(ctx, x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
}

function drawPaceLabMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  palette: ResolvedPalette,
  isVermilionSurface: boolean,
) {
  ctx.save()
  fillRoundedBox(ctx, x, y, size, size, Math.round(size * 0.28), palette.badgeBg)
  ctx.strokeStyle = isVermilionSurface ? '#E5481F' : palette.accent
  ctx.lineWidth = Math.max(2.5, size * 0.095)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const px = x + size * 0.2
  const py = y + size * 0.52
  const pw = size * 0.6
  ctx.beginPath()
  ctx.moveTo(px, py)
  ctx.lineTo(px + pw * 0.22, py)
  ctx.lineTo(px + pw * 0.38, y + size * 0.24)
  ctx.lineTo(px + pw * 0.62, y + size * 0.76)
  ctx.lineTo(px + pw * 0.78, py)
  ctx.lineTo(px + pw, py)
  ctx.stroke()
  ctx.restore()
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

function drawCoverImageInRoundedRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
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
  if (r > 0) {
    roundedRectPath(ctx, x, y, w, h, r)
  } else {
    ctx.beginPath()
    ctx.rect(x, y, w, h)
  }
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
  radius = 18,
) {
  ctx.save()
  if (img && img.complete && img.naturalWidth > 0) {
    drawCoverImageInRoundedRect(ctx, img, x, y, w, h, radius)
    if (dimPct > 0) {
      roundedRectPath(ctx, x, y, w, h, radius)
      ctx.fillStyle = `rgba(11, 12, 11, ${dimPct / 100})`
      ctx.fill()
    }
  } else {
    fillRoundedBox(ctx, x, y, w, h, radius, palette.slotBg, palette.rule, 1.5)

    ctx.fillStyle = palette.faint
    ctx.font = `500 18px ${monoFont}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`PHOTO 0${slotIndex + 1}`, x + w / 2, y + h / 2)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }

  if (frameBorder) {
    roundedRectPath(ctx, x, y, w, h, radius)
    ctx.strokeStyle = palette.rule
    ctx.lineWidth = 2
    ctx.stroke()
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
    const projected = pts.map(([lat, lng]) => [lng * cosLat, -lat] as [number, number])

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
      fillRoundedBox(ctx, x, cardY, cardW, cardH, 22, palette.panel, palette.rule, 1.5)
      drawPhotoSlot(
        ctx,
        images[0],
        x + 16,
        cardY + 16,
        cardW - 32,
        cardH - 74,
        0,
        palette,
        config.photoDimPct,
        false,
        monoFont,
        14,
      )
      ctx.fillStyle = palette.faint
      ctx.font = `500 17px ${monoFont}`
      ctx.textBaseline = 'bottom'
      ctx.fillText(activity.location.slice(0, 26), x + 20, cardY + cardH - 20)
      ctx.restore()
    } else {
      drawPhotoSlot(ctx, images[0], x, cardY, cardW, cardH, 0, palette, config.photoDimPct, false, monoFont, 20)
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

  if (config.showRouteFrame && !overPhoto && !palette.isTransparent) {
    // Modern PaceLab elevated telemetry plate (matches LandingPage route card)
    fillRoundedBox(ctx, x, y, w, h, 24, palette.panel, palette.rule, 1.5)

    ctx.save()
    ctx.strokeStyle = hexToRgba(palette.ink, 0.08)
    ctx.setLineDash([4, 9])
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x + w / 2, y + 22)
    ctx.lineTo(x + w / 2, y + h - 22)
    ctx.moveTo(x + 22, y + h / 2)
    ctx.lineTo(x + w - 22, y + h / 2)
    ctx.stroke()
    ctx.restore()
  }

  if (normalizedPoints.length < 2) {
    ctx.restore()
    return
  }

  const centerX = x + w / 2 + config.routeOffsetX
  const centerY = y + h / 2 + config.routeOffsetY
  const baseRadius = Math.min(w, h) * 0.39 * config.routeScale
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

  // Subtle guide silhouette while animating
  if (config.showGhostPath && clampedProgress < 1 && config.animationMode !== 'static') {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(canvasPts[0][0], canvasPts[0][1])
    for (let i = 1; i < canvasPts.length; i++) {
      ctx.lineTo(canvasPts[i][0], canvasPts[i][1])
    }
    ctx.strokeStyle = palette.ink
    ctx.globalAlpha = 0.14
    ctx.lineWidth = Math.max(2.5, config.routeStrokeWidth * 0.65)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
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

  // Crisp legibility halo over photos or transparent stickers
  if (overPhoto || config.surface === 'transparent') {
    ctx.save()
    ctx.strokeStyle = 'rgba(11, 12, 11, 0.48)'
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

  // Modern circular emerald Start marker + accent Finish beacon (matches LandingPage)
  const startR = Math.max(config.routeStrokeWidth * 1.15, 7)
  ctx.beginPath()
  ctx.arc(canvasPts[0][0], canvasPts[0][1], startR, 0, Math.PI * 2)
  ctx.fillStyle = palette.emerald
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = palette.panel
  ctx.stroke()

  const headR = Math.max(config.routeStrokeWidth * 1.25, 8)
  ctx.beginPath()
  ctx.arc(headX, headY, headR, 0, Math.PI * 2)
  ctx.fillStyle = palette.accent
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#FFFFFF'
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
  fonts: { display: string; body: string; mono: string },
) {
  const safe = profile.length >= 2 ? profile : [0, 0]
  const minVal = Math.min(...safe)
  const maxVal = Math.max(...safe)
  const span = Math.max(maxVal - minVal, 10)

  ctx.save()
  fillRoundedBox(ctx, x, y, w, h, 20, palette.panel, palette.rule, 1.5)

  const innerX = x + 24
  const innerW = w - 48
  ctx.font = `600 18px ${fonts.body}`
  ctx.fillStyle = palette.muted
  ctx.textBaseline = 'top'
  ctx.fillText('Elevation profile', innerX, y + 18)

  ctx.textAlign = 'right'
  ctx.font = `500 17px ${fonts.mono}`
  ctx.fillStyle = palette.faint
  ctx.fillText(`${minVal}–${maxVal} m`, x + w - 24, y + 19)
  ctx.textAlign = 'left'

  const chartY = y + 48
  const chartH = Math.max(h - 68, 36)

  const coords = safe.map((val, idx) => {
    const px = innerX + (idx / Math.max(safe.length - 1, 1)) * innerW
    const norm = (val - minVal) / span
    const py = chartY + chartH - norm * (chartH - 8)
    return [px, py] as [number, number]
  })

  ctx.fillStyle = hexToRgba(palette.accent, 0.12)
  ctx.beginPath()
  ctx.moveTo(innerX, chartY + chartH)
  coords.forEach(([px, py]) => ctx.lineTo(px, py))
  ctx.lineTo(innerX + innerW, chartY + chartH)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = palette.accent
  ctx.lineWidth = 3.2
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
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
  fonts: { display: string; body: string; mono: string },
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
  const boxH = 84
  fillRoundedBox(ctx, x, y, w, boxH, 18, palette.panel, palette.rule, 1.5)

  ctx.font = `600 18px ${fonts.body}`
  ctx.fillStyle = palette.muted
  ctx.textBaseline = 'top'
  ctx.fillText('Heart-rate zones (Z1–Z5)', x + 22, y + 16)

  ctx.textAlign = 'right'
  ctx.font = `600 18px ${fonts.mono}`
  ctx.fillStyle = palette.emerald
  ctx.fillText(`${aerobicPct}% aerobic`, x + w - 22, y + 16)
  ctx.textAlign = 'left'

  const barX = x + 22
  const barY = y + 48
  const barW = w - 44
  const barH = 16

  roundedRectPath(ctx, barX, barY, barW, barH, barH / 2)
  ctx.fillStyle = palette.inset
  ctx.fill()
  ctx.clip()

  let cursor = barX
  vals.forEach((v, idx) => {
    const segW = (v / total) * barW
    if (segW > 0) {
      ctx.fillStyle = palette.zoneBars[idx]
      ctx.fillRect(cursor, barY, segW + 0.5, barH)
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
    list.push({ label: 'Distance', value: activity.distanceKm.toFixed(2), unit: 'km' })
  }
  if (config.metrics.pace && activity.distanceKm > 0) {
    const raw = formatActivityPrimaryMetric(activity)
    const parts = raw.split(' ')
    list.push({
      label: activity.isRun
        ? 'Avg pace'
        : activity.sportCategory === 'Swim'
          ? 'Swim pace'
          : 'Avg speed',
      value: parts[0],
      unit: parts.slice(1).join(' '),
    })
  }
  if (config.metrics.duration) {
    list.push({ label: 'Moving time', value: formatDuration(activity.movingTimeSec) })
  }
  if (config.metrics.hr) {
    list.push({ label: 'Avg HR', value: String(activity.avgHr), unit: 'bpm', accent: true })
  }
  if (config.metrics.elevation && activity.elevationGainM > 0) {
    list.push({ label: 'Elevation', value: `+${activity.elevationGainM}`, unit: 'm' })
  }
  if (config.metrics.cadence) {
    if (activity.cadenceSpm > 0) {
      list.push({
        label: 'Cadence',
        value: String(activity.cadenceSpm),
        unit: activity.isRun ? 'spm' : 'rpm',
      })
    } else {
      list.push({ label: 'Max HR', value: String(activity.maxHr), unit: 'bpm' })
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
  const gap = 14
  const cellW = (w - gap * (cols - 1)) / cols
  const rowH = compact ? 102 : 118

  ctx.save()

  items.forEach((item, idx) => {
    const r = Math.floor(idx / cols)
    const c = idx % cols
    const cx = x + c * (cellW + gap)
    const cy = y + r * (rowH + gap)

    fillRoundedBox(ctx, cx, cy, cellW, rowH, 18, palette.panel, palette.rule, 1.5)

    ctx.font = `500 ${compact ? 17 : 18}px ${fonts.body}`
    ctx.fillStyle = palette.muted
    ctx.textBaseline = 'top'
    ctx.fillText(item.label, cx + 22, cy + (compact ? 16 : 18))

    const valueFontSize = compact ? 38 : 46
    ctx.font = `600 ${valueFontSize}px ${fonts.mono}`
    ctx.fillStyle = item.accent ? palette.accent : palette.ink
    ctx.fillText(item.value, cx + 22, cy + (compact ? 42 : 46))

    if (item.unit) {
      const valW = ctx.measureText(item.value).width
      ctx.font = `500 ${compact ? 18 : 20}px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.fillText(item.unit, cx + 22 + valW + 7, cy + (compact ? 58 : 66))
    }
  })

  ctx.restore()
  return rows * rowH + Math.max(0, rows - 1) * gap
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
      drawCoverImageInRoundedRect(ctx, photoImages[0], 0, 0, W, H, 0)
      const scrimColor =
        config.photoInkMode === 'light'
          ? `rgba(11, 12, 11, ${config.photoDimPct / 100})`
          : `rgba(244, 244, 241, ${config.photoDimPct / 100})`
      ctx.fillStyle = scrimColor
      ctx.fillRect(0, 0, W, H)
    } else {
      ctx.fillStyle = config.photoInkMode === 'light' ? '#0B0C0B' : '#F4F4F1'
      ctx.fillRect(0, 0, W, H)
      drawPhotoSlot(ctx, undefined, 0, 0, W, H, 0, palette, 0, false, fonts.mono, 0)
    }
  } else if (palette.bg) {
    ctx.fillStyle = palette.bg
    ctx.fillRect(0, 0, W, H)
  }

  const isLandscape = config.aspect === 'landscape'
  const margin = isLandscape ? 64 : 68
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
    const rightX = margin + leftW + 36
    const rightW = contentW - leftW - 36
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `500 20px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, leftW)
      cursorY += 36
    }

    const titleSize = config.fontStyle === 'mono' ? 48 : 60
    ctx.font = `700 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, leftW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.08
    })

    if (config.customCaption.trim()) {
      cursorY += 10
      ctx.font = `400 22px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, leftW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 32
      })
    }

    cursorY += 24
    const metricsH = drawMetricsGrid(ctx, metrics, margin, cursorY, leftW, palette, fonts, true)
    cursorY += metricsH + 20

    if (config.showZones && cursorY + 84 < footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, leftW, palette, fonts)
    }

    if (hasVisual) {
      const elevReserve = showElev ? 148 : 0
      const stageH = Math.max(footerY - margin - elevReserve - 24, 220)
      drawStageMediaAndRoute(rightX, margin, rightW, stageH)

      if (showElev) {
        drawElevationInBox(
          ctx,
          activity.elevationProfile,
          rightX,
          margin + stageH + 18,
          rightW,
          126,
          palette,
          fonts,
        )
      }
    }
  } else if (config.layout === 'minimal') {
    // 3. Minimal Telemetry (visual stage on top, tactile metric cards below)
    let cursorY = margin
    const hasVisual = config.showRoute || hasStageCollage

    if (hasVisual) {
      const stageH = Math.round(H * (config.aspect === 'story' ? 0.46 : 0.42))
      drawStageMediaAndRoute(margin, cursorY, contentW, stageH)
      cursorY += stageH + 28
    } else {
      cursorY += Math.round(H * 0.14)
    }

    const titleSize = config.aspect === 'story' ? 68 : 54
    ctx.font = `700 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, contentW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.08
    })

    if (config.customSubtitle.trim()) {
      cursorY += 8
      ctx.font = `500 20px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 38
    } else {
      cursorY += 16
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
    cursorY += metricsH + 18

    if (config.showZones && cursorY + 84 < footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts)
    }
  } else if (config.layout === 'ledger') {
    // 4. Data Ledger (oversized distance anchor + rounded metric cards + stage)
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `500 20px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 36
    }

    const heroValue =
      activity.distanceKm > 0
        ? `${activity.distanceKm.toFixed(2)}`
        : formatDuration(activity.movingTimeSec)
    const heroUnit = activity.distanceKm > 0 ? 'km' : ''
    const heroSize = config.aspect === 'story' ? 152 : 120
    ctx.font = `700 ${heroSize}px ${fonts.mono}`
    ctx.fillStyle = palette.accent
    ctx.textBaseline = 'top'
    ctx.fillText(heroValue, margin, cursorY)
    if (heroUnit) {
      const vw = ctx.measureText(heroValue).width
      ctx.font = `500 38px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.fillText(heroUnit, margin + vw + 14, cursorY + heroSize * 0.54)
    }
    cursorY += heroSize * 1.02

    const titleSize = 44
    ctx.font = `700 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, contentW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.12
    })

    if (config.customCaption.trim()) {
      cursorY += 8
      ctx.font = `400 22px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, contentW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 32
      })
    }

    cursorY += 20
    const metricsH = drawMetricsGrid(ctx, metrics, margin, cursorY, contentW, palette, fonts, true)
    cursorY += metricsH + 20

    const bottomReserve = (config.showZones ? 102 : 0) + 18
    const availH = footerY - cursorY - bottomReserve
    const hasVisual = config.showRoute || hasStageCollage

    if (hasVisual && availH > 140) {
      if (showElev && !hasStageCollage && availH > 160) {
        const halfW = (contentW - 20) / 2
        drawStageMediaAndRoute(margin, cursorY, halfW, availH)
        drawElevationInBox(
          ctx,
          activity.elevationProfile,
          margin + halfW + 20,
          cursorY + Math.max(0, (availH - 160) / 2),
          halfW,
          Math.min(availH, 160),
          palette,
          fonts,
        )
      } else {
        drawStageMediaAndRoute(margin, cursorY, contentW, availH)
      }
      cursorY += availH + 18
    } else if (showElev && availH > 100) {
      drawElevationInBox(
        ctx,
        activity.elevationProfile,
        margin,
        cursorY,
        contentW,
        Math.min(availH, 150),
        palette,
        fonts,
      )
      cursorY += Math.min(availH, 150) + 18
    }

    if (config.showZones && cursorY + 84 <= footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts)
    }
  } else {
    // 5. Flagship Modern PaceLab Studio Layout
    let cursorY = margin

    if (config.customSubtitle.trim()) {
      ctx.font = `500 20px ${fonts.mono}`
      ctx.fillStyle = palette.muted
      ctx.textBaseline = 'top'
      ctx.fillText(config.customSubtitle.trim(), margin, cursorY, contentW)
      cursorY += 36
    }

    const titleSize = config.aspect === 'story' ? 74 : config.aspect === 'square' ? 54 : 64
    ctx.font = `700 ${titleSize}px ${fonts.display}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const titleLines = wrapTextLines(ctx, config.customTitle || activity.name, contentW, 2)
    titleLines.forEach((line) => {
      ctx.fillText(line, margin, cursorY)
      cursorY += titleSize * 1.06
    })

    if (config.customCaption.trim()) {
      cursorY += 10
      ctx.font = `400 23px ${fonts.body}`
      ctx.fillStyle = palette.muted
      const capLines = wrapTextLines(ctx, config.customCaption, contentW, 2)
      capLines.forEach((line) => {
        ctx.fillText(line, margin, cursorY)
        cursorY += 32
      })
    }

    cursorY += 22

    const metricRows = metrics.length === 0 ? 0 : metrics.length <= 3 ? 1 : 2
    const rowH = config.aspect === 'square' ? 102 : 118
    const metricsReserve =
      metricRows * rowH + Math.max(0, metricRows - 1) * 14 + (metricRows > 0 ? 20 : 0)
    const elevReserve = showElev ? 142 : 0
    const zoneReserve = config.showZones ? 102 : 0
    const stageAvailH = footerY - cursorY - metricsReserve - elevReserve - zoneReserve - 20
    const hasVisual = config.showRoute || hasStageCollage

    if (hasVisual && stageAvailH > 140) {
      drawStageMediaAndRoute(margin, cursorY, contentW, stageAvailH)
      cursorY += stageAvailH + 20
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
      cursorY += mh + 18
    }

    if (showElev && cursorY + 122 <= footerY) {
      drawElevationInBox(
        ctx,
        activity.elevationProfile,
        margin,
        cursorY,
        contentW,
        124,
        palette,
        fonts,
      )
      cursorY += 142
    }

    if (config.showZones && cursorY + 84 <= footerY) {
      drawZonesInBox(ctx, activity, margin, cursorY, contentW, palette, fonts)
    }
  }

  // 6. Modern PaceLab Footer with Pulse Icon Mark
  if (footerH > 0) {
    ctx.save()
    const markSize = 36
    const markY = H - margin - markSize

    if (config.showWatermark) {
      drawPaceLabMark(
        ctx,
        margin,
        markY,
        markSize,
        palette,
        config.surface === 'vermilion',
      )
      ctx.textBaseline = 'middle'
      ctx.font = `700 26px ${fonts.body}`
      ctx.fillStyle = palette.ink
      ctx.fillText('PaceLab', margin + markSize + 12, markY + markSize / 2)
    }

    if (config.showCoordinates) {
      ctx.textBaseline = 'middle'
      ctx.font = `500 18px ${fonts.mono}`
      ctx.fillStyle = palette.faint
      ctx.textAlign = 'right'
      ctx.fillText(activity.coordinatesLabel, W - margin, markY + markSize / 2)
    }
    ctx.restore()
  }
}
