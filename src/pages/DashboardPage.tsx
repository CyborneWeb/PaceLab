import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Activity,
  ArrowUpRight,
  Clock,
  Footprints,
  Gauge,
  HeartPulse,
  MapPin,
  Mountain,
  Route,
  Share2,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { ActivityShareModal } from '../components/ActivityShareModal'
import { SportIcon } from '../components/SportIcon'
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  PageShell,
  SPRING_SNAPPY,
  SlidingTabs,
} from '../components/MotionPrimitives'
import {
  formatActivityPrimaryMetric,
  formatDuration,
  formatPace,
  type ActivityItem,
  type SportCategory,
  type WorkoutType,
} from '../data/mockRuns'
import { buildMonthlyVolumeSeries, buildWeeklyVolumeSeries } from '../services/stravaService'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

type RunWorkoutFilter = 'All' | Exclude<WorkoutType, 'Cross-Train'>
type ChartRange = '8W' | '12W' | '1Y'

export function DashboardPage() {
  const navigate = useNavigate()
  const { activities, runs, weeklySeries, dataSource, isLoadingRuns } = useAuth()
  const { bi, sportCategoryLabel, workoutTypeLabel } = useLanguage()
  const [runFilter, setRunFilter] = useState<RunWorkoutFilter>('All')
  const [chartRange, setChartRange] = useState<ChartRange>('8W')
  const [sportFeedFilter, setSportFeedFilter] = useState<'All' | SportCategory>('All')
  const [showAllActivities, setShowAllActivities] = useState<boolean>(false)
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    runs[0]?.id ?? activities[0]?.id ?? '',
  )
  const [shareActivity, setShareActivity] = useState<ActivityItem | null>(null)
  const [hoveredWeek, setHoveredWeek] = useState<string | null>(null)

  const runWorkoutOptions: Array<{ id: RunWorkoutFilter; label: string }> = useMemo(
    () => [
      { id: 'All', label: bi('All Runs', 'Vsi teki') },
      { id: 'Easy', label: workoutTypeLabel('Easy') },
      { id: 'Tempo', label: workoutTypeLabel('Tempo') },
      { id: 'Long', label: workoutTypeLabel('Long') },
      { id: 'Intervals', label: workoutTypeLabel('Intervals') },
      { id: 'Race', label: workoutTypeLabel('Race') },
    ],
    [bi, workoutTypeLabel],
  )

  const chartRangeOptions: Array<{ id: ChartRange; label: string }> = useMemo(
    () => [
      { id: '8W', label: bi('8W', '8T') },
      { id: '12W', label: bi('12W', '12T') },
      { id: '1Y', label: bi('1Y', '1L') },
    ],
    [bi],
  )

  const chartSeries = useMemo(() => {
    if (dataSource === 'mock' && chartRange === '8W') return weeklySeries
    if (chartRange === '8W') return buildWeeklyVolumeSeries(runs, 8)
    if (chartRange === '12W') return buildWeeklyVolumeSeries(runs, 12)
    return buildMonthlyVolumeSeries(runs, 12)
  }, [dataSource, chartRange, weeklySeries, runs])

  const filteredRuns = useMemo(() => {
    if (runFilter === 'All') return runs
    return runs.filter((r) => r.type === runFilter)
  }, [runs, runFilter])

  const availableSports = useMemo(() => {
    const order: SportCategory[] = ['Run', 'Ride', 'Swim', 'Hike', 'Strength', 'Winter', 'Other']
    const counts = new Map<SportCategory, number>()
    for (const act of activities) {
      counts.set(act.sportCategory, (counts.get(act.sportCategory) ?? 0) + 1)
    }
    return order
      .filter((cat) => (counts.get(cat) ?? 0) > 0)
      .map((cat) => ({ category: cat, count: counts.get(cat) ?? 0 }))
  }, [activities])

  const sportFilterOptions = useMemo(
    () => [
      {
        id: 'All' as const,
        label: `${bi('All', 'Vse')} (${activities.length})`,
        icon: <Activity className="h-3 w-3" />,
      },
      ...availableSports.map(({ category, count }) => ({
        id: category,
        label: `${sportCategoryLabel(category)} (${count})`,
        icon: <SportIcon category={category} className="h-3 w-3" />,
      })),
    ],
    [activities.length, availableSports, bi, sportCategoryLabel],
  )

  const filteredActivities = useMemo(() => {
    if (sportFeedFilter === 'All') return activities
    return activities.filter((a) => a.sportCategory === sportFeedFilter)
  }, [activities, sportFeedFilter])

  const selectedActivity =
    activities.find((a) => a.id === selectedActivityId) ?? filteredRuns[0] ?? activities[0]

  const runTotals = useMemo(() => {
    const distance = filteredRuns.reduce((sum, r) => sum + r.distanceKm, 0)
    const timeSec = filteredRuns.reduce((sum, r) => sum + r.movingTimeSec, 0)
    const elevation = filteredRuns.reduce((sum, r) => sum + r.elevationGainM, 0)
    const avgHr =
      filteredRuns.length > 0
        ? Math.round(filteredRuns.reduce((sum, r) => sum + r.avgHr, 0) / filteredRuns.length)
        : 0
    const avgEfficiency =
      filteredRuns.length > 0
        ? filteredRuns.reduce((sum, r) => sum + r.aerobicEfficiency, 0) / filteredRuns.length
        : 0
    const weightedPace = distance > 0 ? Math.round(timeSec / distance) : 0
    return { distance, timeSec, elevation, avgHr, avgEfficiency, weightedPace }
  }, [filteredRuns])

  const allActivityTotals = useMemo(() => {
    const totalDistanceKm = activities.reduce((sum, a) => sum + a.distanceKm, 0)
    const filteredDistanceKm = filteredActivities.reduce((sum, a) => sum + a.distanceKm, 0)
    const filteredTimeSec = filteredActivities.reduce((sum, a) => sum + a.movingTimeSec, 0)
    return { totalDistanceKm, filteredDistanceKm, filteredTimeSec }
  }, [activities, filteredActivities])

  const crossTrainCount = activities.length - runs.length
  const maxWeeklyKm = Math.max(...chartSeries.map((w) => w.distanceKm), 1)
  const yAxisMax = Math.max(10, Math.ceil(maxWeeklyKm / 5) * 5)

  const lineChartGeometry = useMemo(() => {
    const W = 640
    const H = 224
    const padL = 36
    const padR = 20
    const padT = 26
    const padB = 30
    const plotW = W - padL - padR
    const plotH = H - padT - padB

    const pts = chartSeries.map((item, idx) => {
      const x =
        chartSeries.length > 1
          ? padL + (idx / (chartSeries.length - 1)) * plotW
          : padL + plotW / 2
      const y = padT + plotH - (item.distanceKm / yAxisMax) * plotH
      return {
        ...item,
        idx,
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
      }
    })

    const linePath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ')

    const baseY = padT + plotH
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`
        : ''

    const yTicks = [0, 1 / 3, 2 / 3, 1].map((frac) => ({
      value: Math.round(yAxisMax * frac),
      y: Number((baseY - frac * plotH).toFixed(1)),
    }))

    return { W, H, padL, padR, padT, padB, plotW, plotH, baseY, pts, linePath, areaPath, yTicks }
  }, [chartSeries, yAxisMax])

  const visibleActivities = showAllActivities
    ? filteredActivities
    : filteredActivities.slice(0, 20)
  const fastestSplit =
    selectedActivity?.splits.length > 0
      ? Math.min(...selectedActivity.splits.map((s) => s.paceSec))
      : 0
  const slowestSplit =
    selectedActivity?.splits.length > 0
      ? Math.max(...selectedActivity.splits.map((s) => s.paceSec))
      : 0

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header + Spring-Gliding Workout Filter */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 metric-num text-[11px] text-faint">
            <span>
              {dataSource === 'strava'
                ? isLoadingRuns
                  ? bi('Syncing Strava archive...', 'Sinhronizacija arhiva Strava...')
                  : bi('Strava live telemetry', 'Telemetrija Strava v živo')
                : bi('Sample telemetry', 'Vzorčna telemetrija')}
            </span>
            <span>&middot;</span>
            <span className="text-accent font-medium">
              {bi('Run KPIs strictly run-only', 'Tekaški KPI izključno za teke')}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
            {bi('Run Performance', 'Tekaška analitika')}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            {bi(
              `Mileage, pace, and efficiency filter to runs only; all ${activities.length} multi-sport sessions remain inspectable below and count toward `,
              `Kilometrina, tempo in učinkovitost veljajo samo za teke; vseh ${activities.length} večšportnih aktivnosti je prikazanih spodaj in šteje v `,
            )}
            <Link to="/zones" className="text-ink font-medium underline underline-offset-4 hover:text-accent">
              {bi('Zone Load', 'Obremenitev con')}
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/recap"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-rule-strong bg-elevated hover:border-accent hover:text-accent text-xs font-semibold transition-colors"
          >
            <Trophy className="h-3.5 w-3.5 text-accent" />
            {bi('Generate Recap', 'Ustvari pregled')}
          </Link>
          <SlidingTabs
            options={runWorkoutOptions}
            value={runFilter}
            onChange={setRunFilter}
            layoutGroupId="dashboard-run-filter"
            size="xs"
          />
        </div>
      </header>

      {/* 4-Card Live Animated KPI Strip */}
      <section aria-label={bi('Running performance totals', 'Skupni tekaški podatki')} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="app-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Running volume', 'Tekaška razdalja')}</span>
            <Route className="h-4 w-4 text-accent" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            <AnimatedNumber value={runTotals.distance} decimals={1} />
            <span className="text-xs font-normal text-faint ml-1">km</span>
          </p>
          <p className="metric-num text-xs text-muted">
            {filteredRuns.length} {bi('runs', 'tekov')} &middot; {allActivityTotals.totalDistanceKm.toFixed(1)} km{' '}
            {bi('all sports', 'vsi športi')}
          </p>
        </div>

        <div className="app-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Weighted run pace', 'Utežen tekaški tempo')}</span>
            <Gauge className="h-4 w-4 text-muted" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            {formatPace(runTotals.weightedPace)}
            <span className="text-xs font-normal text-faint ml-1">/km</span>
          </p>
          <p className="text-xs text-muted">
            {bi('Excludes rides, swim & gym', 'Brez kolesa, plavanja in fitnesa')}
          </p>
        </div>

        <div className="app-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Average run HR', 'Povp. tekaški utrip')}</span>
            <HeartPulse className="h-4 w-4 text-accent" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none text-accent">
            {runTotals.avgHr > 0 ? <AnimatedNumber value={runTotals.avgHr} /> : '--'}
            <span className="text-xs font-normal text-faint ml-1">bpm</span>
          </p>
          <p className="metric-num text-xs text-muted">
            {bi('Efficiency', 'Učinkovitost')}{' '}
            <span className="text-ink font-medium">
              {runTotals.avgEfficiency > 0 ? runTotals.avgEfficiency.toFixed(2) : '--'}
            </span>
          </p>
        </div>

        <div className="app-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-faint">
            <span>{bi('Run elevation gain', 'Tekaški vzpon')}</span>
            <Mountain className="h-4 w-4 text-emerald-500" strokeWidth={1.8} />
          </div>
          <p className="metric-num text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-none">
            <AnimatedNumber value={runTotals.elevation} />
            <span className="text-xs font-normal text-faint ml-1">m</span>
          </p>
          <p className="metric-num text-xs text-muted">
            +{crossTrainCount} {bi('cross-train in Zones', 'drugih športov v Conah')}
          </p>
        </div>
      </section>

      {/* Chart + Selected Activity Inspector */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Animated Running Volume Chart */}
        <div className="lg:col-span-7 app-card p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em]">
                {chartRange === '1Y'
                  ? bi('12-Month Running Mileage', '12-mesečna tekaška kilometrina')
                  : chartRange === '12W'
                    ? bi('12-Week Running Mileage', '12-tedenska tekaška kilometrina')
                    : bi('8-Week Running Mileage', '8-tedenska tekaška kilometrina')}
              </h2>
              <p className="metric-num text-xs text-faint mt-0.5">
                {bi('Runs only', 'Samo teki')} &middot; {bi('Peak', 'Vrh')} {maxWeeklyKm.toFixed(1)} km
              </p>
            </div>

            <SlidingTabs
              options={chartRangeOptions}
              value={chartRange}
              onChange={(next) => {
                setChartRange(next)
                setHoveredWeek(null)
              }}
              layoutGroupId="dashboard-chart-range"
              variant="accent"
              size="xs"
            />
          </div>

          {/* Connected Interactive Line Graph */}
          <div className="relative pt-1">
            {(() => {
              const { W, H, padL, padR, padT, baseY, pts, linePath, areaPath, yTicks } =
                lineChartGeometry
              const activePt =
                pts.find((p) => p.weekLabel === hoveredWeek) ?? pts[pts.length - 1]
              const colSpan =
                pts.length > 1 ? (W - padL - padR) / (pts.length - 1) : W - padL - padR

              return (
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="w-full h-56 overflow-visible select-none"
                  role="img"
                  aria-label="Running mileage connected line chart"
                  onMouseLeave={() => setHoveredWeek(null)}
                >
                  <defs>
                    <linearGradient id="mileageLineArea" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal reference gridlines & Y-axis km ticks */}
                  {yTicks.map((tick) => (
                    <g key={tick.value}>
                      <line
                        x1={padL}
                        y1={tick.y}
                        x2={W - padR}
                        y2={tick.y}
                        stroke="var(--rule)"
                        strokeDasharray={tick.value === 0 ? undefined : '3 5'}
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={tick.y + 3.5}
                        textAnchor="end"
                        fill="var(--ink)"
                        fillOpacity="0.42"
                        fontSize="10"
                        fontFamily="var(--font-mono)"
                      >
                        {tick.value}
                      </text>
                    </g>
                  ))}

                  {/* Subtle area fill */}
                  {areaPath && (
                    <motion.path
                      key={`area-${chartRange}-${pts.length}`}
                      d={areaPath}
                      fill="url(#mileageLineArea)"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                    />
                  )}

                  {/* Active point vertical hairline */}
                  {activePt && (
                    <line
                      x1={activePt.x}
                      y1={padT}
                      x2={activePt.x}
                      y2={baseY}
                      stroke="var(--accent)"
                      strokeOpacity="0.35"
                      strokeDasharray="3 4"
                      strokeWidth="1.25"
                    />
                  )}

                  {/* Animated connected line */}
                  {linePath && (
                    <motion.path
                      key={`line-${chartRange}-${linePath}`}
                      d={linePath}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0.5 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                    />
                  )}

                  {/* Data nodes, labels, and full-column hover targets */}
                  {pts.map((pt, idx) => {
                    const isActive = activePt?.weekLabel === pt.weekLabel
                    const isLatest = idx === pts.length - 1
                    const showValueLabel = isActive || chartSeries.length <= 8

                    return (
                      <g
                        key={`${chartRange}-${pt.weekLabel}`}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredWeek(pt.weekLabel)}
                      >
                        {/* Generous invisible hit area */}
                        <rect
                          x={pt.x - colSpan / 2}
                          y={padT - 10}
                          width={colSpan}
                          height={baseY - padT + 38}
                          fill="transparent"
                        />

                        {/* Value label above node */}
                        {showValueLabel && (
                          <text
                            x={pt.x}
                            y={Math.max(12, pt.y - 11)}
                            textAnchor="middle"
                            fill={isActive ? 'var(--accent)' : 'var(--ink)'}
                            fillOpacity={isActive ? 1 : 0.48}
                            fontSize={isActive ? '11' : '10'}
                            fontWeight={isActive ? '600' : '400'}
                            fontFamily="var(--font-mono)"
                          >
                            {pt.distanceKm.toFixed(0)}
                          </text>
                        )}

                        {/* Active halo ring */}
                        {isActive && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="9"
                            fill="var(--accent)"
                            fillOpacity="0.16"
                          />
                        )}

                        {/* Point dot */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 4.8 : isLatest ? 4 : 3.2}
                          fill={isActive || isLatest ? 'var(--accent)' : 'var(--surface-elevated)'}
                          stroke="var(--accent)"
                          strokeWidth="2.2"
                        />

                        {/* X-axis week/month label */}
                        <text
                          x={pt.x}
                          y={H - 8}
                          textAnchor="middle"
                          fill={isActive ? 'var(--ink)' : 'var(--ink)'}
                          fillOpacity={isActive ? 1 : 0.46}
                          fontSize="10"
                          fontWeight={isActive ? '600' : '400'}
                          fontFamily="var(--font-mono)"
                        >
                          {pt.weekLabel}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              )
            })()}
          </div>

          <div className="pt-3.5 border-t border-rule flex flex-wrap items-center justify-between gap-3 metric-num text-xs">
            {(() => {
              const active =
                chartSeries.find((w) => w.weekLabel === hoveredWeek) ??
                chartSeries[chartSeries.length - 1]
              return (
                <>
                  <span className="font-semibold text-ink">{active.weekLabel}</span>
                  <div className="flex flex-wrap gap-5 text-muted">
                    <span>
                      {bi('Dist', 'Razdalja')} <strong className="text-ink">{active.distanceKm} km</strong>
                    </span>
                    <span>
                      {bi('Pace', 'Tempo')} <strong className="text-ink">{formatPace(active.avgPaceSec)} /km</strong>
                    </span>
                    <span>
                      Z1–Z2{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {active.aerobicSharePct}%
                      </strong>
                    </span>
                  </div>
                </>
              )
            })()}
          </div>
        </div>

        {/* Selected Activity Inspector */}
        <div className="lg:col-span-5 app-card p-5 sm:p-6 flex flex-col justify-between overflow-hidden">
          <AnimatePresence mode="wait">
            {selectedActivity && (
              <motion.div
                key={selectedActivity.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="flex-1 flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 metric-num text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          selectedActivity.isRun
                            ? 'bg-accent/12 text-accent'
                            : 'bg-subtle text-muted'
                        }`}
                      >
                        <SportIcon
                          category={selectedActivity.sportCategory}
                          className="h-3 w-3 shrink-0"
                        />
                        {selectedActivity.sportLabel}
                      </span>
                      <span className="text-faint">{selectedActivity.date}</span>
                    </div>
                    <h2 className="mt-2 text-xl font-bold tracking-[-0.025em] truncate">
                      <Link
                        to={`/activity/${selectedActivity.id}`}
                        className="hover:text-accent transition-colors"
                      >
                        {selectedActivity.name}
                      </Link>
                    </h2>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted truncate max-w-full">
                      <MapPin className="h-3 w-3 text-faint shrink-0" />
                      <span className="truncate">{selectedActivity.location}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={() => setShareActivity(selectedActivity)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Share2 className="h-3 w-3" />
                      {bi('Share', 'Deli')}
                    </motion.button>
                    <Link
                      to={`/activity/${selectedActivity.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-rule bg-subtle/60 hover:border-ink text-xs font-medium transition-colors"
                    >
                      {bi('Open', 'Odpri')}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {selectedActivity.isRun ? (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="app-inset p-3">
                        <p className="inline-flex items-center gap-1 text-[11px] text-faint">
                          <Footprints className="h-3 w-3" />
                          {bi('Cadence', 'Kadenca')}
                        </p>
                        <p className="mt-1 metric-num text-sm font-semibold">
                          {selectedActivity.cadenceSpm}{' '}
                          <span className="text-[10px] text-faint font-normal">spm</span>
                        </p>
                      </div>
                      <div className="app-inset p-3">
                        <p className="inline-flex items-center gap-1 text-[11px] text-faint">
                          <HeartPulse className="h-3 w-3 text-accent" />
                          {bi('Max HR', 'Najvišji utrip')}
                        </p>
                        <p className="mt-1 metric-num text-sm font-semibold text-accent">
                          {selectedActivity.maxHr}{' '}
                          <span className="text-[10px] text-faint font-normal">bpm</span>
                        </p>
                      </div>
                      <div className="app-inset p-3">
                        <p className="inline-flex items-center gap-1 text-[11px] text-faint">
                          <TrendingUp className="h-3 w-3 text-emerald-500" />
                          {bi('Efficiency', 'Učinkovitost')}
                        </p>
                        <p className="mt-1 metric-num text-sm font-semibold">
                          {selectedActivity.aerobicEfficiency.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between text-xs text-faint">
                        <span>{bi('Opening km splits', 'Začetni km vmesni časi')}</span>
                        <span className="metric-num">
                          {bi('Fastest', 'Najhitrejši')} {formatPace(fastestSplit)} /km
                        </span>
                      </div>
                      <div className="space-y-2">
                        {selectedActivity.splits.map((split, sIdx) => {
                          const range = Math.max(slowestSplit - fastestSplit, 12)
                          const speedPct = Math.max(
                            28,
                            Math.min(
                              100,
                              Math.round(100 - ((split.paceSec - fastestSplit) / range) * 60),
                            ),
                          )
                          const isFastest = split.paceSec === fastestSplit
                          return (
                            <div
                              key={split.km}
                              className="grid grid-cols-12 items-center gap-2 metric-num text-xs"
                            >
                              <span className="col-span-2 text-faint">
                                {String(split.km).padStart(2, '0')}k
                              </span>
                              <div className="col-span-6 h-2 rounded-full bg-subtle overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${speedPct}%` }}
                                  transition={{
                                    duration: 0.4,
                                    delay: sIdx * 0.03,
                                    ease: EASE_OUT_EXPO,
                                  }}
                                  className={`h-full rounded-full ${
                                    isFastest ? 'bg-accent' : 'bg-ink/70'
                                  }`}
                                />
                              </div>
                              <span
                                className={`col-span-2 text-right font-medium ${
                                  isFastest ? 'text-accent' : 'text-ink'
                                }`}
                              >
                                {formatPace(split.paceSec)}
                              </span>
                              <span className="col-span-2 text-right text-faint">
                                {split.avgHr}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="app-inset p-3">
                        <p className="inline-flex items-center gap-1 text-[11px] text-faint">
                          <Clock className="h-3 w-3" />
                          {bi('Duration', 'Trajanje')}
                        </p>
                        <p className="mt-1 metric-num text-sm font-semibold">
                          {formatDuration(selectedActivity.movingTimeSec)}
                        </p>
                      </div>
                      <div className="app-inset p-3">
                        <p className="inline-flex items-center gap-1 text-[11px] text-faint">
                          <HeartPulse className="h-3 w-3 text-accent" />
                          {bi('Avg HR', 'Povp. utrip')}
                        </p>
                        <p className="mt-1 metric-num text-sm font-semibold text-accent">
                          {selectedActivity.avgHr} bpm
                        </p>
                      </div>
                      <div className="app-inset p-3">
                        <p className="inline-flex items-center gap-1 text-[11px] text-faint">
                          <Route className="h-3 w-3" />
                          {bi('Distance', 'Razdalja')}
                        </p>
                        <p className="mt-1 metric-num text-sm font-semibold">
                          {selectedActivity.distanceKm > 0
                            ? `${selectedActivity.distanceKm.toFixed(1)} km`
                            : bi('Indoor', 'Notranji')}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex justify-between text-xs text-faint">
                        <span>{bi('Heart-rate zone load added', 'Dodana obremenitev con utripa')}</span>
                        <span className="metric-num text-ink font-medium">
                          {selectedActivity.zones.z1 +
                            selectedActivity.zones.z2 +
                            selectedActivity.zones.z3 +
                            selectedActivity.zones.z4 +
                            selectedActivity.zones.z5}{' '}
                          min
                        </span>
                      </div>

                      {(
                        [
                          [bi('Z1 Recovery', 'Z1 Regeneracija'), selectedActivity.zones.z1, 'bg-slate-400'],
                          [bi('Z2 Aerobic', 'Z2 Aerobno'), selectedActivity.zones.z2, 'bg-emerald-500'],
                          [bi('Z3 Tempo', 'Z3 Tempo'), selectedActivity.zones.z3, 'bg-amber-500'],
                          [bi('Z4 Threshold', 'Z4 Prag'), selectedActivity.zones.z4, 'bg-accent'],
                          [bi('Z5 VO2 Max', 'Z5 VO2 Max'), selectedActivity.zones.z5, 'bg-rose-600'],
                        ] as const
                      ).map(([label, mins, barColor], zIdx) => {
                        const totalMin = Math.max(
                          selectedActivity.zones.z1 +
                            selectedActivity.zones.z2 +
                            selectedActivity.zones.z3 +
                            selectedActivity.zones.z4 +
                            selectedActivity.zones.z5,
                          1,
                        )
                        const pct = Math.round((mins / totalMin) * 100)
                        return (
                          <div
                            key={label}
                            className="grid grid-cols-12 items-center gap-2 metric-num text-xs"
                          >
                            <span className="col-span-4 text-muted">{label}</span>
                            <div className="col-span-6 h-2 rounded-full bg-subtle overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{
                                  duration: 0.4,
                                  delay: zIdx * 0.04,
                                  ease: EASE_OUT_EXPO,
                                }}
                                className={`h-full rounded-full ${barColor}`}
                              />
                            </div>
                            <span className="col-span-2 text-right">{mins}m</span>
                          </div>
                        )
                      })}
                    </div>

                    <p className="text-xs text-muted leading-relaxed pt-2 border-t border-rule">
                      {bi('Counted in ', 'Vključeno v ')}
                      <Link to="/zones" className="text-ink font-medium underline underline-offset-4 hover:text-accent">
                        {bi('Zone Training', 'Conah treninga')}
                      </Link>
                      {bi('; excluded from Running Performance totals above.', '; izključeno iz tekaških skupnih podatkov zgoraj.')}
                    </p>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* All-Sports Strava Activity Feed Card */}
      <section className="app-card overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-rule flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold tracking-[-0.02em]">
                {dataSource === 'strava'
                  ? bi('All Strava Activities', 'Vse aktivnosti Strava')
                  : bi('All Sample Activities', 'Vse vzorčne aktivnosti')}
              </h2>
              <span className="metric-num text-[11px] px-2.5 py-0.5 rounded-full bg-subtle border border-rule text-ink font-medium">
                {allActivityTotals.filteredDistanceKm.toFixed(1)} km &middot;{' '}
                {formatDuration(allActivityTotals.filteredTimeSec)}
              </span>
            </div>
            <p className="text-xs text-muted mt-0.5">
              {bi(
                'Click a row to inspect above, or open full telemetry & share studio.',
                'Kliknite vrstico za predogled zgoraj ali odprite podrobno telemetrijo in studio za deljenje.',
              )}
            </p>
          </div>

          <SlidingTabs
            options={sportFilterOptions}
            value={sportFeedFilter}
            onChange={setSportFeedFilter}
            layoutGroupId="dashboard-sport-filter"
            size="xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule bg-subtle/50 font-mono text-[11px] text-faint">
              <tr>
                <th className="py-3 pl-5 pr-4 font-medium">{bi('Activity', 'Aktivnost')}</th>
                <th className="px-4 py-3 font-medium">{bi('Sport', 'Šport')}</th>
                <th className="px-4 py-3 font-medium text-right">{bi('Distance', 'Razdalja')}</th>
                <th className="px-4 py-3 font-medium text-right">{bi('Duration', 'Trajanje')}</th>
                <th className="px-4 py-3 font-medium text-right">{bi('Pace / Speed', 'Tempo / Hitrost')}</th>
                <th className="px-4 py-3 font-medium text-right">{bi('Avg HR', 'Povp. utrip')}</th>
                <th className="px-4 py-3 font-medium text-right">{bi('Scope', 'Obseg')}</th>
                <th className="pl-4 pr-5 py-3 font-medium text-right">{bi('Actions', 'Dejanja')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {visibleActivities.map((act) => {
                const isSelected = act.id === selectedActivity?.id
                return (
                  <tr
                    key={act.id}
                    onClick={() => setSelectedActivityId(act.id)}
                    onDoubleClick={() => navigate(`/activity/${act.id}`)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-accent/[0.06]' : 'hover:bg-subtle/50'
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-4">
                      <Link
                        to={`/activity/${act.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-sm text-ink hover:text-accent transition-colors"
                      >
                        {act.name}
                      </Link>
                      <p className="metric-num text-[11px] text-faint">
                        {act.date} &middot; {act.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          act.isRun ? 'bg-accent/12 text-accent' : 'bg-subtle text-muted'
                        }`}
                      >
                        <SportIcon category={act.sportCategory} className="h-3 w-3 shrink-0" />
                        {act.sportLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-medium">
                      {act.distanceKm > 0 ? `${act.distanceKm.toFixed(1)} km` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-muted">
                      {formatDuration(act.movingTimeSec)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-semibold text-accent">
                      {formatActivityPrimaryMetric(act)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-muted">
                      {act.avgHr} bpm
                      {!act.hasHeartRate && (
                        <span className="ml-1 text-[10px] text-faint">est</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-[11px] text-faint">
                      {act.isRun ? bi('Run KPIs + Zones', 'Tek + Cone') : bi('Zones only', 'Samo Cone')}
                    </td>
                    <td className="pl-4 pr-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          transition={SPRING_SNAPPY}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setShareActivity(act)
                          }}
                          title={bi('Customize and share', 'Prilagodi in deli')}
                          aria-label={`${bi('Share', 'Deli')} ${act.name}`}
                          className="p-1.5 rounded-[7px] border border-rule bg-elevated text-muted hover:text-accent hover:border-accent/40 transition-colors cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </motion.button>
                        <Link
                          to={`/activity/${act.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] border border-rule bg-elevated text-xs font-medium text-ink hover:border-ink transition-colors"
                        >
                          {bi('Open', 'Odpri')}
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filteredActivities.length > 20 && (
          <div className="px-5 py-3.5 border-t border-rule flex items-center justify-between metric-num text-xs text-muted">
            <span>
              {bi(
                `Showing ${visibleActivities.length} of ${filteredActivities.length} activities`,
                `Prikazanih ${visibleActivities.length} od ${filteredActivities.length} aktivnosti`,
              )}
            </span>
            <button
              type="button"
              onClick={() => setShowAllActivities((prev) => !prev)}
              className="text-accent hover:underline font-semibold cursor-pointer"
            >
              {showAllActivities
                ? bi('Show recent 20', 'Prikaži zadnjih 20')
                : bi(`Show all ${filteredActivities.length}`, `Prikaži vseh ${filteredActivities.length}`)}
            </button>
          </div>
        )}
      </section>

      <AnimatePresence>
        {shareActivity && (
          <ActivityShareModal
            activity={shareActivity}
            onClose={() => setShareActivity(null)}
          />
        )}
      </AnimatePresence>
    </PageShell>
  )
}
