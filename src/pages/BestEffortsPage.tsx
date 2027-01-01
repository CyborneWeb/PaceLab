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
import { useLanguage } from '../context/LanguageContext'

type CategoryFilter = 'All' | EffortCategory
type PaceUnit = 'km' | 'mi'

const UNIT_OPTIONS: Array<{ id: PaceUnit; label: string }> = [
  { id: 'km', label: '/km' },
  { id: 'mi', label: '/mi' },
]

function sourceBadgeMeta(
  source: EffortSource,
  bi: (en: string, sl: string) => string,
): { label: string; className: string } {
  switch (source) {
    case 'strava-pr':
      return {
        label: bi('Strava PR', 'Strava PR'),
        className: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
      }
    case 'splits':
      return {
        label: bi('Splits', 'Vmesni časi'),
        className: 'bg-accent/12 text-accent',
      }
    case 'run-avg':
    default:
      return {
        label: bi('Run Avg', 'Povp. teka'),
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
  const { bi, distanceLabel } = useLanguage()

  const categoryOptions: Array<{ id: CategoryFilter; label: string }> = useMemo(
    () => [
      { id: 'All', label: bi('All (14)', 'Vse (14)') },
      { id: 'Speed', label: bi('Speed', 'Hitrost') },
      { id: 'Road', label: bi('Road', 'Cesta') },
      { id: 'Endurance', label: bi('Endurance', 'Vzdržljivost') },
    ],
    [bi],
  )

  const timeframeOptions = useMemo(
    () =>
      EFFORT_TIMEFRAMES.map((t) => ({
        id: t.id,
        label:
          t.id === 'ALL'
            ? bi('All Synced', 'Vsi podatki')
            : t.id === '1Y'
              ? bi('Past Year', 'Zadnje leto')
              : t.id === '90D'
                ? bi('90 Days', '90 dni')
                : bi('30 Days', '30 dni'),
      })),
    [bi],
  )

  const categoryLabel = (cat: EffortCategory) =>
    cat === 'Speed'
      ? bi('Speed', 'Hitrost')
      : cat === 'Road'
        ? bi('Road', 'Cesta')
        : bi('Endurance', 'Vzdržljivost')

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
        bi(
          `Scanned ${res.scanned} runs before Strava's 15-minute API rate limit paused the batch. Results are cached locally.`,
          `Pregledanih ${res.scanned} tekov, preden je 15-minutna omejitev API-ja Strava začasno ustavila pregled. Rezultati so shranjeni lokalno.`,
        ),
      )
    } else if (res.scanned > 0) {
      setScanNotice(
        bi(
          `Verified official Strava GPS best efforts & splits across ${res.scanned} top candidate runs.`,
          `Preverjeni uradni Strava GPS rekordi in vmesni časi za ${res.scanned} najboljših tekov.`,
        ),
      )
    } else {
      setScanNotice(
        bi(
          'All candidate runs are already scanned and cached.',
          'Vsi ključni teki so že pregledani in shranjeni v predpomnilniku.',
        ),
      )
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
                  ? bi('Syncing Strava runs...', 'Sinhroniziram teke s Strave...')
                  : `${report.analyzedRunCount} ${bi('Strava runs analyzed', 'analiziranih tekov Strava')}`
                : `${report.analyzedRunCount} ${bi('sample runs analyzed', 'analiziranih vzorčnih tekov')}`}
            </span>
            <span>&middot;</span>
            <span className="text-accent font-medium">
              {report.unlockedCount} / {report.totalDistanceCount}{' '}
              {bi('distances unlocked', 'odklenjenih razdalj')}
            </span>
            {isConnected && report.scannedOfficialCount > 0 && (
              <>
                <span>&middot;</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {report.scannedOfficialCount}{' '}
                  {bi('official GPS PR runs cached', 'uradnih GPS tekov v predpomnilniku')}
                </span>
              </>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
            {bi('Best Efforts', 'Osebni rekordi')}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            {bi(
              'All-time fastest times across standard track, road, and marathon distances—analyzed from your runs, contiguous km splits, and official Strava GPS best efforts.',
              'Najhitrejši časi na klasičnih atletskih, cestnih in maratonskih razdaljah — izračunani iz vaših tekov, zaporednih kilometrskih vmesnih časov in uradnih Strava GPS rekordov.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidingTabs
            options={timeframeOptions}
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
                {bi(
                  `Upgrade to Official Strava GPS Best Efforts (${scanCandidates.length} top runs ready)`,
                  `Nadgradi z uradnimi Strava GPS rekordi (${scanCandidates.length} ključnih tekov pripravljenih)`,
                )}
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                {bi(
                  "Strava's summary feed only includes full-run averages. Run a one-click deep scan of your fastest & longest runs to pull exact GPS-measured 400m, 1/2 mile, 1K, 1 Mile, 5K, 10K, Half & Marathon PRs (cached locally so it only fetches once).",
                  'Osnovni seznam Strave vsebuje le povprečja celotnih tekov. Z enim klikom preglejte svoje najhitrejše in najdaljše teke za natančne GPS rekorde na 400 m, 1/2 milje, 1 km, 1 miljo, 5 km, 10 km, polmaraton in maraton (shranjeno lokalno).',
                )}
              </p>
              {scanProgress && (
                <div className="pt-2 space-y-1 max-w-md">
                  <div className="flex justify-between metric-num text-[11px] text-accent">
                    <span>{bi('Scanning Strava details...', 'Pregledovanje podrobnosti Strava...')}</span>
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
              ? `${bi('Scanning', 'Pregled')} ${scanProgress?.completed ?? 0}/${scanProgress?.total ?? 0}`
              : bi('Deep Scan Strava PRs', 'Natančni pregled Strava PR')}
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
      <section aria-label={bi('Best efforts summary', 'Povzetek rekordov')} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="app-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Distances unlocked', 'Odklenjene razdalje')}</span>
            <Award className="h-4 w-4 text-accent" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            <AnimatedNumber value={report.unlockedCount} />
            <span className="text-sm font-normal text-faint ml-1">
              / {report.totalDistanceCount}
            </span>
          </p>
          <p className="metric-num text-xs text-muted">
            {bi('Longest run', 'Najdaljši tek')}: {report.longestRunKm.toFixed(1)} km
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelectedDistanceId('5k')}
          className="app-card p-5 space-y-2 text-left hover:border-accent transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Best 5K', 'Najboljših 5 km')}</span>
            <Timer className="h-4 w-4 text-accent" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none text-accent">
            {headlineCards.fiveK?.best ? formatEffortTime(headlineCards.fiveK.best.timeSec) : '--:--'}
          </p>
          <p className="metric-num text-xs text-muted truncate">
            {headlineCards.fiveK?.best
              ? `${formatUnitPace(headlineCards.fiveK.best.paceSecPerKm)} · ${headlineCards.fiveK.best.activity.date}`
              : bi('No 5K run logged', 'Ni zabeleženega 5 km teka')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedDistanceId('10k')}
          className="app-card p-5 space-y-2 text-left hover:border-accent transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Best 10K', 'Najboljših 10 km')}</span>
            <Gauge className="h-4 w-4 text-muted" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            {headlineCards.tenK?.best ? formatEffortTime(headlineCards.tenK.best.timeSec) : '--:--'}
          </p>
          <p className="metric-num text-xs text-muted truncate">
            {headlineCards.tenK?.best
              ? `${formatUnitPace(headlineCards.tenK.best.paceSecPerKm)} · ${headlineCards.tenK.best.activity.date}`
              : bi('No 10K run logged', 'Ni zabeleženega 10 km teka')}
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
            <span>
              {bi('Best', 'Rekord')}{' '}
              {distanceLabel(
                headlineCards.enduranceHighlight?.spec.id ?? 'half-marathon',
                headlineCards.enduranceHighlight?.spec.label ?? 'Half Marathon',
              )}
            </span>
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
                ? `${bi('Est.', 'Ocena')} ${formatEffortTime(headlineCards.enduranceHighlight.predictedTimeSec)}`
                : bi('No endurance run yet', 'Še brez dolgega teka')}
          </p>
        </button>
      </section>

      {/* Main Split: All Distances Table + Selected Podium & Pace Curve */}
      <section className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Complete Distance Leaderboard */}
        <div className="lg:col-span-7 app-card overflow-hidden">
          <div className="p-5 border-b border-rule flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em]">
                {bi('All Standard Distances', 'Vse standardne razdalje')}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                {bi(
                  'Select any distance to inspect your Top 3 all-time runs and Riegel pace benchmark.',
                  'Izberite razdaljo za ogled vaših 3 najhitrejših tekov in Riegelove ocene tempa.',
                )}
              </p>
            </div>
            <SlidingTabs
              options={categoryOptions}
              value={categoryFilter}
              onChange={setCategoryFilter}
              layoutGroupId="best-efforts-category"
              size="xs"
            />
          </div>

          <div className="divide-y divide-rule">
            {visibleResults.map((row) => {
              const isSelected = selectedResult.spec.id === row.spec.id
              const badge = row.best ? sourceBadgeMeta(row.best.source, bi) : null
              const locName = distanceLabel(row.spec.id, row.spec.label)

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
                        {locName}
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
                        <span className="metric-num text-sm font-medium text-faint">
                          {bi('Not logged', 'Ni zabeleženo')}
                        </span>
                        {row.predictedTimeSec && (
                          <p className="metric-num text-[11px] text-muted mt-0.5">
                            {bi('Est.', 'Ocena')} {formatEffortTime(row.predictedTimeSec)}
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
                              ? ` · ${row.qualifyingRunCount} ${bi('runs', 'tekov')}`
                              : ''}
                          </p>
                        </div>
                        <Link
                          to={`/activity/${row.best.activity.id}`}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`${bi('Open', 'Odpri')} ${row.best.activity.name}`}
                          className="h-7 w-7 rounded-[7px] border border-rule bg-elevated hover:border-accent hover:text-accent flex items-center justify-center shrink-0 transition-colors"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    ) : (
                      <span className="metric-num text-[11px] text-faint">
                        {bi('Run', 'Tek')} ≥ {(row.spec.distanceM / 1000).toFixed(1)}k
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
                      {categoryLabel(selectedResult.spec.category)} &middot;{' '}
                      {formatDistanceSubtitle(selectedResult.spec.distanceM)}
                    </p>
                    <h2 className="text-2xl font-bold tracking-[-0.03em] mt-0.5">
                      {distanceLabel(selectedResult.spec.id, selectedResult.spec.label)}{' '}
                      {bi('Best Efforts', 'rekordi')}
                    </h2>
                  </div>
                  {selectedResult.best && (
                    <span
                      className={`metric-num text-[10px] px-2 py-1 rounded-md font-medium ${
                        sourceBadgeMeta(selectedResult.best.source, bi).className
                      }`}
                    >
                      {sourceBadgeMeta(selectedResult.best.source, bi).label}
                    </span>
                  )}
                </div>

                {selectedResult.best ? (
                  <>
                    {/* Hero PR Box */}
                    <div className="app-inset p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="metric-num text-[10px] uppercase text-faint">
                          {bi('All-Time Record', 'Osebni rekord')}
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
                        {bi('Inspect Run', 'Podrobnosti')}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    {/* Riegel Benchmark Comparison */}
                    {selectedResult.predictedTimeSec && report.anchorSpecLabel && (
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[9px] border border-rule bg-subtle/40 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          <TrendingUp className="h-3.5 w-3.5 text-accent" />
                          {bi(
                            `Riegel model (from ${report.anchorSpecLabel})`,
                            `Riegelov model (iz ${report.anchorSpecLabel})`,
                          )}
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
                          {bi(
                            `Top ${Math.min(selectedResult.topAttempts.length, 3)} All-Time Attempts`,
                            `Najboljši ${Math.min(selectedResult.topAttempts.length, 3)} rezultati`,
                          )}
                        </span>
                        <span className="metric-num">
                          {selectedResult.qualifyingRunCount}{' '}
                          {bi(
                            selectedResult.qualifyingRunCount === 1 ? 'qualifying run' : 'qualifying runs',
                            'ustreznih tekov',
                          )}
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
                        {bi(
                          `No ${selectedResult.spec.label} run logged yet`,
                          `Razdalja ${distanceLabel(selectedResult.spec.id, selectedResult.spec.label)} še ni zabeležena`,
                        )}
                      </p>
                      <p className="text-xs text-muted">
                        {bi('Complete a run of at least ', 'Opravite tek dolg vsaj ')}
                        <strong className="text-ink">
                          {(selectedResult.spec.distanceM / 1000).toFixed(2)} km
                        </strong>{' '}
                        {bi(
                          'to unlock this benchmark. Your longest run in this window is ',
                          'za odklep tega rekorda. Vaš najdaljši tek v tem obdobju je ',
                        )}
                        <strong className="text-ink">{report.longestRunKm.toFixed(1)} km</strong>.
                      </p>
                    </div>

                    {selectedResult.predictedTimeSec && report.anchorSpecLabel && (
                      <div className="p-4 rounded-[10px] border border-rule bg-subtle/40 space-y-1.5">
                        <p className="metric-num text-[10px] uppercase text-faint">
                          {bi(
                            `Projected Race Potential (from ${report.anchorSpecLabel})`,
                            `Ocenjeni tekmovalni potencial (iz ${report.anchorSpecLabel})`,
                          )}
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
                          {bi(
                            "Estimated via Peter Riegel's endurance curve assuming race-specific aerobic preparation.",
                            'Ocenjeno po vzdržljivostni krivulji Petra Riegla ob predpostavki specifične priprave.',
                          )}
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
                  {bi('Pace vs. Distance Curve', 'Krivulja tempa po razdaljah')}
                </h3>
                <p className="metric-num text-[11px] text-faint mt-0.5">
                  {bi(
                    `Actual PR pace (${paceUnit === 'km' ? 'min/km' : 'min/mi'}) vs Riegel curve`,
                    `Dejanski tempo PR (${paceUnit === 'km' ? 'min/km' : 'min/mi'}) glede na Riegelov model`,
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3 metric-num text-[10px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  {bi('Actual', 'Dejansko')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3 border-t border-dashed border-ink/50" />
                  {bi('Model', 'Model')}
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
