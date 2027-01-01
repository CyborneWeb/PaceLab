import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Calendar,
  Flame,
  Gauge,
  Heart,
  Layers,
  Map as MapIcon,
  Mountain,
  TrendingUp,
} from 'lucide-react'
import {
  formatActivityPrimaryMetric,
  formatDuration,
  formatPace,
  type SportCategory,
  type WorkoutType,
} from '../data/mockRuns'
import { buildMonthlyVolumeSeries, buildWeeklyVolumeSeries } from '../services/stravaService'
import { useAuth } from '../context/AuthContext'

type ChartRange = '8W' | '12W' | '1Y'

type RunWorkoutFilter = 'All' | Exclude<WorkoutType, 'Cross-Train'>

const RUN_WORKOUT_FILTERS: RunWorkoutFilter[] = [
  'All',
  'Easy',
  'Tempo',
  'Long',
  'Intervals',
  'Race',
]

const TYPE_BADGE_STYLES: Record<WorkoutType, string> = {
  Easy: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  Tempo: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
  Long: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
  Intervals: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
  Race: 'bg-brand-500/12 text-brand-600 dark:text-brand-400 border-brand-500/25',
  'Cross-Train': 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/25',
}

const SPORT_BADGE_STYLES: Record<SportCategory, string> = {
  Run: 'bg-brand-500/12 text-brand-600 dark:text-brand-400 border-brand-500/25',
  Ride: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
  Swim: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
  Hike: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  Strength: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/25',
  Winter: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
  Other: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25',
}

export function DashboardPage() {
  const { activities, runs, weeklySeries, dataSource, isLoadingRuns } = useAuth()
  const [runFilter, setRunFilter] = useState<RunWorkoutFilter>('All')
  const [chartRange, setChartRange] = useState<ChartRange>('8W')
  const [sportFeedFilter, setSportFeedFilter] = useState<'All' | SportCategory>('All')
  const [showAllActivities, setShowAllActivities] = useState<boolean>(false)
  const [selectedActivityId, setSelectedActivityId] = useState<string>(runs[0]?.id ?? activities[0]?.id ?? '')
  const [hoveredWeek, setHoveredWeek] = useState<string | null>(null)

  const chartSeries = useMemo(() => {
    if (dataSource === 'mock' && chartRange === '8W') return weeklySeries
    if (chartRange === '8W') return buildWeeklyVolumeSeries(runs, 8)
    if (chartRange === '12W') return buildWeeklyVolumeSeries(runs, 12)
    return buildMonthlyVolumeSeries(runs, 12)
  }, [dataSource, chartRange, weeklySeries, runs])

  // Strictly RUN activities for running performance KPIs
  const filteredRuns = useMemo(() => {
    if (runFilter === 'All') return runs
    return runs.filter((r) => r.type === runFilter)
  }, [runs, runFilter])

  // ALL sports for the Strava activity log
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

  // Running-only KPI totals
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
              {dataSource === 'strava'
                ? isLoadingRuns
                  ? 'Syncing Live Strava Activities...'
                  : 'Live Strava Telemetry'
                : 'Analytics Preview'}
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              Performance KPIs: Runs Only
            </span>
          </div>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Run Performance Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Running mileage, pace, and efficiency stay strictly <strong className="text-slate-900 dark:text-white">run-only</strong>, while all{' '}
            <strong className="text-slate-900 dark:text-white">{activities.length}</strong> multi-sport
            Strava activities appear below and count toward{' '}
            <Link to="/zones" className="text-brand-500 hover:underline font-medium">
              Zone Training
            </Link>
            .
          </p>
        </div>

        {/* Run Workout Type Filter */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-surface-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
          {RUN_WORKOUT_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setRunFilter(filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                runFilter === filter
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {filter === 'All' ? 'All Runs' : filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row — Strictly Running Performance */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Running Volume</span>
            <Activity className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {runTotals.distance.toFixed(1)}
            <span className="text-sm font-normal text-slate-500 ml-1">km</span>
          </p>
          <p className="mt-1 text-xs text-emerald-500 font-medium">
            {filteredRuns.length} runs &middot; {formatDuration(runTotals.timeSec)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Weighted Run Pace</span>
            <Gauge className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {formatPace(runTotals.weightedPace)}
            <span className="text-sm font-normal text-slate-500 ml-1">/km</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Excludes cycling, swim &amp; gym
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Average Run HR</span>
            <Heart className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {runTotals.avgHr || '--'}
            <span className="text-sm font-normal text-slate-500 ml-1">bpm</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Run Efficiency:{' '}
            <span className="metric-num font-semibold text-slate-700 dark:text-slate-200">
              {runTotals.avgEfficiency > 0 ? runTotals.avgEfficiency.toFixed(2) : '--'}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Run Elevation Gain</span>
            <Mountain className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {runTotals.elevation}
            <span className="text-sm font-normal text-slate-500 ml-1">m</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            +{crossTrainCount} cross-train sessions in Zones
          </p>
        </div>
      </div>

      {/* Main Grid: 8-Week Run Trend + Activity Inspector */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* 8-Week Running Volume Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-brand-500" />
                {chartRange === '1Y'
                  ? '12-Month Running Mileage & Pace'
                  : `${chartRange === '12W' ? '12' : '8'}-Week Running Mileage & Pace`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Strictly running volume. Hover a bar to inspect distance, run pace, and aerobic
                share.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-50 dark:bg-surface-850 text-[11px] font-mono">
                {(['8W', '12W', '1Y'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setChartRange(r)
                      setHoveredWeek(null)
                    }}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                      chartRange === r
                        ? 'bg-brand-500 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <span className="hidden sm:inline text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-surface-850 text-slate-600 dark:text-slate-300">
                Peak: {maxWeeklyKm.toFixed(1)} km
              </span>
            </div>
          </div>

          <div
            className="grid gap-1.5 sm:gap-2.5 items-end h-52 pt-4"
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
                    className={`text-[11px] metric-num mb-1.5 transition-opacity ${
                      isHovered || isLatest
                        ? 'opacity-100 text-brand-500 font-semibold'
                        : 'opacity-70 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {week.distanceKm.toFixed(0)}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      style={{ height: `${Math.max(heightPct, week.distanceKm > 0 ? 6 : 2)}%` }}
                      className={`w-full rounded-t-lg transition-all ${
                        isLatest
                          ? 'bg-gradient-to-t from-brand-600 to-brand-400 shadow-lg shadow-brand-500/20'
                          : isHovered
                            ? 'bg-brand-500/80'
                            : 'bg-slate-200 dark:bg-surface-800 group-hover:bg-brand-500/60'
                      }`}
                    />
                  </div>
                  <span className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                    {week.weekLabel}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Active Hover Summary Bar */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            {(() => {
              const active =
                chartSeries.find((w) => w.weekLabel === hoveredWeek) ??
                chartSeries[chartSeries.length - 1]
              return (
                <>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {active.weekLabel} Run Snapshot
                  </span>
                  <div className="flex flex-wrap gap-4 text-slate-600 dark:text-slate-400">
                    <span>
                      Run Distance:{' '}
                      <strong className="metric-num text-slate-900 dark:text-white">
                        {active.distanceKm} km
                      </strong>
                    </span>
                    <span>
                      Run Pace:{' '}
                      <strong className="metric-num text-slate-900 dark:text-white">
                        {formatPace(active.avgPaceSec)} /km
                      </strong>
                    </span>
                    <span>
                      Aerobic Z1–Z2:{' '}
                      <strong className="metric-num text-emerald-500">
                        {active.aerobicSharePct}%
                      </strong>
                    </span>
                  </div>
                </>
              )
            })()}
          </div>
        </div>

        {/* Selected Activity Inspector (Run Splits OR Cross-Training Zone Contribution) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between">
          {selectedActivity && (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono border ${SPORT_BADGE_STYLES[selectedActivity.sportCategory]}`}
                    >
                      {selectedActivity.sportLabel}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono border ${TYPE_BADGE_STYLES[selectedActivity.type]}`}
                    >
                      {selectedActivity.type}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                    {selectedActivity.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {selectedActivity.date} &middot; {selectedActivity.location}
                  </p>
                </div>

                {selectedActivity.isRun ? (
                  <Link
                    to="/map-art"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 hover:text-brand-400 shrink-0"
                  >
                    <MapIcon className="h-3.5 w-3.5" />
                    Route Art
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <Link
                    to="/zones"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 hover:text-brand-400 shrink-0"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Zones
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {selectedActivity.isRun ? (
                <>
                  {/* Run Telemetry Stats */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                      <p className="text-[10px] uppercase font-mono text-slate-500">Cadence</p>
                      <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                        {selectedActivity.cadenceSpm} spm
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                      <p className="text-[10px] uppercase font-mono text-slate-500">Max HR</p>
                      <p className="text-sm font-bold metric-num text-rose-500 mt-0.5">
                        {selectedActivity.maxHr} bpm
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                      <p className="text-[10px] uppercase font-mono text-slate-500">Efficiency</p>
                      <p className="text-sm font-bold metric-num text-emerald-500 mt-0.5">
                        {selectedActivity.aerobicEfficiency.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Per-KM Splits Visualization */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                      <span className="font-medium">Opening Splits (Pace &amp; HR)</span>
                      <span className="font-mono">Fastest: {formatPace(fastestSplit)}/km</span>
                    </div>
                    <div className="space-y-2">
                      {selectedActivity.splits.map((split) => {
                        const range = Math.max(slowestSplit - fastestSplit, 12)
                        const speedPct = Math.max(
                          28,
                          Math.min(
                            100,
                            Math.round(100 - ((split.paceSec - fastestSplit) / range) * 60),
                          ),
                        )
                        return (
                          <div key={split.km} className="grid grid-cols-12 items-center gap-2 text-xs">
                            <span className="col-span-2 font-mono text-slate-500">
                              KM {split.km}
                            </span>
                            <div className="col-span-6 h-2.5 rounded-full bg-slate-100 dark:bg-surface-850 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-orange-400"
                                style={{ width: `${speedPct}%` }}
                              />
                            </div>
                            <span className="col-span-2 text-right metric-num font-semibold text-slate-900 dark:text-white">
                              {formatPace(split.paceSec)}
                            </span>
                            <span className="col-span-2 text-right metric-num text-slate-500">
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
                  {/* Cross-Training Activity Telemetry */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                      <p className="text-[10px] uppercase font-mono text-slate-500">Duration</p>
                      <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                        {formatDuration(selectedActivity.movingTimeSec)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                      <p className="text-[10px] uppercase font-mono text-slate-500">Avg HR</p>
                      <p className="text-sm font-bold metric-num text-rose-500 mt-0.5">
                        {selectedActivity.avgHr} bpm
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                      <p className="text-[10px] uppercase font-mono text-slate-500">Output</p>
                      <p className="text-sm font-bold metric-num text-sky-500 mt-0.5">
                        {selectedActivity.distanceKm > 0
                          ? `${selectedActivity.distanceKm.toFixed(1)} km`
                          : 'Indoor'}
                      </p>
                    </div>
                  </div>

                  {/* HR Zone Contribution Breakdown */}
                  <div className="mt-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        HR Zone Load Added
                      </span>
                      <span className="font-mono text-emerald-500">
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
                        ['Z1 Recovery', selectedActivity.zones.z1, 'bg-sky-400'],
                        ['Z2 Aerobic', selectedActivity.zones.z2, 'bg-emerald-500'],
                        ['Z3 Tempo', selectedActivity.zones.z3, 'bg-amber-400'],
                        ['Z4 Threshold', selectedActivity.zones.z4, 'bg-brand-500'],
                        ['Z5 VO2 Max', selectedActivity.zones.z5, 'bg-rose-500'],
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
                        <div key={label} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-4 text-slate-500 dark:text-slate-400">
                            {label}
                          </span>
                          <div className="col-span-6 h-2 rounded-full bg-slate-100 dark:bg-surface-850 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="col-span-2 text-right metric-num text-slate-700 dark:text-slate-200">
                            {mins}m
                          </span>
                        </div>
                      )
                    })}

                    <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-surface-850 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-900 dark:text-white">Multi-Sport Rule:</strong>{' '}
                      This {selectedActivity.sportLabel.toLowerCase()} counts toward your{' '}
                      <Link to="/zones" className="text-brand-500 hover:underline font-medium">
                        Zone Training
                      </Link>{' '}
                      load while keeping Running Performance KPIs above strictly run-only.
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* All-Sports Strava Activity Feed */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-500" />
              {dataSource === 'strava'
                ? 'All Strava Activities (Multi-Sport)'
                : 'All Sample Activities (Multi-Sport)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              All sports count toward Zone Training &middot; click any row to inspect splits or zone
              load.
            </p>
          </div>

          {/* Sport Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSportFeedFilter('All')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                sportFeedFilter === 'All'
                  ? 'border-brand-500 bg-brand-500/12 text-brand-600 dark:text-brand-400'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-700'
              }`}
            >
              All ({activities.length})
            </button>
            {availableSports.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => setSportFeedFilter(category)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  sportFeedFilter === category
                    ? 'border-brand-500 bg-brand-500/12 text-brand-600 dark:text-brand-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-700'
                }`}
              >
                {category} ({count})
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-surface-850/70 text-xs font-mono uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Activity</th>
                <th className="px-4 py-3 font-medium">Sport</th>
                <th className="px-4 py-3 font-medium text-right">Distance</th>
                <th className="px-4 py-3 font-medium text-right">Duration</th>
                <th className="px-4 py-3 font-medium text-right">Pace / Speed</th>
                <th className="px-4 py-3 font-medium text-right">Avg HR</th>
                <th className="px-6 py-3 font-medium text-right">Tracking Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {visibleActivities.map((act) => {
                const isSelected = act.id === selectedActivity?.id
                return (
                  <tr
                    key={act.id}
                    onClick={() => setSelectedActivityId(act.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-brand-500/8 dark:bg-brand-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-surface-850/50'
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{act.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {act.date} &middot; {act.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono border ${SPORT_BADGE_STYLES[act.sportCategory]}`}
                      >
                        {act.sportLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-semibold text-slate-900 dark:text-white">
                      {act.distanceKm > 0 ? `${act.distanceKm.toFixed(1)} km` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-slate-600 dark:text-slate-300">
                      {formatDuration(act.movingTimeSec)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-semibold text-brand-600 dark:text-brand-400">
                      {formatActivityPrimaryMetric(act)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-slate-600 dark:text-slate-300">
                      {act.avgHr} bpm
                      {!act.hasHeartRate && (
                        <span className="ml-1 text-[10px] text-slate-400">est</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {act.isRun ? 'Run KPIs + Zones' : 'Zones Only'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {filteredActivities.length > 20 && (
          <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing {visibleActivities.length} of {filteredActivities.length} activities
            </span>
            <button
              type="button"
              onClick={() => setShowAllActivities((prev) => !prev)}
              className="font-semibold text-brand-500 hover:text-brand-400 cursor-pointer"
            >
              {showAllActivities ? 'Show Recent 20' : `Show All ${filteredActivities.length}`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
