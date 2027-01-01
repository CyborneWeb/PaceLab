import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Flame,
  Footprints,
  Gauge,
  HeartPulse,
  Layers,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Route,
  Share2,
  Trophy,
  X,
} from 'lucide-react'
import { SportIcon } from '../components/SportIcon'
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  PageShell,
  SPRING_SNAPPY,
  SlidingTabs,
} from '../components/MotionPrimitives'
import { formatDuration, formatPace } from '../data/mockRuns'
import {
  RECAP_PERIODS,
  buildRecapShareText,
  generateRecapSummary,
  type RecapPeriodId,
} from '../services/recapEngine'
import {
  RECAP_THEMES,
  renderRecapPosterToCanvas,
  type RecapExportFormat,
  type RecapThemeId,
} from '../services/recapCardRenderer'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'

type RecapViewMode = 'story' | 'report'

const AUTO_ADVANCE_MS = 6000

export function RecapPage() {
  const { activities, athlete, isConnected } = useAuth()
  const { lang, bi, sportCategoryLabel } = useLanguage()
  const { theme: siteTheme } = useTheme()
  const [periodId, setPeriodId] = useState<RecapPeriodId>('1Y')
  const [viewMode, setViewMode] = useState<RecapViewMode>('story')
  const [themeId, setThemeId] = useState<RecapThemeId>(() =>
    siteTheme === 'dark' ? 'carbon' : 'studio',
  )

  useEffect(() => {
    setThemeId((prev) => {
      if (prev === 'carbon' || prev === 'studio') {
        return siteTheme === 'dark' ? 'carbon' : 'studio'
      }
      return prev
    })
  }, [siteTheme])
  const [slideIndex, setSlideIndex] = useState<number>(0)
  const [direction, setDirection] = useState<number>(1)
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true)
  const [copiedText, setCopiedText] = useState<boolean>(false)
  const [copiedImage, setCopiedImage] = useState<boolean>(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [previewFormat, setPreviewFormat] = useState<RecapExportFormat | null>(null)

  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const slideTitles = useMemo(
    () => [
      bi('Overview', 'Pregled'),
      bi('Distance & Climb', 'Razdalja in vzpon'),
      bi('Multi-Sport Mix', 'Športna mešanica'),
      bi('Speed & Records', 'Hitrost in dosežki'),
      bi('Zones & Archetype', 'Cone in profil'),
      bi('Weekly Rhythm', 'Tedenski ritem'),
      bi('Signature Route', 'Ključna pot'),
      bi('Share Summary', 'Deli povzetek'),
    ],
    [bi],
  )

  const athleteName = athlete
    ? `${athlete.firstname} ${athlete.lastname}`.trim()
    : bi('PaceLab Athlete', 'PaceLab športnik')

  const recap = useMemo(
    () => generateRecapSummary(activities, periodId, lang),
    [activities, periodId, lang],
  )

  const periodHeadline = lang === 'sl' ? recap.period.headlineSl : recap.period.headline
  const periodLabel = lang === 'sl' ? recap.period.labelSl : recap.period.label

  const theme = RECAP_THEMES[themeId]
  const totalSlides = slideTitles.length

  const goToSlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx))
      setDirection(clamped >= slideIndex ? 1 : -1)
      setSlideIndex(clamped)
    },
    [slideIndex, totalSlides],
  )

  const nextSlide = useCallback(() => {
    if (slideIndex < totalSlides - 1) {
      setDirection(1)
      setSlideIndex((prev) => prev + 1)
    } else {
      setIsAutoPlaying(false)
    }
  }, [slideIndex, totalSlides])

  const prevSlide = useCallback(() => {
    if (slideIndex > 0) {
      setDirection(-1)
      setSlideIndex((prev) => prev - 1)
    }
  }, [slideIndex])

  // Auto-advance slides in Story mode
  useEffect(() => {
    if (viewMode !== 'story' || !isAutoPlaying || recap.totalSessions === 0) return
    if (slideIndex >= totalSlides - 1) return

    const timer = window.setTimeout(() => {
      setDirection(1)
      setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1))
    }, AUTO_ADVANCE_MS)

    return () => window.clearTimeout(timer)
  }, [viewMode, isAutoPlaying, slideIndex, totalSlides, recap.totalSessions])

  // Keyboard navigation in Story mode
  useEffect(() => {
    if (viewMode !== 'story') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') nextSlide()
      else if (e.key === 'ArrowLeft') prevSlide()
      else if (e.key === ' ') {
        e.preventDefault()
        setIsAutoPlaying((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [viewMode, nextSlide, prevSlide])

  // Render live high-DPI canvas inside the Poster Preview Modal
  useEffect(() => {
    if (!previewFormat) return
    let cancelled = false

    const draw = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      if (cancelled || !previewCanvasRef.current) return
      renderRecapPosterToCanvas(
        previewCanvasRef.current,
        recap,
        athleteName,
        themeId,
        previewFormat,
        lang,
      )
    }

    void draw()

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewFormat(null)
    }
    window.addEventListener('keydown', onEsc)

    return () => {
      cancelled = true
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onEsc)
    }
  }, [previewFormat, recap, athleteName, themeId, lang])

  const getPosterBlob = useCallback(
    async (format: RecapExportFormat): Promise<Blob> => {
      const canvas = exportCanvasRef.current ?? document.createElement('canvas')
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      renderRecapPosterToCanvas(canvas, recap, athleteName, themeId, format, lang)
      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error(bi('Could not encode recap PNG.', 'Napaka pri ustvarjanju slike PNG.')))
          },
          'image/png',
          1,
        )
      })
    },
    [recap, athleteName, themeId, lang, bi],
  )

  const handleDownloadPoster = async (format: RecapExportFormat) => {
    try {
      const blob = await getPosterBlob(format)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `pacelab-recap-${periodId.toLowerCase()}-${format}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setStatusMessage(`Downloaded ${format === 'story' ? '9:16 Story' : '4:5 Post'} PNG`)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Download failed')
    }
  }

  const handleCopyImage = async (format: RecapExportFormat = 'portrait') => {
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error(
          bi(
            'Image clipboard copy is not supported in this browser.',
            'Ta brskalnik ne podpira kopiranja slike v odložišče.',
          ),
        )
      }
      const blob = await getPosterBlob(format)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopiedImage(true)
      setStatusMessage(bi('Recap image copied to clipboard', 'Slika pregleda kopirana v odložišče'))
      setTimeout(() => setCopiedImage(false), 2000)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : bi('Copy image failed', 'Kopiranje slike ni uspelo'))
    }
  }

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(buildRecapShareText(recap, athleteName, lang))
      setCopiedText(true)
      setStatusMessage(bi('Text recap copied', 'Besedilo pregleda kopirano'))
      setTimeout(() => setCopiedText(false), 2000)
    } catch {
      setStatusMessage(bi('Could not copy text recap', 'Kopiranje besedila ni uspelo'))
    }
  }

  const handleNativeShare = async (format: RecapExportFormat = 'story') => {
    try {
      const blob = await getPosterBlob(format)
      const file = new File([blob], `pacelab-recap-${periodId.toLowerCase()}-${format}.png`, {
        type: 'image/png',
      })
      const text = buildRecapShareText(recap, athleteName, lang)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: `PaceLab ${periodHeadline}`, text, files: [file] })
      } else if (navigator.share) {
        await navigator.share({ title: `PaceLab ${periodHeadline}`, text })
      } else {
        await handleDownloadPoster(format)
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setStatusMessage(err.message)
      }
    }
  }

  const maxDayMins = Math.max(...recap.dayOfWeekStats.map((d) => d.minutes), 1)
  const zTotal = Math.max(recap.totalZoneMins, 1)

  const renderActiveSlide = () => {
    switch (slideIndex) {
      // SLIDE 0: COVER
      case 0:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-2">
              <p
                className="metric-num text-[11px] uppercase tracking-[0.14em]"
                style={{ color: theme.accent }}
              >
                {athleteName}
              </p>
              <h2 className="text-4xl sm:text-5xl font-bold tracking-[-0.04em] leading-[0.98]">
                {periodHeadline}
              </h2>
              <p className="metric-num text-xs" style={{ color: theme.muted }}>
                {recap.dateRangeLabel}
              </p>
            </div>

            <div className="space-y-4">
              <div
                className="p-5 rounded-[12px] border space-y-1"
                style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
              >
                <p className="metric-num text-[10px] uppercase tracking-[0.12em]" style={{ color: theme.muted }}>
                  {bi('Total Sessions Logged', 'Skupaj zabeleženih treningov')}
                </p>
                <p className="metric-num text-5xl font-bold leading-none" style={{ color: theme.accent }}>
                  <AnimatedNumber value={recap.totalSessions} />
                </p>
                <p className="text-xs pt-1" style={{ color: theme.muted }}>
                  {recap.runSessions} {bi('runs', 'tekov')} &middot; {recap.crossSessions}{' '}
                  {bi('cross-training across', 'drugih treningov v')} {recap.sportBreakdown.length}{' '}
                  {bi('sports', 'športih')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-4 rounded-[12px] border space-y-1"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Total Dist (All)', 'Skupna razdalja')}
                  </p>
                  <p className="metric-num text-2xl font-bold">
                    {recap.totalDistanceKm.toFixed(1)}
                    <span className="text-xs font-normal ml-1" style={{ color: theme.muted }}>
                      km
                    </span>
                  </p>
                </div>

                <div
                  className="p-4 rounded-[12px] border space-y-1"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Active Time', 'Aktivni čas')}
                  </p>
                  <p className="metric-num text-2xl font-bold">
                    {formatDuration(recap.totalMovingSec)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )

      // SLIDE 1: DISTANCE & CLIMB
      case 1:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
                02 / {bi('Volume & Vertical', 'Razdalja in vzpon')}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em]">
                {bi('Ground Covered', 'Premagane razdalje')}
              </h2>
            </div>

            <div className="space-y-3.5">
              <div
                className="p-5 rounded-[12px] border space-y-1.5"
                style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
              >
                <p className="metric-num text-[10px] uppercase tracking-[0.12em]" style={{ color: theme.muted }}>
                  {bi('Total Distance (All Activities)', 'Skupna razdalja (vse aktivnosti)')}
                </p>
                <p className="metric-num text-5xl font-bold leading-none" style={{ color: theme.accent }}>
                  {recap.totalDistanceKm.toFixed(1)}
                  <span className="text-base font-normal ml-1.5" style={{ color: theme.muted }}>
                    km
                  </span>
                </p>
                <p className="text-xs pt-1" style={{ color: theme.secondary }}>
                  {bi('Across', 'Skupaj v')} {recap.totalSessions} {bi('activities', 'aktivnostih')} &middot;{' '}
                  {recap.sportBreakdown.length} {bi('sports', 'športov')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-4 rounded-[12px] border space-y-1"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Running Only', 'Samo tek')}
                  </p>
                  <p className="metric-num text-2xl font-bold">
                    {recap.runDistanceKm.toFixed(1)} <span className="text-xs font-normal">km</span>
                  </p>
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {recap.marathonEquivalents}× {bi('marathon', 'maraton')}
                  </p>
                </div>

                <div
                  className="p-4 rounded-[12px] border space-y-1"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Elevation Gain', 'Vzpon')}
                  </p>
                  <p className="metric-num text-2xl font-bold">
                    +{recap.totalElevationM.toLocaleString()} <span className="text-xs font-normal">m</span>
                  </p>
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {recap.everestRatio}× Everest
                  </p>
                </div>
              </div>
            </div>
          </div>
        )

      // SLIDE 2: MULTI-SPORT MIX
      case 2:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
                03 / {bi('Multi-Sport Split', 'Delež športov')}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em]">
                {recap.topSport
                  ? bi(
                      `${recap.topSport.category} led the way`,
                      `${sportCategoryLabel(recap.topSport.category)} na prvem mestu`,
                    )
                  : bi('Your Sport Mix', 'Vaša mešanica športov')}
              </h2>
              <p className="text-xs" style={{ color: theme.muted }}>
                {bi(
                  'Share of total training time across every sport synced from Strava',
                  'Delež skupnega časa treninga po vseh športih s Strave',
                )}
              </p>
            </div>

            <div className="space-y-3">
              {recap.sportBreakdown.slice(0, 5).map((row, idx) => (
                <div
                  key={row.category}
                  className="p-3.5 rounded-[10px] border space-y-2"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <SportIcon category={row.category} className="h-3.5 w-3.5" />
                      {sportCategoryLabel(row.category)}
                    </span>
                    <span className="metric-num" style={{ color: theme.muted }}>
                      {row.sessions}× &middot; {row.minutes} min &middot;{' '}
                      <strong style={{ color: idx === 0 ? theme.accent : theme.fg }}>
                        {row.pctTime}%
                      </strong>
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: theme.rule }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(row.pctTime, 4)}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: idx === 0 ? theme.accent : theme.secondary }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )

      // SLIDE 3: RUNNING SPEED & STANDOUT RECORDS
      case 3:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
                04 / {bi('Standout Sessions', 'Izstopajoči treningi')}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em]">
                {bi('Peak Performances', 'Vrhunci obdobja')}
              </h2>
            </div>

            <div className="space-y-3">
              <div
                className="p-4 rounded-[12px] border flex items-center justify-between"
                style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
              >
                <div>
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Weighted Avg Run Pace', 'Povprečni tekaški tempo')}
                  </p>
                  <p className="metric-num text-3xl font-bold mt-0.5" style={{ color: theme.accent }}>
                    {recap.weightedRunPaceSec > 0 ? formatPace(recap.weightedRunPaceSec) : '--'}
                    <span className="text-xs font-normal ml-1" style={{ color: theme.muted }}>
                      /km
                    </span>
                  </p>
                </div>
                <Gauge className="h-6 w-6 opacity-40" />
              </div>

              {recap.fastestRun && (
                <Link
                  to={`/activity/${recap.fastestRun.id}`}
                  className="block p-4 rounded-[12px] border transition-opacity hover:opacity-90"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <div className="flex items-center justify-between">
                    <span className="metric-num text-[10px] uppercase" style={{ color: theme.secondary }}>
                      {bi('Fastest Run', 'Najhitrejši tek')}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" style={{ color: theme.muted }} />
                  </div>
                  <p className="font-semibold text-sm mt-1 truncate">{recap.fastestRun.name}</p>
                  <p className="metric-num text-xs mt-0.5" style={{ color: theme.muted }}>
                    {formatPace(recap.fastestRun.avgPaceSecPerKm)} /km &middot;{' '}
                    {recap.fastestRun.distanceKm.toFixed(1)} km &middot; {recap.fastestRun.date}
                  </p>
                </Link>
              )}

              {recap.longestRun && (
                <Link
                  to={`/activity/${recap.longestRun.id}`}
                  className="block p-4 rounded-[12px] border transition-opacity hover:opacity-90"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <div className="flex items-center justify-between">
                    <span className="metric-num text-[10px] uppercase" style={{ color: theme.accent }}>
                      {bi('Longest Run', 'Najdaljši tek')}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" style={{ color: theme.muted }} />
                  </div>
                  <p className="font-semibold text-sm mt-1 truncate">{recap.longestRun.name}</p>
                  <p className="metric-num text-xs mt-0.5" style={{ color: theme.muted }}>
                    {recap.longestRun.distanceKm.toFixed(1)} km &middot;{' '}
                    {formatDuration(recap.longestRun.movingTimeSec)} &middot; {recap.longestRun.date}
                  </p>
                </Link>
              )}

              {recap.biggestClimb && recap.biggestClimb.elevationGainM > 0 && (
                <Link
                  to={`/activity/${recap.biggestClimb.id}`}
                  className="block p-4 rounded-[12px] border transition-opacity hover:opacity-90"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <div className="flex items-center justify-between">
                    <span className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                      {bi('Biggest Climb', 'Največji vzpon')} ({recap.biggestClimb.sportLabel})
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" style={{ color: theme.muted }} />
                  </div>
                  <p className="font-semibold text-sm mt-1 truncate">{recap.biggestClimb.name}</p>
                  <p className="metric-num text-xs mt-0.5" style={{ color: theme.muted }}>
                    +{recap.biggestClimb.elevationGainM} m {bi('elevation', 'vzpona')} &middot;{' '}
                    {recap.biggestClimb.date}
                  </p>
                </Link>
              )}
            </div>
          </div>
        )

      // SLIDE 4: HEART-RATE ENGINE & ATHLETE ARCHETYPE
      case 4:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
                05 / {bi('Engine Identity', 'Profil športnika')}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em]" style={{ color: theme.secondary }}>
                {recap.archetype.title}
              </h2>
              <p className="text-xs" style={{ color: theme.muted }}>
                {recap.archetype.subtitle}
              </p>
            </div>

            <div className="space-y-4">
              <p
                className="p-4 rounded-[12px] border text-sm leading-relaxed"
                style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
              >
                {recap.archetype.reason}
              </p>

              <div className="space-y-2">
                <div className="flex justify-between metric-num text-xs">
                  <span style={{ color: theme.muted }}>{bi('Z1–Z2 Aerobic', 'Z1–Z2 Aerobno')}</span>
                  <span style={{ color: theme.secondary }}>{recap.aerobicPct}%</span>
                </div>
                <div className="h-3 rounded-full overflow-hidden flex" style={{ backgroundColor: theme.rule }}>
                  {[
                    { v: recap.zones.z1, c: '#64748B' },
                    { v: recap.zones.z2, c: '#10B981' },
                    { v: recap.zones.z3, c: '#F59E0B' },
                    { v: recap.zones.z4, c: '#E5481F' },
                    { v: recap.zones.z5, c: '#E11D48' },
                  ].map((seg, i) => (
                    <motion.div
                      key={i}
                      initial={{ width: 0 }}
                      animate={{ width: `${(seg.v / zTotal) * 100}%` }}
                      transition={{ duration: 0.55, delay: i * 0.06, ease: EASE_OUT_EXPO }}
                      style={{ backgroundColor: seg.c }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-3.5 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Avg HR (All)', 'Povp. utrip')}
                  </p>
                  <p className="metric-num text-2xl font-bold mt-0.5">{recap.avgHrAll} bpm</p>
                </div>
                <div
                  className="p-3.5 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Peak HR Reached', 'Najvišji utrip')}
                  </p>
                  <p className="metric-num text-2xl font-bold mt-0.5" style={{ color: theme.accent }}>
                    {recap.peakHrAll} bpm
                  </p>
                </div>
              </div>
            </div>
          </div>
        )

      // SLIDE 5: WEEKLY RHYTHM & CONSISTENCY
      case 5:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
                06 / {bi('Training Rhythm', 'Ritem treninga')}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em]">
                {recap.mostActiveDay
                  ? bi(
                      `${recap.mostActiveDay.label}s were your prime day`,
                      `${recap.mostActiveDay.label} je bil vaš najaktivnejši dan`,
                    )
                  : bi('Your Training Rhythm', 'Vaš ritem treninga')}
              </h2>
              {recap.mostActiveDay && (
                <p className="text-xs" style={{ color: theme.muted }}>
                  {recap.mostActiveDay.sessions} {bi('sessions', 'treningov')} &middot;{' '}
                  {recap.mostActiveDay.minutes} {bi('active minutes', 'aktivnih minut')}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div
                className="p-4 rounded-[12px] border h-44 flex items-end gap-2"
                style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
              >
                {recap.dayOfWeekStats.map((day, i) => {
                  const pct = Math.round((day.minutes / maxDayMins) * 100)
                  const isTop = recap.mostActiveDay?.dayIndex === day.dayIndex
                  return (
                    <div key={day.label} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5">
                      <span className="metric-num text-[10px]" style={{ color: isTop ? theme.accent : theme.muted }}>
                        {day.sessions}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max(pct, day.minutes > 0 ? 8 : 3)}%` }}
                          transition={{ duration: 0.45, delay: i * 0.05, ease: EASE_OUT_EXPO }}
                          className="w-full rounded-t-[5px]"
                          style={{
                            backgroundColor: isTop ? theme.accent : theme.rule,
                          }}
                        />
                      </div>
                      <span className="metric-num text-[10px]" style={{ color: isTop ? theme.fg : theme.muted }}>
                        {day.label}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-3.5 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Active Weeks', 'Aktivni tedni')}
                  </p>
                  <p className="metric-num text-2xl font-bold mt-0.5">{recap.longestStreakWeeks}</p>
                </div>
                <div
                  className="p-3.5 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px] uppercase" style={{ color: theme.muted }}>
                    {bi('Peak Run Week', 'Najmočnejši teden')}
                  </p>
                  <p className="metric-num text-2xl font-bold mt-0.5" style={{ color: theme.accent }}>
                    {recap.peakWeekKm.toFixed(1)} km
                  </p>
                </div>
              </div>
            </div>
          </div>
        )

      // SLIDE 6: SIGNATURE ROUTE TRACE
      case 6:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
                07 / {bi('Signature Trace', 'Ključna pot')}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em] truncate">
                {recap.signatureActivity?.name ?? bi('Your Best Route', 'Vaša najboljša pot')}
              </h2>
              {recap.signatureActivity && (
                <p className="metric-num text-xs" style={{ color: theme.muted }}>
                  {recap.signatureActivity.location} &middot; {recap.signatureActivity.date}
                </p>
              )}
            </div>

            {recap.signatureActivity && (
              <div className="space-y-4">
                <div
                  className="p-4 rounded-[12px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <svg viewBox="0 0 400 300" className="w-full h-56" aria-label="Signature GPS route">
                    <path
                      d={recap.signatureActivity.svgPath}
                      fill="none"
                      stroke={theme.rule}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <motion.path
                      key={recap.signatureActivity.id}
                      d={recap.signatureActivity.svgPath}
                      fill="none"
                      stroke={theme.accent}
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.8, ease: EASE_OUT_EXPO }}
                    />
                    <circle
                      cx={recap.signatureActivity.startPoint[0]}
                      cy={recap.signatureActivity.startPoint[1]}
                      r="5"
                      fill={theme.secondary}
                    />
                    <circle
                      cx={recap.signatureActivity.endPoint[0]}
                      cy={recap.signatureActivity.endPoint[1]}
                      r="5"
                      fill={theme.accent}
                    />
                  </svg>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div
                    className="p-3 rounded-[10px] border"
                    style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                  >
                    <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                      {bi('DIST', 'RAZD.')}
                    </p>
                    <p className="metric-num text-base font-bold mt-0.5">
                      {recap.signatureActivity.distanceKm.toFixed(1)}k
                    </p>
                  </div>
                  <div
                    className="p-3 rounded-[10px] border"
                    style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                  >
                    <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                      {bi('TIME', 'ČAS')}
                    </p>
                    <p className="metric-num text-base font-bold mt-0.5">
                      {formatDuration(recap.signatureActivity.movingTimeSec)}
                    </p>
                  </div>
                  <div
                    className="p-3 rounded-[10px] border"
                    style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                  >
                    <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                      {bi('ELEV', 'VZPON')}
                    </p>
                    <p className="metric-num text-base font-bold mt-0.5">
                      +{recap.signatureActivity.elevationGainM}m
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )

      // SLIDE 7: FINAL SHAREABLE SUMMARY
      case 7:
      default:
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="metric-num text-[11px] uppercase tracking-[0.14em]" style={{ color: theme.accent }}>
                PaceLab {periodHeadline}
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.03em]">{athleteName}</h2>
              <p className="metric-num text-xs" style={{ color: theme.muted }}>
                {recap.dateRangeLabel}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div
                  className="p-3 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('ALL-SPORT DIST', 'SKUPNA RAZD.')}
                  </p>
                  <p className="metric-num text-xl font-bold mt-0.5" style={{ color: theme.accent }}>
                    {recap.totalDistanceKm.toFixed(1)} km
                  </p>
                </div>
                <div
                  className="p-3 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('RUN VOLUME', 'TEK')}
                  </p>
                  <p className="metric-num text-xl font-bold mt-0.5">
                    {recap.runDistanceKm.toFixed(1)} km
                  </p>
                </div>
                <div
                  className="p-3 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('ACTIVE TIME', 'AKTIVNI ČAS')}
                  </p>
                  <p className="metric-num text-xl font-bold mt-0.5">
                    {formatDuration(recap.totalMovingSec)}
                  </p>
                </div>
                <div
                  className="p-3 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('RUN PACE', 'TEKAŠKI TEMPO')}
                  </p>
                  <p className="metric-num text-xl font-bold mt-0.5">
                    {recap.weightedRunPaceSec > 0 ? formatPace(recap.weightedRunPaceSec) : '--'}
                  </p>
                </div>
                <div
                  className="p-3 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('SESSIONS', 'TRENINGI')}
                  </p>
                  <p className="metric-num text-xl font-bold mt-0.5">
                    {recap.totalSessions}
                  </p>
                </div>
                <div
                  className="p-3 rounded-[10px] border"
                  style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
                >
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('AEROBIC Z1–Z2', 'AEROBNO Z1–Z2')}
                  </p>
                  <p className="metric-num text-xl font-bold mt-0.5" style={{ color: theme.secondary }}>
                    {recap.aerobicPct}%
                  </p>
                </div>
              </div>

              <div
                className="p-3.5 rounded-[10px] border flex items-center justify-between"
                style={{ backgroundColor: theme.panel, borderColor: theme.rule }}
              >
                <div>
                  <p className="metric-num text-[10px]" style={{ color: theme.muted }}>
                    {bi('ARCHETYPE', 'PROFIL')}
                  </p>
                  <p className="font-bold text-base" style={{ color: theme.secondary }}>
                    {recap.archetype.title}
                  </p>
                </div>
                <Trophy className="h-5 w-5" style={{ color: theme.accent }} />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleDownloadPoster('story')}
                  className="py-2.5 px-3 rounded-[9px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: theme.accent, color: theme.id === 'vermilion' ? '#111211' : '#FFFFFF' }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {bi('Story PNG', 'Zgodba PNG')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPoster('portrait')}
                  className="py-2.5 px-3 rounded-[9px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ borderColor: theme.rule, backgroundColor: theme.panel, color: theme.fg }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {bi('Post PNG', 'Objava PNG')}
                </button>
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Hidden high-DPI poster export canvas */}
      <canvas ref={exportCanvasRef} className="hidden" />

      {/* Header + Controls */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="metric-num text-[11px] text-faint">
            {isConnected
              ? bi(
                  `Generated from ${athleteName}'s Strava archive`,
                  `Ustvarjeno iz arhiva Strava (${athleteName})`,
                )
              : bi('Generated from sample multi-sport log', 'Ustvarjeno iz vzorčnega večšportnega dnevnika')}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
            {bi('Training Recap', 'Športni pregled')}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            {bi(
              'Concrete, shareable recaps of your running performance and multi-sport training load—view as an animated story deck or export a 1080px summary poster.',
              'Konkretni povzetki vaših tekaških dosežkov in večšportnih treningov — oglejte si jih kot animirano zgodbo ali izvozite 1080px plakat za deljenje.',
            )}
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <SlidingTabs
            options={RECAP_PERIODS.map((p) => ({
              id: p.id,
              label: lang === 'sl' ? p.labelSl : p.label,
            }))}
            value={periodId}
            onChange={(next) => {
              setPeriodId(next)
              setSlideIndex(0)
              setIsAutoPlaying(true)
            }}
            layoutGroupId="recap-period-tabs"
            size="xs"
          />

          <SlidingTabs
            options={[
              { id: 'story' as const, label: bi('Story Deck', 'Zgodba'), icon: <Play className="h-3 w-3" /> },
              { id: 'report' as const, label: bi('Full Report', 'Celotno poročilo'), icon: <Layers className="h-3 w-3" /> },
            ]}
            value={viewMode}
            onChange={setViewMode}
            layoutGroupId="recap-view-mode"
            variant="accent"
            size="xs"
          />
        </div>
      </header>

      {/* Empty Period Guard */}
      {recap.totalSessions === 0 ? (
        <div className="app-card p-10 text-center space-y-3">
          <Calendar className="h-8 w-8 text-faint mx-auto" />
          <h2 className="text-lg font-bold">
            {bi(`No activities logged in ${periodLabel}`, `V obdobju ${periodLabel} ni zabeleženih aktivnosti`)}
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto">
            {bi(
              'Switch to a wider timeframe like 90 Days, Past Year, or All Synced to generate your full recap.',
              'Preklopite na daljše obdobje (90 dni, Zadnje leto ali Vsi podatki), da ustvarite celoten pregled.',
            )}
          </p>
          <button
            type="button"
            onClick={() => setPeriodId('1Y')}
            className="mt-2 px-4 py-2 rounded-[9px] bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            {bi('View Past Year Recap', 'Prikaži pregled za zadnje leto')}
          </button>
        </div>
      ) : viewMode === 'story' ? (
        /* INTERACTIVE WRAPPED STORY DECK MODE */
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Centerpiece Story Card Player */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div
              className="w-full max-w-[430px] aspect-[9/15] rounded-[20px] border shadow-2xl overflow-hidden flex flex-col relative select-none"
              style={{
                backgroundColor: theme.bg,
                color: theme.fg,
                borderColor: theme.rule,
              }}
            >
              {/* Segmented Progress Bars */}
              <div className="px-4 pt-4 pb-2 flex gap-1.5 z-20">
                {slideTitles.map((title, idx) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Jump to slide ${idx + 1}: ${title}`}
                    className="flex-1 h-1 rounded-full overflow-hidden cursor-pointer"
                    style={{ backgroundColor: theme.rule }}
                  >
                    {idx < slideIndex ? (
                      <div className="h-full w-full" style={{ backgroundColor: theme.accent }} />
                    ) : idx === slideIndex ? (
                      <motion.div
                        key={`prog-${slideIndex}-${periodId}-${isAutoPlaying}`}
                        initial={{ width: '0%' }}
                        animate={{ width: isAutoPlaying ? '100%' : '100%' }}
                        transition={{
                          duration: isAutoPlaying ? AUTO_ADVANCE_MS / 1000 : 0.3,
                          ease: 'linear',
                        }}
                        className="h-full"
                        style={{ backgroundColor: theme.accent }}
                      />
                    ) : null}
                  </button>
                ))}
              </div>

              {/* Slide Top Meta + Play/Pause */}
              <div className="px-5 py-1.5 flex items-center justify-between text-[11px] metric-num z-20">
                <span style={{ color: theme.muted }}>
                  {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsAutoPlaying((p) => !p)}
                    className="p-1.5 rounded-md cursor-pointer transition-opacity hover:opacity-80"
                    style={{ backgroundColor: theme.panel, color: theme.fg }}
                    aria-label={isAutoPlaying ? 'Pause autoplay' : 'Resume autoplay'}
                  >
                    {isAutoPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDirection(-1)
                      setSlideIndex(0)
                      setIsAutoPlaying(true)
                    }}
                    className="p-1.5 rounded-md cursor-pointer transition-opacity hover:opacity-80"
                    style={{ backgroundColor: theme.panel, color: theme.fg }}
                    aria-label="Restart recap"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Animated Slide Viewport */}
              <div className="flex-1 px-6 py-5 overflow-hidden relative">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={`${periodId}-${slideIndex}`}
                    custom={direction}
                    initial={{ opacity: 0, x: direction * 34 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -direction * 34 }}
                    transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                    className="h-full"
                  >
                    {renderActiveSlide()}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Bottom Slide Navigation Bar */}
              <div
                className="px-5 py-3.5 border-t flex items-center justify-between text-xs z-20"
                style={{ borderColor: theme.rule }}
              >
                <button
                  type="button"
                  onClick={prevSlide}
                  disabled={slideIndex === 0}
                  className="inline-flex items-center gap-1 font-medium disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {bi('Prev', 'Nazaj')}
                </button>
                <span className="metric-num text-[11px]" style={{ color: theme.muted }}>
                  {slideTitles[slideIndex]}
                </span>
                <button
                  type="button"
                  onClick={nextSlide}
                  disabled={slideIndex === totalSlides - 1}
                  className="inline-flex items-center gap-1 font-medium disabled:opacity-30 cursor-pointer"
                >
                  {bi('Next', 'Naprej')}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right: Chapters, Theme Switcher & Share Exporter */}
          <div className="lg:col-span-6 space-y-5">
            {/* Chapter Jump List */}
            <div className="app-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">{bi('Recap Chapters', 'Poglavja pregleda')}</h2>
                <span className="metric-num text-[11px] text-faint">
                  {bi('Use ← / → keys or Space', 'Tipki ← / → ali Preslednica')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {slideTitles.map((title, idx) => {
                  const active = idx === slideIndex
                  return (
                    <button
                      key={title}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      className={`px-3 py-2 rounded-[9px] text-left text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-accent text-white'
                          : 'bg-subtle text-muted hover:text-ink'
                      }`}
                    >
                      <span>{title}</span>
                      <span className="metric-num text-[10px] opacity-75">
                        0{idx + 1}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Theme Palette Selector */}
            <div className="app-card p-5 space-y-3">
              <h2 className="text-sm font-bold">{bi('Recap Theme', 'Tema pregleda')}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(RECAP_THEMES) as RecapThemeId[]).map((id) => {
                  const t = RECAP_THEMES[id]
                  const active = id === themeId
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setThemeId(id)}
                      className={`p-2.5 rounded-[10px] border text-left transition-colors cursor-pointer ${
                        active ? 'border-accent bg-accent/[0.06]' : 'border-rule bg-subtle/40 hover:border-rule-strong'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span
                          className="h-4 w-4 rounded-full border border-white/20"
                          style={{ backgroundColor: t.bg }}
                        />
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: t.accent }}
                        />
                      </div>
                      <p className="text-xs font-semibold">{t.label}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Share & Export Card */}
            <div className="app-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold">{bi('Export & Share Recap', 'Izvozi in deli pregled')}</h2>
                <p className="text-xs text-muted mt-0.5">
                  {bi(
                    'Download a crisp 1080px poster with your real stats, sport split, archetype, and signature route trace.',
                    'Prenesite oster 1080px plakat z vašimi podatki, deležem športov, profilom športnika in ključno GPS potjo.',
                  )}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => setPreviewFormat('story')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[9px] border border-rule-strong bg-elevated hover:border-accent hover:text-accent text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Eye className="h-3.5 w-3.5 text-accent" />
                  {bi('Preview Poster', 'Predogled slike')}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => void handleDownloadPoster('story')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[9px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {bi('Story PNG (9:16)', 'Zgodba PNG (9:16)')}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => void handleDownloadPoster('portrait')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[9px] bg-ink text-surface text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {bi('Post PNG (4:5)', 'Objava PNG (4:5)')}
                </motion.button>

                <button
                  type="button"
                  onClick={() => void handleCopyImage()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[9px] border border-rule bg-subtle text-xs font-medium text-ink hover:border-ink cursor-pointer"
                >
                  {copiedImage ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedImage ? bi('Copied', 'Kopirano') : bi('Copy Image', 'Kopiraj sliko')}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyText()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[9px] border border-rule bg-subtle text-xs font-medium text-ink hover:border-ink cursor-pointer"
                >
                  {copiedText ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedText ? bi('Copied Text', 'Kopirano') : bi('Copy Text', 'Kopiraj besedilo')}
                </button>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[9px] border border-rule bg-subtle text-xs font-medium text-ink hover:border-ink cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {bi('Share', 'Deli')}
                  </button>
                )}
              </div>

              {statusMessage && (
                <p className="metric-num text-xs text-accent">{statusMessage}</p>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* FULL CONCRETE REPORT SHEET MODE */
        <section className="space-y-6">
          {/* Top Export Bar */}
          <div className="app-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="metric-num text-xs text-accent font-medium">
                {periodHeadline} &middot; {recap.dateRangeLabel}
              </p>
              <h2 className="text-xl font-bold mt-0.5">
                {athleteName} — <span className="text-emerald-600 dark:text-emerald-400">{recap.archetype.title}</span>
              </h2>
              <p className="text-xs text-muted mt-0.5">{recap.archetype.reason}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <motion.button
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={() => setPreviewFormat('story')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-accent/50 bg-accent/10 hover:bg-accent/15 text-accent text-xs font-semibold cursor-pointer transition-colors"
              >
                <Eye className="h-3.5 w-3.5" />
                {bi('Preview Story / Post', 'Predogled slike (Story / Post)')}
              </motion.button>
              <button
                type="button"
                onClick={() => void handleDownloadPoster('story')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                {bi('Story PNG', 'Zgodba PNG')}
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadPoster('portrait')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-ink text-surface text-xs font-semibold cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                {bi('Post PNG', 'Objava PNG')}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyText()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-rule bg-subtle text-xs font-medium cursor-pointer"
              >
                {copiedText ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedText ? bi('Copied', 'Kopirano') : bi('Copy Text', 'Kopiraj')}
              </button>
            </div>
          </div>

          {/* 6 Headline Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="app-card p-5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Route className="h-3.5 w-3.5 text-accent" />
                {bi('Total distance (all activities)', 'Skupna razdalja (vse aktivnosti)')}
              </p>
              <p className="metric-num text-3xl font-bold text-accent">
                {recap.totalDistanceKm.toFixed(1)} <span className="text-xs text-faint">km</span>
              </p>
              <p className="text-xs text-muted">
                {recap.totalSessions} {bi('sessions across', 'treningov v')} {recap.sportBreakdown.length}{' '}
                {bi('sports', 'športih')}
              </p>
            </div>

            <div className="app-card p-5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Footprints className="h-3.5 w-3.5 text-accent" />
                {bi('Running distance', 'Tekaška razdalja')}
              </p>
              <p className="metric-num text-3xl font-bold">
                {recap.runDistanceKm.toFixed(1)} <span className="text-xs text-faint">km</span>
              </p>
              <p className="text-xs text-muted">
                {recap.runSessions} {bi('runs', 'tekov')} &middot; {recap.marathonEquivalents}×{' '}
                {bi('marathon', 'maraton')}
              </p>
            </div>

            <div className="app-card p-5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Gauge className="h-3.5 w-3.5 text-muted" />
                {bi('Weighted run pace', 'Povprečni tekaški tempo')}
              </p>
              <p className="metric-num text-3xl font-bold">
                {recap.weightedRunPaceSec > 0 ? formatPace(recap.weightedRunPaceSec) : '--'}{' '}
                <span className="text-xs text-faint">/km</span>
              </p>
              <p className="text-xs text-muted">
                {recap.fastestRun
                  ? `${bi('Fastest', 'Najhitrejši')}: ${formatPace(recap.fastestRun.avgPaceSecPerKm)} /km`
                  : bi('Runs only', 'Samo teki')}
              </p>
            </div>

            <div className="app-card p-5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                {bi('Active time (all sports)', 'Aktivni čas (vsi športi)')}
              </p>
              <p className="metric-num text-3xl font-bold">
                {formatDuration(recap.totalMovingSec)}
              </p>
              <p className="text-xs text-muted">
                {recap.longestStreakWeeks} {bi('active weeks logged', 'aktivnih tednov')}
              </p>
            </div>

            <div className="app-card p-5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Mountain className="h-3.5 w-3.5 text-emerald-500" />
                {bi('Total elevation', 'Skupni vzpon')}
              </p>
              <p className="metric-num text-3xl font-bold">
                +{recap.totalElevationM.toLocaleString()} <span className="text-xs text-faint">m</span>
              </p>
              <p className="text-xs text-muted">{recap.everestRatio}× Mt. Everest</p>
            </div>

            <div className="app-card p-5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
                {bi('Aerobic balance', 'Aerobno ravnovesje')}
              </p>
              <p className="metric-num text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                {recap.aerobicPct}%
              </p>
              <p className="text-xs text-muted">
                {bi('Avg', 'Povp.')} {recap.avgHrAll} bpm &middot; {bi('Peak', 'Maks.')} {recap.peakHrAll} bpm
              </p>
            </div>
          </div>

          {/* Multi-Sport Mix + Day of Week Rhythm */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 app-card p-6 space-y-4">
              <h3 className="text-base font-bold">
                {bi('Multi-Sport Breakdown', 'Razdelitev po športih')}
              </h3>
              <div className="space-y-3">
                {recap.sportBreakdown.map((sp, i) => (
                  <div key={sp.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <SportIcon category={sp.category} className="h-3.5 w-3.5 text-accent" />
                        {sportCategoryLabel(sp.category)}
                      </span>
                      <span className="metric-num text-muted">
                        {sp.sessions} {bi('sessions', 'treningov')} &middot; {sp.minutes}m{' '}
                        {sp.distanceKm > 0 ? `· ${sp.distanceKm} km` : ''} ({sp.pctTime}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full ${i === 0 ? 'bg-accent' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.max(sp.pctTime, 3)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 app-card p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <h3 className="text-base font-bold">
                  {bi('Day-of-Week Rhythm', 'Ritem po dnevih v tednu')}
                </h3>
                {recap.mostActiveDay && (
                  <span className="metric-num text-xs text-accent font-medium">
                    {bi('Peak', 'Vrh')}: {recap.mostActiveDay.label}
                  </span>
                )}
              </div>
              <div className="h-44 flex items-end gap-2.5 pt-2">
                {recap.dayOfWeekStats.map((day) => {
                  const pct = Math.round((day.minutes / maxDayMins) * 100)
                  const isTop = recap.mostActiveDay?.dayIndex === day.dayIndex
                  return (
                    <div key={day.label} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5">
                      <span className="metric-num text-[10px] text-faint">{day.sessions}×</span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-[6px] ${isTop ? 'bg-accent' : 'bg-ink/20'}`}
                          style={{ height: `${Math.max(pct, day.minutes > 0 ? 8 : 3)}%` }}
                        />
                      </div>
                      <span className="metric-num text-[11px] text-muted">{day.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Standout Sessions Row */}
          <div className="grid md:grid-cols-3 gap-4">
            {recap.fastestRun && (
              <Link to={`/activity/${recap.fastestRun.id}`} className="app-card p-5 space-y-1.5 hover:border-accent transition-colors">
                <p className="metric-num text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  {bi('FASTEST RUN', 'NAJHITREJŠI TEK')}
                </p>
                <p className="font-bold text-base truncate">{recap.fastestRun.name}</p>
                <p className="metric-num text-sm font-semibold text-accent">
                  {formatPace(recap.fastestRun.avgPaceSecPerKm)} /km
                </p>
                <p className="metric-num text-xs text-faint">
                  {recap.fastestRun.distanceKm.toFixed(1)} km &middot; {recap.fastestRun.date}
                </p>
              </Link>
            )}

            {recap.longestRun && (
              <Link to={`/activity/${recap.longestRun.id}`} className="app-card p-5 space-y-1.5 hover:border-accent transition-colors">
                <p className="metric-num text-[11px] text-accent font-semibold">
                  {bi('LONGEST RUN', 'NAJDALJŠI TEK')}
                </p>
                <p className="font-bold text-base truncate">{recap.longestRun.name}</p>
                <p className="metric-num text-sm font-semibold">
                  {recap.longestRun.distanceKm.toFixed(1)} km
                </p>
                <p className="metric-num text-xs text-faint">
                  {formatDuration(recap.longestRun.movingTimeSec)} &middot; {recap.longestRun.date}
                </p>
              </Link>
            )}

            {recap.biggestClimb && recap.biggestClimb.elevationGainM > 0 && (
              <Link to={`/activity/${recap.biggestClimb.id}`} className="app-card p-5 space-y-1.5 hover:border-accent transition-colors">
                <p className="metric-num text-[11px] text-muted font-semibold">
                  {bi('BIGGEST CLIMB', 'NAJVEČJI VZPON')} ({recap.biggestClimb.sportLabel.toUpperCase()})
                </p>
                <p className="font-bold text-base truncate">{recap.biggestClimb.name}</p>
                <p className="metric-num text-sm font-semibold">
                  +{recap.biggestClimb.elevationGainM} m
                </p>
                <p className="metric-num text-xs text-faint">{recap.biggestClimb.date}</p>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Live Story / Post Poster Preview Modal */}
      <AnimatePresence>
        {previewFormat && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={bi('Poster preview', 'Predogled slike za objavo')}
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewFormat(null)
            }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="w-full max-w-4xl bg-elevated text-ink border border-rule-strong rounded-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            >
              {/* Modal Header */}
              <div className="px-5 py-3.5 border-b border-rule flex items-center justify-between gap-4">
                <div>
                  <p className="metric-num text-[11px] text-faint">
                    {bi('Export Preview', 'Predogled slike za objavo')} &middot;{' '}
                    {previewFormat === 'story' ? '1080×1920 (9:16)' : '1080×1350 (4:5)'}
                  </p>
                  <h2 className="text-base sm:text-lg font-bold tracking-[-0.02em]">
                    {periodHeadline} — {athleteName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewFormat(null)}
                  aria-label={bi('Close preview', 'Zapri predogled')}
                  className="h-8 w-8 rounded-[8px] border border-rule bg-subtle/60 flex items-center justify-center text-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body: Live Canvas + Controls */}
              <div className="flex-1 grid md:grid-cols-12 overflow-y-auto">
                {/* Left: Crisp Rendered Canvas Preview */}
                <div className="md:col-span-7 bg-surface p-5 sm:p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-rule">
                  <canvas
                    ref={previewCanvasRef}
                    className="max-h-[64vh] max-w-full w-auto h-auto rounded-[10px] shadow-xl border border-rule-strong block"
                  />
                </div>

                {/* Right: Format, Theme & Direct Export */}
                <div className="md:col-span-5 p-5 flex flex-col justify-between gap-6 bg-elevated">
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-ink">
                        {bi('Format', 'Format objave')}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewFormat('story')}
                          className={`p-3 rounded-[9px] border text-left transition-colors cursor-pointer ${
                            previewFormat === 'story'
                              ? 'border-accent bg-accent/[0.08]'
                              : 'border-rule bg-subtle/40 hover:border-rule-strong'
                          }`}
                        >
                          <p className="text-xs font-semibold">
                            {bi('Story', 'Zgodba (Story)')}
                          </p>
                          <p className="metric-num text-[10px] text-faint mt-0.5">
                            9:16 &middot; 1080×1920
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewFormat('portrait')}
                          className={`p-3 rounded-[9px] border text-left transition-colors cursor-pointer ${
                            previewFormat === 'portrait'
                              ? 'border-accent bg-accent/[0.08]'
                              : 'border-rule bg-subtle/40 hover:border-rule-strong'
                          }`}
                        >
                          <p className="text-xs font-semibold">
                            {bi('Post', 'Objava (Post)')}
                          </p>
                          <p className="metric-num text-[10px] text-faint mt-0.5">
                            4:5 &middot; 1080×1350
                          </p>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-ink">
                        {bi('Poster Theme', 'Tema plakata')}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(RECAP_THEMES) as RecapThemeId[]).map((id) => {
                          const t = RECAP_THEMES[id]
                          const active = id === themeId
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setThemeId(id)}
                              className={`p-2.5 rounded-[9px] border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                                active
                                  ? 'border-accent bg-accent/[0.08]'
                                  : 'border-rule bg-subtle/40 hover:border-rule-strong'
                              }`}
                            >
                              <span
                                className="h-4 w-4 rounded-full border border-white/20 shrink-0"
                                style={{ backgroundColor: t.bg }}
                              />
                              <span
                                className="h-3.5 w-3.5 rounded-full -ml-3 border border-black/20 shrink-0"
                                style={{ backgroundColor: t.accent }}
                              />
                              <span className="text-xs font-semibold truncate">{t.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <p className="text-xs text-muted leading-relaxed">
                      {bi(
                        'This is the exact 1080px image that will be saved or copied—switch between Story (with standout highlights) and Post at any time.',
                        'To je natančna 1080px slika, ki se prenese ali kopira — kadarkoli preklopite med formatom Zgodba (z izstopajočimi dosežki) in Objava.',
                      )}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-rule">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={() => void handleDownloadPoster(previewFormat)}
                      className="w-full py-2.5 px-4 rounded-[9px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {previewFormat === 'story'
                        ? bi('Download Story PNG', 'Prenesi Zgodbo PNG')
                        : bi('Download Post PNG', 'Prenesi Objavo PNG')}
                    </motion.button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyImage(previewFormat)}
                        className="py-2 px-3 rounded-[9px] border border-rule bg-subtle text-xs font-medium text-ink hover:border-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedImage ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedImage ? bi('Copied', 'Kopirano') : bi('Copy Image', 'Kopiraj sliko')}
                      </button>

                      {typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
                        <button
                          type="button"
                          onClick={() => void handleNativeShare(previewFormat)}
                          className="py-2 px-3 rounded-[9px] border border-rule bg-subtle text-xs font-medium text-ink hover:border-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          {bi('Share', 'Deli')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPreviewFormat(null)}
                          className="py-2 px-3 rounded-[9px] border border-rule bg-subtle text-xs font-medium text-ink hover:border-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {bi('Close', 'Zapri')}
                        </button>
                      )}
                    </div>

                    {statusMessage && (
                      <p className="metric-num text-[11px] text-accent text-center">
                        {statusMessage}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageShell>
  )
}
