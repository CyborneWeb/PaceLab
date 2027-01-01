import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Share2 } from 'lucide-react'
import { ActivityShareModal } from '../components/ActivityShareModal'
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

type RunWorkoutFilter = 'All' | Exclude<WorkoutType, 'Cross-Train'>
type ChartRange = '8W' | '12W' | '1Y'

const RUN_WORKOUT_FILTERS: RunWorkoutFilter[] = [
  'All',
  'Easy',
  'Tempo',
  'Long',
  'Intervals',
  'Race',
]

export function DashboardPage() {
  const navigate = useNavigate()
  const { activities, runs, weeklySeries, dataSource, isLoadingRuns } = useAuth()
  const [runFilter, setRunFilter] = useState<RunWorkoutFilter>('All')
  const [chartRange, setChartRange] = useState<ChartRange>('8W')
  const [sportFeedFilter, setSportFeedFilter] = useState<'All' | SportCategory>('All')
  const [showAllActivities, setShowAllActivities] = useState<boolean>(false)
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    runs[0]?.id ?? activities[0]?.id ?? '',
  )
  const [shareActivity, setShareActivity] = useState<ActivityItem | null>(null)
  const [hoveredWeek, setHoveredWeek] = useState<string | null>(null)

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

  const crossTrainCount = activities.length - runs.length
  const maxWeeklyKm = Math.max(...chartSeries.map((w) => w.distanceKm), 1)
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
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-12">
      {/* Header */}
      <header className="pb-8 border-b border-rule flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5">
          <h1 className="font-editorial font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[0.98] tracking-[-0.03em]">
            Run Performance Ledger
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-2xl leading-[1.65]">
            {dataSource === 'strava'
              ? isLoadingRuns
                ? 'Syncing Strava archive. '
                : 'Synced from Strava. '
              : 'Showing sample data. '}
            Volume, pace, and efficiency strictly track{' '}
            <strong className="font-medium text-ink">runs only</strong>; all {activities.length}{' '}
            multi-sport entries remain below and count toward{' '}
            <Link
              to="/zones"
              className="text-ink underline underline-offset-4 hover:text-accent transition-colors duration-150"
            >
              Zone Load
            </Link>
            .
          </p>
        </div>

        {/* Run Workout Filter Strip */}
        <div className="flex flex-wrap items-center border border-rule divide-x divide-rule">
          {RUN_WORKOUT_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setRunFilter(filter)}
              className={`px-3.5 py-2 text-xs font-mono transition-colors duration-150 cursor-pointer ${
                runFilter === filter
                  ? 'bg-ink text-surface font-medium'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {filter === 'All' ? 'All Runs' : filter}
            </button>
          ))}
        </div>
      </header>

      {/* Frameless 4-Column Typographic KPI Strip */}
      <section
        aria-label="Running performance totals"
        className="grid grid-cols-2 lg:grid-cols-4 border-b border-rule pb-10 gap-y-8 lg:divide-x divide-rule"
      >
        <div className="lg:pr-8">
          <p className="text-xs text-faint">Running volume</p>
          <p className="mt-2 font-editorial text-4xl sm:text-5xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">{runTotals.distance.toFixed(1)}</span>
            <span className="text-sm font-mono text-faint ml-1.5">km</span>
          </p>
          <p className="mt-2.5 metric-num text-xs text-muted">
            {filteredRuns.length} runs &middot; {formatDuration(runTotals.timeSec)}
          </p>
        </div>

        <div className="pl-6 lg:px-8">
          <p className="text-xs text-faint">Weighted run pace</p>
          <p className="mt-2 font-editorial text-4xl sm:text-5xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">{formatPace(runTotals.weightedPace)}</span>
            <span className="text-sm font-mono text-faint ml-1">/km</span>
          </p>
          <p className="mt-2.5 text-xs text-muted">Excludes rides, swim &amp; gym</p>
        </div>

        <div className="lg:px-8">
          <p className="text-xs text-faint">Average run heart rate</p>
          <p className="mt-2 font-editorial text-4xl sm:text-5xl tracking-[-0.03em] leading-none text-accent">
            <span className="metric-num font-normal">{runTotals.avgHr || '--'}</span>
            <span className="text-sm font-mono text-faint ml-1.5">bpm</span>
          </p>
          <p className="mt-2.5 metric-num text-xs text-muted">
            Efficiency{' '}
            <span className="text-ink font-medium">
              {runTotals.avgEfficiency > 0 ? runTotals.avgEfficiency.toFixed(2) : '--'}
            </span>
          </p>
        </div>

        <div className="pl-6 lg:pl-8">
          <p className="text-xs text-faint">Run elevation gain</p>
          <p className="mt-2 font-editorial text-4xl sm:text-5xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">{runTotals.elevation}</span>
            <span className="text-sm font-mono text-faint ml-1">m</span>
          </p>
          <p className="mt-2.5 metric-num text-xs text-muted">
            +{crossTrainCount} cross-train in Zones
          </p>
        </div>
      </section>

      {/* Main Split: Running Progression Chart + Selected Activity Inspector */}
      <section className="grid lg:grid-cols-12 border-b border-rule pb-12 gap-10 lg:gap-0">
        {/* Running Mileage Chart */}
        <div className="lg:col-span-7 lg:pr-10 lg:border-r border-rule flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-rule">
            <div>
              <h2 className="font-editorial text-2xl sm:text-[28px] tracking-[-0.025em] leading-tight">
                {chartRange === '1Y'
                  ? '12-month running mileage'
                  : `${chartRange === '12W' ? '12' : '8'}-week running mileage`}
              </h2>
              <p className="mt-1 metric-num text-xs text-faint">
                Runs only &middot; Peak {maxWeeklyKm.toFixed(1)} km
              </p>
            </div>

            <div className="inline-flex border border-rule divide-x divide-rule font-mono text-xs">
              {(['8W', '12W', '1Y'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setChartRange(r)
                    setHoveredWeek(null)
                  }}
                  className={`px-3 py-1.5 cursor-pointer transition-colors duration-150 ${
                    chartRange === r
                      ? 'bg-accent text-surface font-medium'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <div className="relative h-56">
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="border-t border-rule/70" />
                ))}
              </div>

              <div
                className="relative z-10 grid gap-2 sm:gap-3 items-end h-full"
                style={{ gridTemplateColumns: `repeat(${chartSeries.length}, minmax(0, 1fr))` }}
              >
                {chartSeries.map((week, idx) => {
                  const heightPct = Math.round((week.distanceKm / maxWeeklyKm) * 100)
                  const isHovered = hoveredWeek === week.weekLabel
                  const isLatest = idx === chartSeries.length - 1
                  return (
                    <div
                      key={week.weekLabel}
                      onMouseEnter={() => setHoveredWeek(week.weekLabel)}
                      onMouseLeave={() => setHoveredWeek(null)}
                      className="flex flex-col items-center h-full justify-end group cursor-pointer"
                    >
                      <span
                        className={`text-[10px] metric-num mb-1.5 transition-colors duration-150 ${
                          isHovered || isLatest ? 'text-accent font-medium' : 'text-faint'
                        }`}
                      >
                        {week.distanceKm.toFixed(0)}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          style={{ height: `${Math.max(heightPct, week.distanceKm > 0 ? 4 : 1)}%` }}
                          className={`w-full transition-colors duration-150 ${
                            isLatest
                              ? 'bg-accent'
                              : isHovered
                                ? 'bg-ink'
                                : 'bg-ink/25 group-hover:bg-ink/70'
                          }`}
                        />
                      </div>
                      <span className="mt-2.5 text-[10px] metric-num text-faint">
                        {week.weekLabel}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-rule flex flex-wrap items-baseline justify-between gap-4 metric-num text-xs">
            {(() => {
              const active =
                chartSeries.find((w) => w.weekLabel === hoveredWeek) ??
                chartSeries[chartSeries.length - 1]
              return (
                <>
                  <span className="font-medium text-ink">{active.weekLabel}</span>
                  <div className="flex flex-wrap gap-6 text-muted">
                    <span>
                      Dist <strong className="text-ink font-medium">{active.distanceKm} km</strong>
                    </span>
                    <span>
                      Pace{' '}
                      <strong className="text-ink font-medium">
                        {formatPace(active.avgPaceSec)} /km
                      </strong>
                    </span>
                    <span>
                      Z1–Z2{' '}
                      <strong className="text-ink font-medium">{active.aerobicSharePct}%</strong>
                    </span>
                  </div>
                </>
              )
            })()}
          </div>
        </div>

        {/* Selected Activity Inspector */}
        <div className="lg:col-span-5 lg:pl-10 flex flex-col justify-between gap-6">
          {selectedActivity && (
            <>
              <div className="pb-4 border-b border-rule flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 metric-num text-[11px]">
                    <span
                      className={`px-1.5 py-0.5 border ${
                        selectedActivity.isRun
                          ? 'border-accent text-accent'
                          : 'border-rule text-muted'
                      }`}
                    >
                      {selectedActivity.sportLabel}
                    </span>
                    <span className="text-faint">{selectedActivity.date}</span>
                  </div>
                  <h2 className="mt-2.5 font-editorial text-2xl sm:text-[28px] tracking-[-0.025em] leading-tight truncate">
                    <Link
                      to={`/activity/${selectedActivity.id}`}
                      className="hover:text-accent transition-colors duration-150"
                    >
                      {selectedActivity.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-muted truncate">{selectedActivity.location}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShareActivity(selectedActivity)}
                    title="Customize and share activity"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rule font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                  <Link
                    to={`/activity/${selectedActivity.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-rule font-mono text-xs text-ink hover:border-accent hover:text-accent transition-colors duration-150"
                  >
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {selectedActivity.isRun ? (
                <div className="flex-1 flex flex-col justify-between gap-6">
                  <div className="grid grid-cols-3 border-b border-rule pb-5 divide-x divide-rule">
                    <div className="pr-3">
                      <p className="text-xs text-faint">Cadence</p>
                      <p className="mt-1 metric-num text-base font-medium">
                        {selectedActivity.cadenceSpm}{' '}
                        <span className="text-[11px] text-faint">spm</span>
                      </p>
                    </div>
                    <div className="px-3">
                      <p className="text-xs text-faint">Max HR</p>
                      <p className="mt-1 metric-num text-base font-medium text-accent">
                        {selectedActivity.maxHr}{' '}
                        <span className="text-[11px] text-faint">bpm</span>
                      </p>
                    </div>
                    <div className="pl-3">
                      <p className="text-xs text-faint">Efficiency</p>
                      <p className="mt-1 metric-num text-base font-medium">
                        {selectedActivity.aerobicEfficiency.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between text-xs text-faint">
                      <span>Opening kilometer splits</span>
                      <span className="metric-num">
                        Fastest {formatPace(fastestSplit)} /km
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {selectedActivity.splits.map((split) => {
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
                              {String(split.km).padStart(2, '0')} km
                            </span>
                            <div className="col-span-6 h-2 bg-ink/8">
                              <div
                                className={isFastest ? 'h-full bg-accent' : 'h-full bg-ink/75'}
                                style={{ width: `${speedPct}%` }}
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
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-between gap-6">
                  <div className="grid grid-cols-3 border-b border-rule pb-5 divide-x divide-rule">
                    <div className="pr-3">
                      <p className="text-xs text-faint">Duration</p>
                      <p className="mt-1 metric-num text-sm font-medium">
                        {formatDuration(selectedActivity.movingTimeSec)}
                      </p>
                    </div>
                    <div className="px-3">
                      <p className="text-xs text-faint">Avg HR</p>
                      <p className="mt-1 metric-num text-sm font-medium text-accent">
                        {selectedActivity.avgHr} bpm
                      </p>
                    </div>
                    <div className="pl-3">
                      <p className="text-xs text-faint">Distance</p>
                      <p className="mt-1 metric-num text-sm font-medium">
                        {selectedActivity.distanceKm > 0
                          ? `${selectedActivity.distanceKm.toFixed(1)} km`
                          : 'Indoor'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs text-faint">
                      <span>Heart-rate zone load added</span>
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
                        ['Z1 Recovery', selectedActivity.zones.z1, 'bg-ink/20'],
                        ['Z2 Aerobic', selectedActivity.zones.z2, 'bg-ink/40'],
                        ['Z3 Tempo', selectedActivity.zones.z3, 'bg-ink/65'],
                        ['Z4 Threshold', selectedActivity.zones.z4, 'bg-ink'],
                        ['Z5 VO2 Max', selectedActivity.zones.z5, 'bg-accent'],
                      ] as const
                    ).map(([label, mins, barColor]) => {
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
                          <div className="col-span-6 h-2 bg-ink/8">
                            <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="col-span-2 text-right">{mins}m</span>
                        </div>
                      )
                    })}
                  </div>

                  <p className="border-t border-rule pt-4 text-xs text-muted leading-relaxed">
                    Counted toward total{' '}
                    <Link
                      to="/zones"
                      className="text-ink underline underline-offset-4 hover:text-accent transition-colors duration-150"
                    >
                      Zone Training
                    </Link>{' '}
                    load; excluded from Running Performance totals above.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* All-Sports Strava Activity Ledger Table */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl tracking-[-0.025em]">
              {dataSource === 'strava' ? 'All Strava activities' : 'All sample activities'}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Click a row to preview above, or click any activity title or Open to view its full
              route, elevation, zones, and splits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => setSportFeedFilter('All')}
              className={`px-2.5 py-1 border transition-colors duration-150 cursor-pointer ${
                sportFeedFilter === 'All'
                  ? 'border-ink bg-ink text-surface'
                  : 'border-rule text-muted hover:border-ink hover:text-ink'
              }`}
            >
              All ({activities.length})
            </button>
            {availableSports.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => setSportFeedFilter(category)}
                className={`px-2.5 py-1 border transition-colors duration-150 cursor-pointer ${
                  sportFeedFilter === category
                    ? 'border-ink bg-ink text-surface'
                    : 'border-rule text-muted hover:border-ink hover:text-ink'
                }`}
              >
                {category} ({count})
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border-y border-rule">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule font-mono text-[11px] text-faint">
              <tr>
                <th className="py-3.5 pr-4 font-normal">Activity</th>
                <th className="px-4 py-3.5 font-normal">Sport</th>
                <th className="px-4 py-3.5 font-normal text-right">Distance</th>
                <th className="px-4 py-3.5 font-normal text-right">Duration</th>
                <th className="px-4 py-3.5 font-normal text-right">Pace / Speed</th>
                <th className="px-4 py-3.5 font-normal text-right">Avg HR</th>
                <th className="px-4 py-3.5 font-normal text-right">Ledger scope</th>
                <th className="pl-4 py-3.5 font-normal text-right">Details</th>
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
                    className={`cursor-pointer transition-colors duration-150 ${
                      isSelected ? 'bg-accent/6' : 'hover:bg-ink/[0.03]'
                    }`}
                  >
                    <td className="py-3.5 pr-4">
                      <Link
                        to={`/activity/${act.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-sm text-ink hover:text-accent hover:underline underline-offset-4 transition-colors duration-150"
                      >
                        {act.name}
                      </Link>
                      <p className="metric-num text-[11px] text-faint">
                        {act.date} &middot; {act.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block px-2 py-0.5 border font-mono text-[11px] ${
                          act.isRun ? 'border-accent text-accent' : 'border-rule text-muted'
                        }`}
                      >
                        {act.sportLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num">
                      {act.distanceKm > 0 ? `${act.distanceKm.toFixed(1)} km` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-muted">
                      {formatDuration(act.movingTimeSec)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-medium text-accent">
                      {formatActivityPrimaryMetric(act)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-muted">
                      {act.avgHr} bpm
                      {!act.hasHeartRate && (
                        <span className="ml-1 text-[10px] text-faint">est</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-xs text-faint">
                      {act.isRun ? 'Run KPIs + Zones' : 'Zones only'}
                    </td>
                    <td className="pl-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setShareActivity(act)
                          }}
                          title="Customize and share"
                          aria-label={`Share ${act.name}`}
                          className="text-muted hover:text-ink transition-colors duration-150 cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          to={`/activity/${act.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono text-xs text-ink hover:text-accent transition-colors duration-150"
                        >
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" />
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
          <div className="flex items-center justify-between metric-num text-xs text-muted pt-1">
            <span>
              Showing {visibleActivities.length} of {filteredActivities.length} activities
            </span>
            <button
              type="button"
              onClick={() => setShowAllActivities((prev) => !prev)}
              className="text-accent hover:underline underline-offset-4 font-medium cursor-pointer"
            >
              {showAllActivities ? 'Show recent 20' : `Show all ${filteredActivities.length}`}
            </button>
          </div>
        )}
      </section>

      {shareActivity && (
        <ActivityShareModal
          activity={shareActivity}
          onClose={() => setShareActivity(null)}
        />
      )}
    </div>
  )
}
