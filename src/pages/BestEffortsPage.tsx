import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  HeartPulse,
  Medal,
  Radar,
  RefreshCw,
  Timer,
  TrendingUp,
} from 'lucide-react'
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  PageShell,
  SPRING_SNAPPY,
  SlidingTabs,
} from '../components/MotionPrimitives'
import { formatEffortTime, formatPace } from '../data/mockRuns'
import {
  EFFORT_TIMEFRAMES,
  analyzeBestEfforts,
  selectBestScanCandidates,
  type DistanceBestResult,
  type EffortCategory,
  type EffortSource,
  type EffortTimeframeId,
} from '../services/bestEffortsEngine'
import { useAuth } from '../context/AuthContext'

type CategoryFilter = 'All' | EffortCategory
type PaceUnit = 'km' | 'mi'

const CATEGORY_OPTIONS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'All', label: 'All (14)' },
  { id: 'Speed', label: 'Speed' },
  { id: 'Road', label: 'Road' },
  { id: 'Endurance', label: 'Endurance' },
]

const UNIT_OPTIONS: Array<{ id: PaceUnit; label: string }> = [
  { id: 'km', label: '/km' },
  { id: 'mi', label: '/mi' },
]

function sourceBadgeMeta(source: EffortSource): { label: string; className: string } {
  switch (source) {
    case 'strava-pr':
      return {
        label: 'Strava PR',
        className: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
      }
    case 'splits':
      return {
        label: 'Splits',
        className: 'bg-accent/12 text-accent',
      }
    case 'run-avg':
    default:
      return {
        label: 'Run Avg',
        className: 'bg-subtle text-muted',
      }
  }
}

function formatDistanceSubtitle(distanceM: number): string {
  if (distanceM < 1000) return `${Math.round(distanceM)} m`
  const km = distanceM / 1000
  return Number.isInteger(km) ? `${km}.0 km` : `${km.toFixed(2)} km`
}

export function BestEffortsPage() {
  const {
    runs,
    isConnected,
    dataSource,
    isLoadingRuns,
    isScanningEfforts,
    scanProgress,
    scanStravaBestEfforts,
  } = useAuth()

  const [timeframeId, setTimeframeId] = useState<EffortTimeframeId>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All')
  const [paceUnit, setPaceUnit] = useState<PaceUnit>('km')
  const [selectedDistanceId, setSelectedDistanceId] = useState<string>('5k')
  const [scanNotice, setScanNotice] = useState<string | null>(null)

  const report = useMemo(
    () => analyzeBestEfforts(runs, timeframeId),
    [runs, timeframeId],
  )

  const visibleResults = useMemo(() => {
    if (categoryFilter === 'All') return report.results
    return report.results.filter((r) => r.spec.category === categoryFilter)
  }, [report.results, categoryFilter])

  const selectedResult: DistanceBestResult = useMemo(() => {
    return (
      report.results.find((r) => r.spec.id === selectedDistanceId) ??
      visibleResults[0] ??
      report.results[0]
    )
  }, [report.results, selectedDistanceId, visibleResults])

  const headlineCards = useMemo(() => {
    const byId = (id: string) => report.results.find((r) => r.spec.id === id)
    const fiveK = byId('5k')
    const tenK = byId('10k')
    const marathon = byId('marathon')
    const half = byId('half-marathon')
    const enduranceHighlight = marathon?.best ? marathon : half
    return { fiveK, tenK, enduranceHighlight }
  }, [report.results])

  const scanCandidates = useMemo(() => selectBestScanCandidates(runs, 25), [runs])

  const handleDeepScan = async () => {
    setScanNotice(null)
    const res = await scanStravaBestEfforts(scanCandidates)
    if (res.stoppedByRateLimit) {
      setScanNotice(
        `Scanned ${res.scanned} runs before Strava's 15-minute API rate limit paused the batch. Results are cached locally.`,
      )
    } else if (res.scanned > 0) {
      setScanNotice(
        `Verified official Strava GPS best efforts & splits across ${res.scanned} top candidate runs.`,
      )
    } else {
      setScanNotice('All candidate runs are already scanned and cached.')
    }
  }

  const formatUnitPace = (paceSecPerKm: number | null) => {
    if (!paceSecPerKm || paceSecPerKm <= 0) return '--:--'
    const sec = paceUnit === 'km' ? paceSecPerKm : paceSecPerKm * 1.60934
    return `${formatPace(sec)} /${paceUnit}`
  }

  // Pace Decay Curve Geometry (log-distance X vs pace Y)
  const curveGeometry = useMemo(() => {
    const W = 520
    const H = 200
    const padL = 44
    const padR = 16
    const padT = 20
    const padB = 30
    const plotW = W - padL - padR
    const plotH = H - padT - padB

    const minLog = Math.log(400)
    const maxLog = Math.log(42195)
    const mapX = (distM: number) =>
      Number((padL + ((Math.log(distM) - minLog) / (maxLog - minLog)) * plotW).toFixed(1))

    const unlocked = report.results.filter((r) => r.best !== null)
    const allPaces: number[] = []
    for (const r of report.results) {
      if (r.best) {
        allPaces.push(paceUnit === 'km' ? r.best.paceSecPerKm : r.best.paceSecPerMile)
      }
      if (r.predictedPaceSecPerKm) {
        allPaces.push(
          paceUnit === 'km' ? r.predictedPaceSecPerKm : r.predictedPaceSecPerKm * 1.60934,
        )
      }
    }

    const minPace = allPaces.length > 0 ? Math.max(120, Math.floor(Math.min(...allPaces) / 15) * 15 - 15) : 180
    const maxPace = allPaces.length > 0 ? Math.ceil(Math.max(...allPaces) / 15) * 15 + 15 : 360
    const paceSpan = Math.max(maxPace - minPace, 30)

    // Faster pace (lower sec) sits HIGHER on the chart
    const mapY = (paceSec: number) =>
      Number((padT + ((paceSec - minPace) / paceSpan) * plotH).toFixed(1))

    const actualPts = unlocked.map((r) => {
      const p = paceUnit === 'km' ? r.best!.paceSecPerKm : r.best!.paceSecPerMile
      return {
        id: r.spec.id,
        shortLabel: r.spec.shortLabel,
        x: mapX(r.spec.distanceM),
        y: mapY(p),
        paceSec: p,
        timeSec: r.best!.timeSec,
      }
    })

    const predictedPts = report.results
      .filter((r) => r.predictedPaceSecPerKm !== null)
      .map((r) => {
        const p =
          paceUnit === 'km' ? r.predictedPaceSecPerKm! : r.predictedPaceSecPerKm! * 1.60934
        return {
          id: r.spec.id,
          x: mapX(r.spec.distanceM),
          y: mapY(p),
        }
      })

    const actualPath = actualPts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
      .join(' ')
    const predictedPath = predictedPts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
      .join(' ')

    const yTicks = [minPace, Math.round((minPace + maxPace) / 2), maxPace].map((val) => ({
      val,
      y: mapY(val),
    }))

    const xTicks = ['400m', '1k', '5k', '10k', 'half-marathon', 'marathon']
      .map((id) => report.results.find((r) => r.spec.id === id))
      .filter((r): r is DistanceBestResult => Boolean(r))
      .map((r) => ({
        label: r.spec.shortLabel,
        x: mapX(r.spec.distanceM),
      }))

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      actualPts,
      actualPath,
      predictedPath,
      yTicks,
      xTicks,
    }
  }, [report.results, paceUnit])

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header + Filters */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 metric-num text-[11px] text-faint">
            <span>
              {dataSource === 'strava'
                ? isLoadingRuns
                  ? 'Syncing Strava runs...'
                  : `${report.analyzedRunCount} Strava runs analyzed`
                : `${report.analyzedRunCount} sample runs analyzed`}
            </span>
            <span>&middot;</span>
            <span className="text-accent font-medium">
              {report.unlockedCount} / {report.totalDistanceCount} distances unlocked
            </span>
            {isConnected && report.scannedOfficialCount > 0 && (
              <>
                <span>&middot;</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {report.scannedOfficialCount} official GPS PR runs cached
                </span>
              </>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">Best Efforts</h1>
          <p className="text-sm text-muted max-w-2xl">
            All-time fastest times across standard track, road, and marathon distances—analyzed from
            your runs, contiguous km splits, and official Strava GPS best efforts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidingTabs
            options={EFFORT_TIMEFRAMES.map((t) => ({ id: t.id, label: t.label }))}
            value={timeframeId}
            onChange={setTimeframeId}
            layoutGroupId="best-efforts-timeframe"
            size="xs"
          />
          <SlidingTabs
            options={UNIT_OPTIONS}
            value={paceUnit}
            onChange={setPaceUnit}
            layoutGroupId="best-efforts-unit"
            variant="accent"
            size="xs"
          />
        </div>
      </header>

      {/* Optional Strava Deep Scan Banner */}
      {isConnected && scanCandidates.length > 0 && (
        <section className="app-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-accent/30">
          <div className="flex items-start gap-3">
            <span className="h-9 w-9 rounded-[9px] bg-accent/12 text-accent flex items-center justify-center shrink-0 mt-0.5">
              <Radar className="h-4 w-4" />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold">
                Upgrade to Official Strava GPS Best Efforts ({scanCandidates.length} top runs ready)
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Strava&apos;s summary feed only includes full-run averages. Run a one-click deep scan
                of your fastest &amp; longest runs to pull exact GPS-measured 400m, 1/2 mile, 1K,
                1 Mile, 5K, 10K, Half &amp; Marathon PRs (cached locally so it only fetches once).
              </p>
              {scanProgress && (
                <div className="pt-2 space-y-1 max-w-md">
                  <div className="flex justify-between metric-num text-[11px] text-accent">
                    <span>Scanning Strava details...</span>
                    <span>
                      {scanProgress.completed} / {scanProgress.total}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                    <motion.div
                      animate={{
                        width: `${Math.round((scanProgress.completed / Math.max(scanProgress.total, 1)) * 100)}%`,
                      }}
                      className="h-full bg-accent rounded-full"
                    />
                  </div>
                </div>
              )}
              {scanNotice && (
                <p className="metric-num text-[11px] text-emerald-600 dark:text-emerald-400 pt-1">
                  {scanNotice}
                </p>
              )}
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => void handleDeepScan()}
            disabled={isScanningEfforts}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[9px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isScanningEfforts ? 'animate-spin' : ''}`} />
            {isScanningEfforts
              ? `Scanning ${scanProgress?.completed ?? 0}/${scanProgress?.total ?? 0}`
              : 'Deep Scan Strava PRs'}
          </motion.button>
        </section>
      )}

      {scanNotice && (!isConnected || scanCandidates.length === 0) && (
        <div className="app-card px-4 py-3 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 metric-num">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{scanNotice}</span>
        </div>
      )}

      {/* 4-Card PR Headline Strip */}
      <section aria-label="Best efforts summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="app-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-faint">
            <span>Distances unlocked</span>
            <Award className="h-4 w-4 text-accent" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            <AnimatedNumber value={report.unlockedCount} />
            <span className="text-sm font-normal text-faint ml-1">
              / {report.totalDistanceCount}
            </span>
          </p>
          <p className="metric-num text-xs text-muted">
            Longest run: {report.longestRunKm.toFixed(1)} km
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelectedDistanceId('5k')}
          className="app-card p-5 space-y-2 text-left hover:border-accent transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-faint">
            <span>Best 5K</span>
            <Timer className="h-4 w-4 text-accent" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none text-accent">
            {headlineCards.fiveK?.best ? formatEffortTime(headlineCards.fiveK.best.timeSec) : '--:--'}
          </p>
          <p className="metric-num text-xs text-muted truncate">
            {headlineCards.fiveK?.best
              ? `${formatUnitPace(headlineCards.fiveK.best.paceSecPerKm)} · ${headlineCards.fiveK.best.activity.date}`
              : 'No 5K run logged'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedDistanceId('10k')}
          className="app-card p-5 space-y-2 text-left hover:border-accent transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-faint">
            <span>Best 10K</span>
            <Gauge className="h-4 w-4 text-muted" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            {headlineCards.tenK?.best ? formatEffortTime(headlineCards.tenK.best.timeSec) : '--:--'}
          </p>
          <p className="metric-num text-xs text-muted truncate">
            {headlineCards.tenK?.best
              ? `${formatUnitPace(headlineCards.tenK.best.paceSecPerKm)} · ${headlineCards.tenK.best.activity.date}`
              : 'No 10K run logged'}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setSelectedDistanceId(headlineCards.enduranceHighlight?.spec.id ?? 'half-marathon')
          }
          className="app-card p-5 space-y-2 text-left hover:border-accent transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-faint">
            <span>Best {headlineCards.enduranceHighlight?.spec.label ?? 'Half Marathon'}</span>
            <Flame className="h-4 w-4 text-emerald-500" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            {headlineCards.enduranceHighlight?.best
              ? formatEffortTime(headlineCards.enduranceHighlight.best.timeSec)
              : '--:--'}
          </p>
          <p className="metric-num text-xs text-muted truncate">
            {headlineCards.enduranceHighlight?.best
              ? `${formatUnitPace(headlineCards.enduranceHighlight.best.paceSecPerKm)} · ${headlineCards.enduranceHighlight.best.activity.date}`
              : headlineCards.enduranceHighlight?.predictedTimeSec
                ? `Est. ${formatEffortTime(headlineCards.enduranceHighlight.predictedTimeSec)}`
                : 'No endurance run yet'}
          </p>
        </button>
      </section>

      {/* Main Split: All Distances Table + Selected Podium & Pace Curve */}
      <section className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Complete Distance Leaderboard */}
        <div className="lg:col-span-7 app-card overflow-hidden">
          <div className="p-5 border-b border-rule flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em]">All Standard Distances</h2>
              <p className="text-xs text-muted mt-0.5">
                Select any distance to inspect your Top 3 all-time runs and Riegel pace benchmark.
              </p>
            </div>
            <SlidingTabs
              options={CATEGORY_OPTIONS}
              value={categoryFilter}
              onChange={setCategoryFilter}
              layoutGroupId="best-efforts-category"
              size="xs"
            />
          </div>

          <div className="divide-y divide-rule">
            {visibleResults.map((row) => {
              const isSelected = selectedResult.spec.id === row.spec.id
              const badge = row.best ? sourceBadgeMeta(row.best.source) : null

              return (
                <div
                  key={row.spec.id}
                  onClick={() => setSelectedDistanceId(row.spec.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedDistanceId(row.spec.id)
                    }
                  }}
                  className={`px-5 py-3.5 grid grid-cols-12 items-center gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-accent/[0.07] border-l-2 border-l-accent'
                      : 'hover:bg-subtle/60 border-l-2 border-l-transparent'
                  }`}
                >
                  {/* Distance Label */}
                  <div className="col-span-4 sm:col-span-3 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-bold text-sm tracking-[-0.01em] ${
                          isSelected ? 'text-accent' : row.best ? 'text-ink' : 'text-muted'
                        }`}
                      >
                        {row.spec.label}
                      </span>
                    </div>
                    <p className="metric-num text-[11px] text-faint mt-0.5">
                      {formatDistanceSubtitle(row.spec.distanceM)}
                    </p>
                  </div>

                  {/* Best Time + Pace */}
                  <div className="col-span-4 sm:col-span-4">
                    {row.best ? (
                      <>
                        <div className="flex items-baseline gap-2">
                          <span className="metric-num text-base sm:text-lg font-bold text-ink">
                            {formatEffortTime(row.best.timeSec)}
                          </span>
                          {badge && (
                            <span
                              className={`hidden sm:inline-block metric-num text-[10px] px-1.5 py-0.5 rounded-md font-medium ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          )}
                        </div>
                        <p className="metric-num text-[11px] text-muted mt-0.5">
                          {formatUnitPace(row.best.paceSecPerKm)}
                          {row.best.splitRangeLabel ? ` · ${row.best.splitRangeLabel}` : ''}
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="metric-num text-sm font-medium text-faint">Not logged</span>
                        {row.predictedTimeSec && (
                          <p className="metric-num text-[11px] text-muted mt-0.5">
                            Est. {formatEffortTime(row.predictedTimeSec)}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Run Name & Date */}
                  <div className="col-span-4 sm:col-span-5 flex items-center justify-end gap-2 min-w-0 text-right">
                    {row.best ? (
                      <>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ink truncate">
                            {row.best.activity.name}
                          </p>
                          <p className="metric-num text-[11px] text-faint mt-0.5">
                            {row.best.activity.date}
                            {row.qualifyingRunCount > 1
                              ? ` · ${row.qualifyingRunCount} runs`
                              : ''}
                          </p>
                        </div>
                        <Link
                          to={`/activity/${row.best.activity.id}`}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Open ${row.best.activity.name}`}
                          className="h-7 w-7 rounded-[7px] border border-rule bg-elevated hover:border-accent hover:text-accent flex items-center justify-center shrink-0 transition-colors"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    ) : (
                      <span className="metric-num text-[11px] text-faint">
                        Run ≥ {(row.spec.distanceM / 1000).toFixed(1)}k
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Selected Distance Podium + Pace Decay Curve */}
        <div className="lg:col-span-5 space-y-5">
          {/* Selected Distance Podium Inspector */}
          <div className="app-card p-5 sm:p-6 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedResult.spec.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="metric-num text-[11px] text-accent uppercase tracking-[0.08em] font-medium">
                      {selectedResult.spec.category} Benchmark &middot;{' '}
                      {formatDistanceSubtitle(selectedResult.spec.distanceM)}
                    </p>
                    <h2 className="text-2xl font-bold tracking-[-0.03em] mt-0.5">
                      {selectedResult.spec.label} Best Efforts
                    </h2>
                  </div>
                  {selectedResult.best && (
                    <span
                      className={`metric-num text-[10px] px-2 py-1 rounded-md font-medium ${
                        sourceBadgeMeta(selectedResult.best.source).className
                      }`}
                    >
                      {sourceBadgeMeta(selectedResult.best.source).label}
                    </span>
                  )}
                </div>

                {selectedResult.best ? (
                  <>
                    {/* Hero PR Box */}
                    <div className="app-inset p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="metric-num text-[10px] uppercase text-faint">
                          All-Time Record
                        </p>
                        <p className="metric-num text-4xl font-bold text-accent leading-none mt-1">
                          {formatEffortTime(selectedResult.best.timeSec)}
                        </p>
                        <p className="metric-num text-xs text-muted mt-1.5">
                          {formatUnitPace(selectedResult.best.paceSecPerKm)} &middot;{' '}
                          {selectedResult.best.activity.date}
                        </p>
                      </div>
                      <Link
                        to={`/activity/${selectedResult.best.activity.id}`}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-[8px] border border-rule bg-elevated hover:border-accent hover:text-accent text-xs font-medium transition-colors shrink-0"
                      >
                        Inspect Run
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    {/* Riegel Benchmark Comparison */}
                    {selectedResult.predictedTimeSec && report.anchorSpecLabel && (
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[9px] border border-rule bg-subtle/40 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          <TrendingUp className="h-3.5 w-3.5 text-accent" />
                          Riegel model (from {report.anchorSpecLabel})
                        </span>
                        <span className="metric-num font-semibold text-ink">
                          {formatEffortTime(selectedResult.predictedTimeSec)}
                          {(() => {
                            const delta =
                              selectedResult.best.timeSec - selectedResult.predictedTimeSec
                            if (Math.abs(delta) < 2) return null
                            const faster = delta < 0
                            return (
                              <span
                                className={`ml-1.5 text-[11px] ${
                                  faster
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                ({faster ? '-' : '+'}
                                {formatEffortTime(Math.abs(delta))})
                              </span>
                            )
                          })()}
                        </span>
                      </div>
                    )}

                    {/* Top Attempts Podium */}
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between text-xs text-faint">
                        <span className="font-medium text-muted">
                          Top {Math.min(selectedResult.topAttempts.length, 3)} All-Time Attempts
                        </span>
                        <span className="metric-num">
                          {selectedResult.qualifyingRunCount} qualifying run
                          {selectedResult.qualifyingRunCount === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {selectedResult.topAttempts.slice(0, 3).map((attempt, idx) => {
                          const deltaSec = attempt.timeSec - selectedResult.best!.timeSec
                          const medalColors = [
                            'text-accent bg-accent/12',
                            'text-slate-600 dark:text-slate-300 bg-subtle',
                            'text-amber-700 dark:text-amber-400 bg-amber-500/12',
                          ]

                          return (
                            <Link
                              key={`${attempt.activity.id}-${idx}`}
                              to={`/activity/${attempt.activity.id}`}
                              className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-rule bg-subtle/30 hover:border-accent transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`h-7 w-7 rounded-[7px] metric-num text-xs font-bold flex items-center justify-center shrink-0 ${medalColors[idx]}`}
                                >
                                  {idx === 0 ? (
                                    <Medal className="h-3.5 w-3.5" />
                                  ) : (
                                    `#${idx + 1}`
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">
                                    {attempt.activity.name}
                                  </p>
                                  <p className="metric-num text-[11px] text-faint flex items-center gap-2 mt-0.5">
                                    <span>{attempt.activity.date}</span>
                                    {attempt.activity.hasHeartRate && (
                                      <span className="inline-flex items-center gap-0.5">
                                        <HeartPulse className="h-3 w-3" />
                                        {attempt.activity.avgHr}
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="metric-num text-sm font-bold">
                                  {formatEffortTime(attempt.timeSec)}
                                </p>
                                <p className="metric-num text-[10px] text-faint">
                                  {idx === 0
                                    ? formatUnitPace(attempt.paceSecPerKm)
                                    : `+${formatEffortTime(deltaSec)}`}
                                </p>
                              </div>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  /* Unlogged Distance State + Riegel Projection */
                  <div className="space-y-4">
                    <div className="app-inset p-5 space-y-2 text-center">
                      <Clock className="h-6 w-6 text-faint mx-auto" />
                      <p className="text-sm font-semibold">
                        No {selectedResult.spec.label} run logged yet
                      </p>
                      <p className="text-xs text-muted">
                        Complete a run of at least{' '}
                        <strong className="text-ink">
                          {(selectedResult.spec.distanceM / 1000).toFixed(2)} km
                        </strong>{' '}
                        to unlock this benchmark. Your longest run in this window is{' '}
                        <strong className="text-ink">{report.longestRunKm.toFixed(1)} km</strong>.
                      </p>
                    </div>

                    {selectedResult.predictedTimeSec && report.anchorSpecLabel && (
                      <div className="p-4 rounded-[10px] border border-rule bg-subtle/40 space-y-1.5">
                        <p className="metric-num text-[10px] uppercase text-faint">
                          Projected Race Potential (from {report.anchorSpecLabel})
                        </p>
                        <div className="flex items-baseline justify-between">
                          <span className="metric-num text-2xl font-bold text-ink">
                            {formatEffortTime(selectedResult.predictedTimeSec)}
                          </span>
                          <span className="metric-num text-xs text-accent font-medium">
                            {formatUnitPace(selectedResult.predictedPaceSecPerKm)}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted">
                          Estimated via Peter Riegel&apos;s endurance curve assuming race-specific
                          aerobic preparation.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Pace vs Distance Decay Curve */}
          <div className="app-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold tracking-[-0.02em]">
                  Pace vs. Distance Curve
                </h3>
                <p className="metric-num text-[11px] text-faint mt-0.5">
                  Actual PR pace ({paceUnit === 'km' ? 'min/km' : 'min/mi'}) vs Riegel curve
                </p>
              </div>
              <div className="flex items-center gap-3 metric-num text-[10px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Actual
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3 border-t border-dashed border-ink/50" />
                  Model
                </span>
              </div>
            </div>

            {curveGeometry.actualPts.length > 0 ? (
              <svg
                viewBox={`0 0 ${curveGeometry.W} ${curveGeometry.H}`}
                className="w-full h-48 overflow-visible select-none"
                role="img"
                aria-label="Pace decay across running distances"
              >
                {/* Horizontal pace gridlines */}
                {curveGeometry.yTicks.map((tick) => (
                  <g key={tick.val}>
                    <line
                      x1={curveGeometry.padL}
                      y1={tick.y}
                      x2={curveGeometry.W - curveGeometry.padR}
                      y2={tick.y}
                      stroke="var(--rule)"
                      strokeDasharray="3 5"
                      strokeWidth="1"
                    />
                    <text
                      x={curveGeometry.padL - 8}
                      y={tick.y + 3.5}
                      textAnchor="end"
                      fill="var(--ink)"
                      fillOpacity="0.48"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                    >
                      {formatPace(tick.val)}
                    </text>
                  </g>
                ))}

                {/* Riegel reference dashed curve */}
                {curveGeometry.predictedPath && (
                  <path
                    d={curveGeometry.predictedPath}
                    fill="none"
                    stroke="var(--ink)"
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                )}

                {/* Actual unlocked PR pace line */}
                {curveGeometry.actualPath && (
                  <motion.path
                    key={`curve-${timeframeId}-${paceUnit}-${curveGeometry.actualPts.length}`}
                    d={curveGeometry.actualPath}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                  />
                )}

                {/* Interactive PR dots */}
                {curveGeometry.actualPts.map((pt) => {
                  const isActive = pt.id === selectedResult.spec.id
                  return (
                    <g
                      key={pt.id}
                      onClick={() => setSelectedDistanceId(pt.id)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r="11" fill="transparent" />
                      {isActive && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="8"
                          fill="var(--accent)"
                          fillOpacity="0.18"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 4.5 : 3.2}
                        fill={isActive ? 'var(--accent)' : 'var(--surface-elevated)'}
                        stroke="var(--accent)"
                        strokeWidth="2"
                      />
                    </g>
                  )
                })}

                {/* X-axis distance markers */}
                {curveGeometry.xTicks.map((tick) => (
                  <text
                    key={tick.label}
                    x={tick.x}
                    y={curveGeometry.H - 8}
                    textAnchor="middle"
                    fill="var(--ink)"
                    fillOpacity="0.48"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {tick.label}
                  </text>
                ))}
              </svg>
            ) : (
              <p className="text-xs text-muted py-6 text-center">
                Log running activities in this timeframe to plot your pace-vs-distance curve.
              </p>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  )
}
