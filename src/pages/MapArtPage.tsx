import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Layers, Palette, Route, Sparkles } from 'lucide-react'
import { formatDuration, formatPace } from '../data/mockRuns'
import { useAuth } from '../context/AuthContext'

interface ArtTheme {
  id: string
  name: string
  bg: string
  panelBg: string
  strokeStart: string
  strokeEnd: string
  gridColor: string
  textPrimary: string
  textSecondary: string
  accent: string
}

const ART_THEMES: ArtTheme[] = [
  {
    id: 'obsidian-flame',
    name: 'Obsidian Flame',
    bg: '#090B10',
    panelBg: '#10141E',
    strokeStart: '#FF4D24',
    strokeEnd: '#FBBF24',
    gridColor: '#1E293B',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    accent: '#FF4D24',
  },
  {
    id: 'nordic-paper',
    name: 'Nordic Paper',
    bg: '#F8F6F1',
    panelBg: '#EFECE4',
    strokeStart: '#0F172A',
    strokeEnd: '#FF4D24',
    gridColor: '#D6D3C9',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    accent: '#FF4D24',
  },
  {
    id: 'midnight-cyan',
    name: 'Midnight Cyan',
    bg: '#060E1A',
    panelBg: '#0C1A2E',
    strokeStart: '#38BDF8',
    strokeEnd: '#34D399',
    gridColor: '#16304F',
    textPrimary: '#F0F9FF',
    textSecondary: '#7DD3FC',
    accent: '#38BDF8',
  },
  {
    id: 'crimson-stride',
    name: 'Crimson Stride',
    bg: '#14090D',
    panelBg: '#221017',
    strokeStart: '#FB7185',
    strokeEnd: '#F97316',
    gridColor: '#3B1D27',
    textPrimary: '#FFF1F2',
    textSecondary: '#FDA4AF',
    accent: '#F43F5E',
  },
  {
    id: 'topo-sand',
    name: 'Alpine Sand',
    bg: '#1A1815',
    panelBg: '#26231E',
    strokeStart: '#EAB308',
    strokeEnd: '#F97316',
    gridColor: '#38332C',
    textPrimary: '#FEFCE8',
    textSecondary: '#A8A29E',
    accent: '#EAB308',
  },
]

type AspectMode = 'portrait' | 'square'

export function MapArtPage() {
  const { runs, dataSource } = useAuth()
  const [searchParams] = useSearchParams()
  const initialRunId = searchParams.get('run')
  const [selectedRunId, setSelectedRunId] = useState<string>(
    runs.some((r) => r.id === initialRunId) && initialRunId ? initialRunId : runs[0].id,
  )
  const [themeId, setThemeId] = useState<string>(ART_THEMES[0].id)
  const [strokeWidth, setStrokeWidth] = useState<number>(4.5)
  const [showContours, setShowContours] = useState<boolean>(true)
  const [showStats, setShowStats] = useState<boolean>(true)
  const [showMarkers, setShowMarkers] = useState<boolean>(true)
  const [aspect, setAspect] = useState<AspectMode>('portrait')
  const [customTitle, setCustomTitle] = useState<string>('')

  const svgRef = useRef<SVGSVGElement | null>(null)

  const run = useMemo(
    () => runs.find((r) => r.id === selectedRunId) ?? runs[0],
    [runs, selectedRunId],
  )
  const theme = useMemo(
    () => ART_THEMES.find((t) => t.id === themeId) ?? ART_THEMES[0],
    [themeId],
  )

  const posterTitle = customTitle.trim() || run.name
  const viewBoxHeight = aspect === 'portrait' ? 520 : 400
  const routeTranslateY = aspect === 'portrait' ? 36 : 8

  const elevationPath = useMemo(() => {
    const pts = run.elevationProfile
    const min = Math.min(...pts)
    const max = Math.max(...pts)
    const span = Math.max(max - min, 1)
    const width = 320
    const height = 28
    const startX = 40
    const baseY = viewBoxHeight - 36
    return pts
      .map((val, idx) => {
        const x = startX + (idx / (pts.length - 1)) * width
        const y = baseY - ((val - min) / span) * height
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join(' ')
  }, [run.elevationProfile, viewBoxHeight])

  const handleDownloadSvg = () => {
    if (!svgRef.current) return
    const serializer = new XMLSerializer()
    const svgString = serializer.serializeToString(svgRef.current)
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pacelab-${run.id}-${theme.id}.svg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
            {dataSource === 'strava' ? 'Live Strava Route Studio' : 'Mock Map Art Studio Preview'}
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            GPS Map Art Generator
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Style your GPS polyline with custom palettes, contours, and telemetry typography, then
            export clean vector SVG artwork.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Download Vector SVG
        </button>
      </div>

      {/* Studio Layout */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Controls Sidebar */}
        <div className="lg:col-span-5 space-y-5">
          {/* Route Picker */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Route className="h-4 w-4 text-brand-500" />
              {dataSource === 'strava' ? '1. Select Strava Route' : '1. Select Sample Route'}
            </h2>
            <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
              {runs.slice(0, 10).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedRunId(item.id)
                    setCustomTitle('')
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors flex items-center justify-between cursor-pointer ${
                    item.id === run.id
                      ? 'border-brand-500 bg-brand-500/10 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.location}</p>
                  </div>
                  <span className="text-xs metric-num font-bold text-brand-500">
                    {item.distanceKm} km
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Palette Selector */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Palette className="h-4 w-4 text-brand-500" />
              2. Poster Color Palette
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ART_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    t.id === theme.id
                      ? 'border-brand-500 ring-2 ring-brand-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span
                      className="h-4 w-4 rounded-full border border-white/20"
                      style={{ backgroundColor: t.bg }}
                    />
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${t.strokeStart}, ${t.strokeEnd})`,
                      }}
                    />
                  </div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {t.name}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Fine Tuning */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-500" />
              3. Style &amp; Typography
            </h2>

            <div>
              <label
                htmlFor="poster-title"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Custom Poster Title
              </label>
              <input
                id="poster-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={run.name}
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-surface-850 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="stroke-width" className="text-slate-600 dark:text-slate-400">
                  Route Line Weight
                </label>
                <span className="metric-num font-semibold text-slate-900 dark:text-white">
                  {strokeWidth.toFixed(1)} px
                </span>
              </div>
              <input
                id="stroke-width"
                type="range"
                min={2}
                max={8}
                step={0.5}
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAspect('portrait')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  aspect === 'portrait'
                    ? 'border-brand-500 bg-brand-500/10 text-brand-600 dark:text-brand-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Portrait 3:4
              </button>
              <button
                type="button"
                onClick={() => setAspect('square')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  aspect === 'square'
                    ? 'border-brand-500 bg-brand-500/10 text-brand-600 dark:text-brand-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Square 1:1
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showContours}
                  onChange={(e) => setShowContours(e.target.checked)}
                  className="accent-brand-500 rounded"
                />
                Grid
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showMarkers}
                  onChange={(e) => setShowMarkers(e.target.checked)}
                  className="accent-brand-500 rounded"
                />
                Markers
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showStats}
                  onChange={(e) => setShowStats(e.target.checked)}
                  className="accent-brand-500 rounded"
                />
                Stats
              </label>
            </div>
          </div>
        </div>

        {/* Live Poster Preview Canvas */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-surface-900 p-4 sm:p-6 shadow-2xl">
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              viewBox={`0 0 400 ${viewBoxHeight}`}
              className="w-full h-auto rounded-2xl shadow-lg"
              role="img"
              aria-label={`GPS Map Art poster for ${posterTitle}`}
            >
              <defs>
                <linearGradient id="artStrokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={theme.strokeStart} />
                  <stop offset="100%" stopColor={theme.strokeEnd} />
                </linearGradient>
                <pattern id="artGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke={theme.gridColor}
                    strokeWidth="0.75"
                    opacity="0.55"
                  />
                </pattern>
              </defs>

              {/* Poster Background */}
              <rect width="400" height={viewBoxHeight} fill={theme.bg} />

              {/* Subtle Topographic Grid & Rings */}
              {showContours && (
                <g>
                  <rect width="400" height={viewBoxHeight} fill="url(#artGrid)" />
                  <circle
                    cx="200"
                    cy={routeTranslateY + 175}
                    r="138"
                    fill="none"
                    stroke={theme.gridColor}
                    strokeWidth="0.8"
                    strokeDasharray="4 6"
                    opacity="0.7"
                  />
                  <circle
                    cx="200"
                    cy={routeTranslateY + 175}
                    r="92"
                    fill="none"
                    stroke={theme.gridColor}
                    strokeWidth="0.8"
                    opacity="0.5"
                  />
                </g>
              )}

              {/* Inner Frame Hairline */}
              <rect
                x="18"
                y="18"
                width="364"
                height={viewBoxHeight - 36}
                rx="10"
                fill="none"
                stroke={theme.gridColor}
                strokeWidth="1"
              />

              {/* Top Coordinate Header */}
              <text
                x="36"
                y="46"
                fill={theme.textSecondary}
                fontSize="9"
                fontFamily="monospace"
                letterSpacing="1.8"
              >
                PACELAB // GPS TELEMETRY
              </text>
              <text
                x="364"
                y="46"
                textAnchor="end"
                fill={theme.textSecondary}
                fontSize="9"
                fontFamily="monospace"
              >
                {run.date}
              </text>

              {/* GPS Route Path */}
              <g transform={`translate(0, ${routeTranslateY})`}>
                <path
                  d={run.svgPath}
                  fill="none"
                  stroke="url(#artStrokeGrad)"
                  strokeWidth={strokeWidth * 2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.16"
                />
                <path
                  d={run.svgPath}
                  fill="none"
                  stroke="url(#artStrokeGrad)"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {showMarkers && (
                  <>
                    <circle
                      cx={run.startPoint[0]}
                      cy={run.startPoint[1]}
                      r="5"
                      fill="#10B981"
                      stroke={theme.bg}
                      strokeWidth="2"
                    />
                    <circle
                      cx={run.endPoint[0]}
                      cy={run.endPoint[1]}
                      r="5"
                      fill={theme.accent}
                      stroke={theme.bg}
                      strokeWidth="2"
                    />
                  </>
                )}
              </g>

              {/* Poster Typography & Telemetry Footer */}
              {showStats && (
                <g>
                  <line
                    x1="36"
                    y1={viewBoxHeight - 122}
                    x2="364"
                    y2={viewBoxHeight - 122}
                    stroke={theme.gridColor}
                    strokeWidth="1"
                  />
                  <text
                    x="36"
                    y={viewBoxHeight - 98}
                    fill={theme.textPrimary}
                    fontSize="16"
                    fontWeight="700"
                    fontFamily="sans-serif"
                  >
                    {posterTitle.slice(0, 32)}
                  </text>
                  <text
                    x="36"
                    y={viewBoxHeight - 82}
                    fill={theme.textSecondary}
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {run.location.toUpperCase()} &middot; {run.coordinatesLabel}
                  </text>

                  {/* 3 Stat Columns */}
                  <text
                    x="36"
                    y={viewBoxHeight - 54}
                    fill={theme.textPrimary}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {run.distanceKm.toFixed(1)} KM
                  </text>
                  <text
                    x="156"
                    y={viewBoxHeight - 54}
                    fill={theme.textPrimary}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {formatPace(run.avgPaceSecPerKm)} /KM
                  </text>
                  <text
                    x="364"
                    y={viewBoxHeight - 54}
                    textAnchor="end"
                    fill={theme.textPrimary}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {formatDuration(run.movingTimeSec)} &middot; +{run.elevationGainM}M
                  </text>

                  {/* Mini Elevation Profile */}
                  <path
                    d={elevationPath}
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                </g>
              )}
            </svg>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                Rendered 100% client-side as crisp vector SVG
              </span>
              <span className="font-mono">{aspect === 'portrait' ? '400×520' : '400×400'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
