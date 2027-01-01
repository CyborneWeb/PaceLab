import { formatDuration, formatPace } from '../data/mockRuns'
import { translateSportCategory, type Language } from '../context/LanguageContext'
import type { RecapSummary } from './recapEngine'
import { sampleActivityRoutePoints } from './shareCardRenderer'

export type RecapThemeId = 'carbon' | 'vermilion' | 'studio' | 'emerald'
export type RecapExportFormat = 'story' | 'portrait'

export interface RecapThemePalette {
  id: RecapThemeId
  label: string
  bg: string
  panel: string
  fg: string
  muted: string
  rule: string
  accent: string
  secondary: string
}

export const RECAP_THEMES: Record<RecapThemeId, RecapThemePalette> = {
  carbon: {
    id: 'carbon',
    label: 'Carbon',
    bg: '#0D0E0D',
    panel: '#171917',
    fg: '#F4F4F0',
    muted: '#9A9B96',
    rule: 'rgba(244,244,240,0.12)',
    accent: '#F0562B',
    secondary: '#34D399',
  },
  vermilion: {
    id: 'vermilion',
    label: 'Track',
    bg: '#D93B16',
    panel: '#C23110',
    fg: '#FCFBF8',
    muted: 'rgba(252,251,248,0.75)',
    rule: 'rgba(252,251,248,0.22)',
    accent: '#FCFBF8',
    secondary: '#FDE68A',
  },
  studio: {
    id: 'studio',
    label: 'Studio Light',
    bg: '#F4F4F1',
    panel: '#FFFFFF',
    fg: '#111211',
    muted: '#646662',
    rule: 'rgba(17,18,17,0.11)',
    accent: '#E5481F',
    secondary: '#10B981',
  },
  emerald: {
    id: 'emerald',
    label: 'Alpine',
    bg: '#0D211A',
    panel: '#142F25',
    fg: '#F2F6F4',
    muted: '#8FAEA3',
    rule: 'rgba(242,246,244,0.14)',
    accent: '#34D399',
    secondary: '#F59E0B',
  },
}

/**
 * Renders a crisp high-DPI (1080×1920 Story or 1080×1350 Portrait) Wrapped Summary Poster
 * ready to share to Instagram Stories, Strava, or WhatsApp.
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
  const pad = 76
  const contentW = W - pad * 2
  const isStory = format === 'story'

  // Background
  ctx.fillStyle = t.bg
  ctx.fillRect(0, 0, W, H)

  // Subtle geometric corner registration marks
  ctx.strokeStyle = t.rule
  ctx.lineWidth = 2
  ctx.strokeRect(32, 32, W - 64, H - 64)

  // Top colophon header
  let y = pad + 12
  ctx.fillStyle = t.muted
  ctx.font = '500 22px "JetBrains Mono", monospace'
  ctx.textBaseline = 'top'
  const periodLabel = sl ? recap.period.labelSl : recap.period.label
  const periodHeadline = sl ? recap.period.headlineSl : recap.period.headline
  ctx.fillText(`PACELAB ${sl ? 'PREGLED' : 'RECAP'} // ${periodLabel.toUpperCase()}`, pad, y)

  ctx.textAlign = 'right'
  ctx.fillStyle = t.fg
  ctx.font = '600 22px "JetBrains Mono", monospace'
  ctx.fillText(recap.dateRangeLabel, W - pad, y)
  ctx.textAlign = 'left'

  y += 48
  ctx.strokeStyle = t.rule
  ctx.beginPath()
  ctx.moveTo(pad, y)
  ctx.lineTo(W - pad, y)
  ctx.stroke()

  // Athlete & Headline
  y += isStory ? 44 : 30
  ctx.fillStyle = t.accent
  ctx.font = '600 24px "JetBrains Mono", monospace'
  ctx.fillText(athleteName.toUpperCase(), pad, y)

  y += 38
  ctx.fillStyle = t.fg
  ctx.font = `700 ${isStory ? 84 : 68}px "Instrument Sans", sans-serif`
  ctx.fillText(periodHeadline, pad, y)

  y += isStory ? 112 : 88

  // 6 Hero Stat Tiles (2x3 grid)
  const tileGap = isStory ? 16 : 14
  const tileW = (contentW - tileGap) / 2
  const tileH = isStory ? 138 : 114
  const heroTiles = [
    {
      label: sl ? 'SKUPNA RAZDALJA (VSE)' : 'TOTAL DISTANCE (ALL)',
      value: `${recap.totalDistanceKm.toFixed(1)} km`,
      sub: sl
        ? `${recap.totalSessions} aktivnosti · ${recap.sportBreakdown.length} športov`
        : `${recap.totalSessions} activities · ${recap.sportBreakdown.length} sports`,
      accent: true,
    },
    {
      label: sl ? 'TEKAŠKA RAZDALJA' : 'RUNNING DISTANCE',
      value: `${recap.runDistanceKm.toFixed(1)} km`,
      sub: sl
        ? `${recap.runSessions} tekov · ${recap.marathonEquivalents}× maraton`
        : `${recap.runSessions} runs · ${recap.marathonEquivalents}× marathon`,
      accent: false,
    },
    {
      label: sl ? 'AKTIVNI ČAS' : 'TOTAL ACTIVE TIME',
      value: formatDuration(recap.totalMovingSec),
      sub: sl
        ? `${recap.longestStreakWeeks} aktivnih tednov`
        : `${recap.longestStreakWeeks} active training weeks`,
      accent: false,
    },
    {
      label: sl ? 'TEKAŠKI TEMPO' : 'WEIGHTED RUN PACE',
      value: recap.weightedRunPaceSec > 0 ? `${formatPace(recap.weightedRunPaceSec)} /km` : '--',
      sub: recap.fastestRun
        ? `${sl ? 'Najhitrejši' : 'Best'}: ${formatPace(recap.fastestRun.avgPaceSecPerKm)} /km`
        : sl
          ? 'Brez tekov'
          : 'No runs',
      accent: false,
    },
    {
      label: sl ? 'PREMAGANI VZPON' : 'ELEVATION GAINED',
      value: `+${recap.totalElevationM.toLocaleString()} m`,
      sub: `${recap.everestRatio}× Mt. Everest`,
      accent: false,
    },
    {
      label: sl ? 'AEROBNO Z1–Z2' : 'AEROBIC Z1–Z2',
      value: `${recap.aerobicPct}%`,
      sub: sl
        ? `Povp. ${recap.avgHrAll} bpm · Maks. ${recap.peakHrAll} bpm`
        : `Avg ${recap.avgHrAll} bpm · Peak ${recap.peakHrAll} bpm`,
      accent: false,
    },
  ]

  heroTiles.forEach((tile, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const tx = pad + col * (tileW + tileGap)
    const ty = y + row * (tileH + tileGap)

    ctx.fillStyle = t.panel
    ctx.fillRect(tx, ty, tileW, tileH)
    ctx.strokeStyle = t.rule
    ctx.lineWidth = 2
    ctx.strokeRect(tx, ty, tileW, tileH)

    ctx.fillStyle = t.muted
    ctx.font = `500 ${isStory ? 17 : 15}px "JetBrains Mono", monospace`
    ctx.fillText(tile.label, tx + 24, ty + (isStory ? 20 : 16))

    ctx.fillStyle = tile.accent ? t.accent : t.fg
    ctx.font = `700 ${isStory ? 44 : 36}px "JetBrains Mono", monospace`
    ctx.fillText(tile.value, tx + 24, ty + (isStory ? 48 : 40))

    ctx.fillStyle = t.muted
    ctx.font = `400 ${isStory ? 18 : 16}px "Instrument Sans", sans-serif`
    ctx.fillText(tile.sub.slice(0, 36), tx + 24, ty + tileH - (isStory ? 32 : 26))
  })

  y += tileH * 3 + tileGap * 2 + (isStory ? 30 : 22)

  // Signature Route Trace Panel + Archetype Split
  const midH = isStory ? 350 : 236
  const leftW = Math.round((contentW - tileGap) * 0.52)
  const rightW = contentW - tileGap - leftW

  // Left: Signature Route
  ctx.fillStyle = t.panel
  ctx.fillRect(pad, y, leftW, midH)
  ctx.strokeStyle = t.rule
  ctx.strokeRect(pad, y, leftW, midH)

  ctx.fillStyle = t.muted
  ctx.font = '500 18px "JetBrains Mono", monospace'
  ctx.fillText(sl ? 'KLJUČNA POT' : 'SIGNATURE ROUTE', pad + 24, y + 22)

  if (recap.signatureActivity) {
    const pts = sampleActivityRoutePoints(recap.signatureActivity, 200)
    if (pts.length >= 2) {
      const cx = pad + leftW / 2
      const cy = y + midH / 2 + 6
      const rad = Math.min(leftW - 90, midH - 120) * 0.46
      ctx.save()
      ctx.beginPath()
      pts.forEach(([nx, ny], i) => {
        const px = cx + nx * rad
        const py = cy + ny * rad
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.strokeStyle = t.accent
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()
      ctx.restore()
    }

    ctx.fillStyle = t.fg
    ctx.font = '600 22px "Instrument Sans", sans-serif'
    ctx.fillText(
      recap.signatureActivity.name.slice(0, 28),
      pad + 24,
      y + midH - 58,
    )
    ctx.fillStyle = t.muted
    ctx.font = '500 18px "JetBrains Mono", monospace'
    ctx.fillText(
      `${recap.signatureActivity.distanceKm.toFixed(1)} km · ${recap.signatureActivity.date}`,
      pad + 24,
      y + midH - 30,
    )
  }

  // Right: Archetype + Sport Mix
  const rx = pad + leftW + tileGap
  ctx.fillStyle = t.panel
  ctx.fillRect(rx, y, rightW, midH)
  ctx.strokeStyle = t.rule
  ctx.strokeRect(rx, y, rightW, midH)

  ctx.fillStyle = t.muted
  ctx.font = '500 18px "JetBrains Mono", monospace'
  ctx.fillText(sl ? 'PROFIL ŠPORTNIKA' : 'ATHLETE ARCHETYPE', rx + 24, y + 22)

  ctx.fillStyle = t.secondary
  ctx.font = `700 ${isStory ? 36 : 30}px "Instrument Sans", sans-serif`
  ctx.fillText(recap.archetype.title, rx + 24, y + 58)

  ctx.fillStyle = t.muted
  ctx.font = '400 20px "Instrument Sans", sans-serif'
  ctx.fillText(recap.archetype.subtitle, rx + 24, y + (isStory ? 108 : 98))

  // Top 3 Sports inside right panel
  const sportTopY = y + (isStory ? 168 : 138)
  recap.sportBreakdown.slice(0, 3).forEach((sp, i) => {
    const sy = sportTopY + i * (isStory ? 66 : 34)
    ctx.fillStyle = t.fg
    ctx.font = '600 19px "JetBrains Mono", monospace'
    ctx.fillText(translateSportCategory(sp.category, lang).toUpperCase(), rx + 24, sy)
    ctx.textAlign = 'right'
    ctx.fillStyle = t.muted
    ctx.fillText(`${sp.sessions}× · ${sp.pctTime}%`, rx + rightW - 24, sy)
    ctx.textAlign = 'left'

    if (isStory) {
      const barY = sy + 28
      const barW = rightW - 48
      ctx.fillStyle = t.rule
      ctx.fillRect(rx + 24, barY, barW, 10)
      ctx.fillStyle = i === 0 ? t.accent : t.secondary
      ctx.fillRect(rx + 24, barY, Math.max(8, (sp.pctTime / 100) * barW), 10)
    }
  })

  y += midH + (isStory ? 38 : 24)

  // Zone Balance Bar
  ctx.fillStyle = t.muted
  ctx.font = '500 19px "JetBrains Mono", monospace'
  ctx.fillText(sl ? 'VEČŠPORTNE CONE SRČNEGA UTRIPA (Z1–Z5)' : 'MULTI-SPORT HEART-RATE ZONES (Z1–Z5)', pad, y)
  ctx.textAlign = 'right'
  ctx.fillStyle = t.secondary
  ctx.fillText(`${recap.aerobicPct}% ${sl ? 'AEROBNO' : 'AEROBIC'} Z1–Z2`, W - pad, y)
  ctx.textAlign = 'left'

  y += 34
  const zBarH = 22
  const zTotal = Math.max(recap.totalZoneMins, 1)
  const zColors = ['#64748B', '#10B981', '#F59E0B', '#E5481F', '#E11D48']
  const zVals = [
    recap.zones.z1,
    recap.zones.z2,
    recap.zones.z3,
    recap.zones.z4,
    recap.zones.z5,
  ]
  ctx.fillStyle = t.panel
  ctx.fillRect(pad, y, contentW, zBarH)
  let zx = pad
  zVals.forEach((v, i) => {
    const sw = (v / zTotal) * contentW
    if (sw > 0) {
      ctx.fillStyle = zColors[i]
      ctx.fillRect(zx, y, sw, zBarH)
      zx += sw
    }
  })

  // Standout Records Strip (Story format gets extra room)
  if (isStory) {
    y += 72
    ctx.fillStyle = t.muted
    ctx.font = '500 19px "JetBrains Mono", monospace'
    ctx.fillText(sl ? 'IZSTOPAJOČI DOSEŽKI' : 'STANDOUT HIGHLIGHTS', pad, y)
    y += 36

    const highlights = [
      recap.longestRun
        ? {
            k: sl ? 'NAJDALJŠI TEK' : 'LONGEST RUN',
            v: `${recap.longestRun.distanceKm.toFixed(1)} km — ${recap.longestRun.name}`,
          }
        : null,
      recap.fastestRun
        ? {
            k: sl ? 'NAJHITREJŠI TEK' : 'FASTEST RUN',
            v: `${formatPace(recap.fastestRun.avgPaceSecPerKm)} /km — ${recap.fastestRun.name}`,
          }
        : null,
      recap.mostActiveDay
        ? {
            k: sl ? 'NAJAKTIVNEJŠI DAN' : 'FAVORITE DAY',
            v: `${recap.mostActiveDay.label} (${recap.mostActiveDay.sessions} ${sl ? 'treningov' : 'sessions'} · ${recap.mostActiveDay.minutes} min)`,
          }
        : null,
      recap.peakWeekKm > 0
        ? {
            k: sl ? 'NAJMOČNEJŠI TEDEN' : 'PEAK RUN WEEK',
            v: `${recap.peakWeekKm.toFixed(1)} km ${sl ? 'v enem tednu' : 'in a single week'}`,
          }
        : null,
    ].filter((item): item is { k: string; v: string } => Boolean(item))

    highlights.forEach((item, idx) => {
      const hy = y + idx * 62
      ctx.fillStyle = t.muted
      ctx.font = '500 18px "JetBrains Mono", monospace'
      ctx.fillText(item.k, pad, hy)
      ctx.fillStyle = t.fg
      ctx.font = '600 23px "Instrument Sans", sans-serif'
      ctx.fillText(item.v.slice(0, 44), pad + 240, hy - 2)
    })
  }

  // Footer Colophon
  const footerY = H - pad - 24
  ctx.strokeStyle = t.rule
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(pad, footerY - 22)
  ctx.lineTo(W - pad, footerY - 22)
  ctx.stroke()

  ctx.fillStyle = t.fg
  ctx.font = '700 28px "Instrument Sans", sans-serif'
  ctx.fillText('PaceLab', pad, footerY)

  ctx.textAlign = 'right'
  ctx.fillStyle = t.muted
  ctx.font = '500 20px "JetBrains Mono", monospace'
  ctx.fillText('pacelab.web.app', W - pad, footerY + 4)
  ctx.textAlign = 'left'
}
