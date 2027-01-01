import { formatDuration, formatPace } from '../data/mockRuns'
import { translateSportCategory, type Language } from '../context/LanguageContext'
import type { RecapSummary } from './recapEngine'
import { sampleActivityRoutePoints } from './shareCardRenderer'

export type RecapThemeId = 'carbon' | 'studio' | 'vermilion' | 'emerald'
export type RecapExportFormat = 'story' | 'portrait'

export interface RecapThemePalette {
  id: RecapThemeId
  label: string
  bg: string
  panel: string
  inset: string
  fg: string
  muted: string
  rule: string
  accent: string
  secondary: string
  badgeBg: string
  badgeInk: string
}

export const RECAP_THEMES: Record<RecapThemeId, RecapThemePalette> = {
  carbon: {
    id: 'carbon',
    label: 'PaceLab Dark',
    bg: '#0B0C0B',
    panel: '#141514',
    inset: '#1D1F1D',
    fg: '#F2F3F0',
    muted: 'rgba(242,243,240,0.58)',
    rule: 'rgba(242,243,240,0.10)',
    accent: '#F0562B',
    secondary: '#34D399',
    badgeBg: '#F2F3F0',
    badgeInk: '#0B0C0B',
  },
  studio: {
    id: 'studio',
    label: 'PaceLab Light',
    bg: '#F4F4F1',
    panel: '#FFFFFF',
    inset: '#EAEAE5',
    fg: '#111211',
    muted: 'rgba(17,18,17,0.58)',
    rule: 'rgba(17,18,17,0.09)',
    accent: '#E5481F',
    secondary: '#10B981',
    badgeBg: '#111211',
    badgeInk: '#F4F4F1',
  },
  vermilion: {
    id: 'vermilion',
    label: 'Signal',
    bg: '#E5481F',
    panel: '#D03C16',
    inset: '#BD3411',
    fg: '#FFFFFF',
    muted: 'rgba(255,255,255,0.78)',
    rule: 'rgba(255,255,255,0.20)',
    accent: '#FFFFFF',
    secondary: '#FDE68A',
    badgeBg: '#FFFFFF',
    badgeInk: '#E5481F',
  },
  emerald: {
    id: 'emerald',
    label: 'Alpine',
    bg: '#0B1A14',
    panel: '#12261E',
    inset: '#1A3429',
    fg: '#F2F6F4',
    muted: 'rgba(242,246,244,0.62)',
    rule: 'rgba(242,246,244,0.12)',
    accent: '#34D399',
    secondary: '#FBBF24',
    badgeBg: '#F2F6F4',
    badgeInk: '#0B1A14',
  },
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

function fillRoundedCard(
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

function drawPaceLabBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  t: RecapThemePalette,
) {
  ctx.save()
  fillRoundedCard(ctx, x, y, size, size, Math.round(size * 0.28), t.badgeBg)
  // Crisp activity pulse waveform inside badge
  ctx.strokeStyle = t.id === 'vermilion' ? '#E5481F' : t.accent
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

/**
 * Renders a crisp high-DPI (1080×1920 Story or 1080×1350 Portrait) Recap Poster
 * styled to match the modern tactile PaceLab interface.
 */
export function renderRecapPosterToCanvas(
  canvas: HTMLCanvasElement,
  recap: RecapSummary,
  athleteName: string,
  themeId: RecapThemeId,
  format: RecapExportFormat,
  lang: Language = 'en',
) {
  const sl = lang === 'sl'
  const W = 1080
  const H = format === 'story' ? 1920 : 1350
  canvas.width = W
  canvas.height = H

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const t = RECAP_THEMES[themeId]
  const pad = 64
  const contentW = W - pad * 2
  const isStory = format === 'story'

  // Base Canvas Surface
  ctx.fillStyle = t.bg
  ctx.fillRect(0, 0, W, H)

  // Top Header Bar (PaceLab Mark + Period Pill + Date Range)
  let y = isStory ? 68 : 54
  const badgeSize = 44
  drawPaceLabBadge(ctx, pad, y, badgeSize, t)

  ctx.textBaseline = 'middle'
  ctx.fillStyle = t.fg
  ctx.font = '700 28px "Instrument Sans", sans-serif'
  ctx.fillText('PaceLab', pad + badgeSize + 14, y + badgeSize / 2)

  // Period Pill next to brand
  const periodLabel = sl ? recap.period.labelSl : recap.period.label
  const periodHeadline = sl ? recap.period.headlineSl : recap.period.headline
  ctx.font = '600 18px "JetBrains Mono", monospace'
  const pillText = periodLabel.toUpperCase()
  const pillW = ctx.measureText(pillText).width + 32
  const pillX = pad + badgeSize + 146
  fillRoundedCard(ctx, pillX, y + 6, pillW, 32, 16, t.inset, t.rule, 1.5)
  ctx.fillStyle = t.accent
  ctx.fillText(pillText, pillX + 16, y + 22)

  // Date Range on right
  ctx.textAlign = 'right'
  ctx.fillStyle = t.muted
  ctx.font = '500 19px "JetBrains Mono", monospace'
  ctx.fillText(recap.dateRangeLabel, W - pad, y + badgeSize / 2)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'

  // Athlete & Headline
  y += badgeSize + (isStory ? 44 : 28)
  ctx.fillStyle = t.muted
  ctx.font = '500 22px "JetBrains Mono", monospace'
  ctx.fillText(athleteName, pad, y)

  y += 32
  ctx.fillStyle = t.fg
  ctx.font = `700 ${isStory ? 78 : 62}px "Instrument Sans", sans-serif`
  ctx.fillText(periodHeadline, pad, y)

  y += isStory ? 104 : 80

  // 6 Tactile Rounded KPI Cards (2x3 grid)
  const tileGap = isStory ? 18 : 14
  const tileW = (contentW - tileGap) / 2
  const tileH = isStory ? 148 : 116
  const heroTiles = [
    {
      label: sl ? 'Skupna razdalja (vsi športi)' : 'Total distance (all sports)',
      value: `${recap.totalDistanceKm.toFixed(1)}`,
      unit: 'km',
      sub: sl
        ? `${recap.totalSessions} aktivnosti · ${recap.sportBreakdown.length} športov`
        : `${recap.totalSessions} sessions · ${recap.sportBreakdown.length} sports`,
      accent: true,
    },
    {
      label: sl ? 'Tekaška razdalja' : 'Running distance',
      value: `${recap.runDistanceKm.toFixed(1)}`,
      unit: 'km',
      sub: sl
        ? `${recap.runSessions} tekov · ${recap.marathonEquivalents}× maraton`
        : `${recap.runSessions} runs · ${recap.marathonEquivalents}× marathon`,
      accent: false,
    },
    {
      label: sl ? 'Aktivni čas' : 'Active time',
      value: formatDuration(recap.totalMovingSec),
      unit: '',
      sub: sl
        ? `${recap.longestStreakWeeks} aktivnih tednov`
        : `${recap.longestStreakWeeks} active weeks`,
      accent: false,
    },
    {
      label: sl ? 'Utežen tekaški tempo' : 'Weighted run pace',
      value: recap.weightedRunPaceSec > 0 ? formatPace(recap.weightedRunPaceSec) : '--',
      unit: recap.weightedRunPaceSec > 0 ? '/km' : '',
      sub: recap.fastestRun
        ? `${sl ? 'Najhitrejši' : 'Best'}: ${formatPace(recap.fastestRun.avgPaceSecPerKm)} /km`
        : sl
          ? 'Brez tekov'
          : 'No runs',
      accent: false,
    },
    {
      label: sl ? 'Premagani vzpon' : 'Elevation gain',
      value: `+${recap.totalElevationM.toLocaleString()}`,
      unit: 'm',
      sub: `${recap.everestRatio}× Mt. Everest`,
      accent: false,
    },
    {
      label: sl ? 'Aerobno ravnovesje' : 'Aerobic balance',
      value: `${recap.aerobicPct}%`,
      unit: 'Z1–Z2',
      sub: sl
        ? `Povp. ${recap.avgHrAll} bpm · Maks. ${recap.peakHrAll} bpm`
        : `Avg ${recap.avgHrAll} bpm · Peak ${recap.peakHrAll} bpm`,
      accent: false,
      secondary: true,
    },
  ]

  heroTiles.forEach((tile, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const tx = pad + col * (tileW + tileGap)
    const ty = y + row * (tileH + tileGap)

    fillRoundedCard(ctx, tx, ty, tileW, tileH, 22, t.panel, t.rule, 1.5)

    // Subtle status dot top-right
    ctx.beginPath()
    ctx.arc(tx + tileW - 26, ty + 28, 5, 0, Math.PI * 2)
    ctx.fillStyle = tile.accent ? t.accent : tile.secondary ? t.secondary : t.rule
    ctx.fill()

    ctx.fillStyle = t.muted
    ctx.font = `500 ${isStory ? 19 : 16}px "Instrument Sans", sans-serif`
    ctx.fillText(tile.label, tx + 26, ty + (isStory ? 20 : 16))

    const valFontSize = isStory ? 48 : 38
    ctx.fillStyle = tile.accent ? t.accent : tile.secondary ? t.secondary : t.fg
    ctx.font = `600 ${valFontSize}px "JetBrains Mono", monospace`
    ctx.fillText(tile.value, tx + 26, ty + (isStory ? 50 : 40))

    if (tile.unit) {
      const vw = ctx.measureText(tile.value).width
      ctx.fillStyle = t.muted
      ctx.font = `500 ${isStory ? 20 : 17}px "JetBrains Mono", monospace`
      ctx.fillText(tile.unit, tx + 26 + vw + 8, ty + (isStory ? 74 : 58))
    }

    ctx.fillStyle = t.muted
    ctx.font = `400 ${isStory ? 18 : 15}px "JetBrains Mono", monospace`
    ctx.fillText(tile.sub.slice(0, 36), tx + 26, ty + tileH - (isStory ? 34 : 26))
  })

  y += tileH * 3 + tileGap * 2 + (isStory ? 26 : 18)

  // Middle Split: Signature Route Card + Archetype & Sports Card
  const midH = isStory ? 360 : 244
  const leftW = Math.round((contentW - tileGap) * 0.52)
  const rightW = contentW - tileGap - leftW

  // Left: Signature Route Card (matching LandingPage telemetry card)
  fillRoundedCard(ctx, pad, y, leftW, midH, 24, t.panel, t.rule, 1.5)

  ctx.fillStyle = t.muted
  ctx.font = '500 18px "Instrument Sans", sans-serif'
  ctx.fillText(sl ? 'Ključna pot' : 'Signature route', pad + 26, y + 22)

  // Inner route stage inset
  const stageX = pad + 20
  const stageY = y + 54
  const stageW = leftW - 40
  const stageH = midH - 134
  fillRoundedCard(ctx, stageX, stageY, stageW, stageH, 16, t.inset, t.rule, 1)

  // Subtle dashed crosshairs
  ctx.save()
  ctx.strokeStyle = t.rule
  ctx.setLineDash([4, 8])
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(stageX + stageW / 2, stageY + 14)
  ctx.lineTo(stageX + stageW / 2, stageY + stageH - 14)
  ctx.moveTo(stageX + 14, stageY + stageH / 2)
  ctx.lineTo(stageX + stageW - 14, stageY + stageH / 2)
  ctx.stroke()
  ctx.restore()

  if (recap.signatureActivity) {
    const pts = sampleActivityRoutePoints(recap.signatureActivity, 200)
    if (pts.length >= 2) {
      const cx = stageX + stageW / 2
      const cy = stageY + stageH / 2
      const rad = Math.min(stageW - 60, stageH - 44) * 0.46
      const canvasPts = pts.map(([nx, ny]) => [cx + nx * rad, cy + ny * rad] as [number, number])

      ctx.save()
      ctx.beginPath()
      canvasPts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.strokeStyle = t.accent
      ctx.lineWidth = 5.5
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()

      // Start (emerald) & End (accent) circles
      ctx.beginPath()
      ctx.arc(canvasPts[0][0], canvasPts[0][1], 7, 0, Math.PI * 2)
      ctx.fillStyle = t.secondary
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = t.panel
      ctx.stroke()

      const last = canvasPts[canvasPts.length - 1]
      ctx.beginPath()
      ctx.arc(last[0], last[1], 7.5, 0, Math.PI * 2)
      ctx.fillStyle = t.accent
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = t.panel
      ctx.stroke()
      ctx.restore()
    }

    ctx.fillStyle = t.fg
    ctx.font = '600 22px "Instrument Sans", sans-serif'
    ctx.fillText(recap.signatureActivity.name.slice(0, 28), pad + 26, y + midH - 64)
    ctx.fillStyle = t.muted
    ctx.font = '500 17px "JetBrains Mono", monospace'
    ctx.fillText(
      `${recap.signatureActivity.distanceKm.toFixed(1)} km · ${recap.signatureActivity.date}`,
      pad + 26,
      y + midH - 34,
    )
  }

  // Right: Archetype + Sport Mix Card
  const rx = pad + leftW + tileGap
  fillRoundedCard(ctx, rx, y, rightW, midH, 24, t.panel, t.rule, 1.5)

  ctx.fillStyle = t.muted
  ctx.font = '500 18px "Instrument Sans", sans-serif'
  ctx.fillText(sl ? 'Profil športnika' : 'Athlete profile', rx + 26, y + 22)

  ctx.fillStyle = t.secondary
  ctx.font = `700 ${isStory ? 40 : 32}px "Instrument Sans", sans-serif`
  ctx.fillText(recap.archetype.title, rx + 26, y + 52)

  ctx.fillStyle = t.muted
  ctx.font = '400 19px "Instrument Sans", sans-serif'
  ctx.fillText(recap.archetype.subtitle.slice(0, 30), rx + 26, y + (isStory ? 102 : 92))

  // Top 3 Sports with pill progress tracks
  const sportTopY = y + (isStory ? 156 : 132)
  recap.sportBreakdown.slice(0, 3).forEach((sp, i) => {
    const sy = sportTopY + i * (isStory ? 64 : 34)
    ctx.fillStyle = t.fg
    ctx.font = `600 ${isStory ? 19 : 17}px "Instrument Sans", sans-serif`
    ctx.fillText(translateSportCategory(sp.category, lang), rx + 26, sy)

    ctx.textAlign = 'right'
    ctx.fillStyle = t.muted
    ctx.font = `500 ${isStory ? 18 : 16}px "JetBrains Mono", monospace`
    ctx.fillText(`${sp.sessions}× · ${sp.pctTime}%`, rx + rightW - 26, sy + 1)
    ctx.textAlign = 'left'

    if (isStory) {
      const barY = sy + 30
      const barW = rightW - 52
      fillRoundedCard(ctx, rx + 26, barY, barW, 12, 6, t.inset)
      fillRoundedCard(
        ctx,
        rx + 26,
        barY,
        Math.max(14, (sp.pctTime / 100) * barW),
        12,
        6,
        i === 0 ? t.accent : t.secondary,
      )
    }
  })

  y += midH + (isStory ? 26 : 18)

  // Heart-Rate Zones Card (pill-rounded bar with PaceLab Z1–Z5 palette)
  const zoneCardH = isStory ? 116 : 98
  fillRoundedCard(ctx, pad, y, contentW, zoneCardH, 22, t.panel, t.rule, 1.5)

  ctx.fillStyle = t.fg
  ctx.font = '600 20px "Instrument Sans", sans-serif'
  ctx.fillText(
    sl ? 'Večšportne cone srčnega utripa (Z1–Z5)' : 'Multi-Sport Heart-Rate Zones (Z1–Z5)',
    pad + 26,
    y + 22,
  )
  ctx.textAlign = 'right'
  ctx.fillStyle = t.secondary
  ctx.font = '600 19px "JetBrains Mono", monospace'
  ctx.fillText(`${recap.aerobicPct}% ${sl ? 'aerobno' : 'aerobic'}`, pad + contentW - 26, y + 23)
  ctx.textAlign = 'left'

  const zBarX = pad + 26
  const zBarY = y + (isStory ? 66 : 56)
  const zBarW = contentW - 52
  const zBarH = 22
  const zTotal = Math.max(recap.totalZoneMins, 1)
  const zColors = ['#64748B', '#10B981', '#F59E0B', '#E5481F', '#E11D48']
  const zVals = [recap.zones.z1, recap.zones.z2, recap.zones.z3, recap.zones.z4, recap.zones.z5]

  ctx.save()
  roundedRectPath(ctx, zBarX, zBarY, zBarW, zBarH, zBarH / 2)
  ctx.fillStyle = t.inset
  ctx.fill()
  ctx.clip()
  let zx = zBarX
  zVals.forEach((v, i) => {
    const sw = (v / zTotal) * zBarW
    if (sw > 0) {
      ctx.fillStyle = zColors[i]
      ctx.fillRect(zx, zBarY, sw + 0.5, zBarH)
      zx += sw
    }
  })
  ctx.restore()

  y += zoneCardH + (isStory ? 26 : 18)

  // Standout Highlights Card (Story format)
  if (isStory) {
    const highlights = [
      recap.longestRun
        ? {
            k: sl ? 'Najdaljši tek' : 'Longest run',
            v: `${recap.longestRun.distanceKm.toFixed(1)} km — ${recap.longestRun.name}`,
          }
        : null,
      recap.fastestRun
        ? {
            k: sl ? 'Najhitrejši tek' : 'Fastest run',
            v: `${formatPace(recap.fastestRun.avgPaceSecPerKm)} /km — ${recap.fastestRun.name}`,
          }
        : null,
      recap.mostActiveDay
        ? {
            k: sl ? 'Najaktivnejši dan' : 'Prime day',
            v: `${recap.mostActiveDay.label} (${recap.mostActiveDay.sessions}× · ${recap.mostActiveDay.minutes} min)`,
          }
        : null,
      recap.peakWeekKm > 0
        ? {
            k: sl ? 'Najmočnejši teden' : 'Peak run week',
            v: `${recap.peakWeekKm.toFixed(1)} km ${sl ? 'v enem tednu' : 'in a single week'}`,
          }
        : null,
    ].filter((item): item is { k: string; v: string } => Boolean(item))

    if (highlights.length > 0) {
      const hCardH = 74 + highlights.length * 60
      fillRoundedCard(ctx, pad, y, contentW, hCardH, 24, t.panel, t.rule, 1.5)

      ctx.fillStyle = t.muted
      ctx.font = '600 18px "JetBrains Mono", monospace'
      ctx.fillText(sl ? 'IZSTOPAJOČI DOSEŽKI' : 'STANDOUT HIGHLIGHTS', pad + 26, y + 24)

      highlights.forEach((item, idx) => {
        const hy = y + 66 + idx * 60
        if (idx > 0) {
          ctx.strokeStyle = t.rule
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(pad + 26, hy - 14)
          ctx.lineTo(pad + contentW - 26, hy - 14)
          ctx.stroke()
        }
        ctx.fillStyle = t.muted
        ctx.font = '500 19px "Instrument Sans", sans-serif'
        ctx.fillText(item.k, pad + 26, hy + 2)
        ctx.fillStyle = t.fg
        ctx.font = '600 22px "Instrument Sans", sans-serif'
        ctx.fillText(item.v.slice(0, 40), pad + 250, hy)
      })
    }
  }

  // Clean Footer
  const footerY = H - pad - 18
  ctx.fillStyle = t.muted
  ctx.font = '500 19px "JetBrains Mono", monospace'
  ctx.fillText(sl ? 'Ustvarjeno s PaceLab' : 'Generated with PaceLab', pad, footerY)

  ctx.textAlign = 'right'
  ctx.fillStyle = t.fg
  ctx.font = '600 19px "JetBrains Mono", monospace'
  ctx.fillText('pacelab.web.app', W - pad, footerY)
  ctx.textAlign = 'left'
}
