import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Calendar,
  Gauge,
  Heart,
  Map,
  Mountain,
  TrendingUp,
} from 'lucide-react'
import {
  formatDuration,
  formatPace,
  type WorkoutType,
} from '../data/mockRuns'
import { useAuth } from '../context/AuthContext'

const WORKOUT_FILTERS: Array<'All' | WorkoutType> = [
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
}

export function DashboardPage() {
  const { runs, weeklySeries, dataSource, isLoadingRuns } = useAuth()
  const [selectedFilter, setSelectedFilter] = useState<'All' | WorkoutType>('All')
  const [selectedRunId, setSelectedRunId] = useState<string>(runs[0]?.id ?? '')
  const [hoveredWeek, setHoveredWeek] = useState<string | null>(null)

  const filteredRuns = useMemo(() => {
    if (selectedFilter === 'All') return runs
    return runs.filter((r) => r.type === selectedFilter)
  }, [runs, selectedFilter])

  const selectedRun =
    filteredRuns.find((r) => r.id === selectedRunId) ?? filteredRuns[0] ?? runs[0]

  const totals = useMemo(() => {
    const distance = filteredRuns.reduce((sum, r) => sum + r.distanceKm, 0)
    const timeSec = filteredRuns.reduce((sum, r) => sum + r.movingTimeSec, 0)
    const elevation = filteredRuns.reduce((sum, r) => sum + r.elevationGainM, 0)
    const avgHr = Math.round(
      filteredRuns.reduce((sum, r) => sum + r.avgHr, 0) / Math.max(filteredRuns.length, 1),
    )
    const weightedPace = distance > 0 ? Math.round(timeSec / distance) : 0
    return { distance, timeSec, elevation, avgHr, weightedPace }
  }, [filteredRuns])

  const maxWeeklyKm = Math.max(...weeklySeries.map((w) => w.distanceKm), 1)
  const fastestSplit = Math.min(...selectedRun.splits.map((s) => s.paceSec))
  const slowestSplit = Math.max(...selectedRun.splits.map((s) => s.paceSec))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
            {dataSource === 'strava'
              ? isLoadingRuns
                ? 'Syncing Live Strava Activities...'
                : 'Live Strava Analytics'
              : 'Mock Analytics Preview'}
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Run Performance Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Filter workouts, inspect rolling mileage progression, and drill into per-kilometer
            splits.
          </p>
        </div>

        {/* Workout Type Filter */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-surface-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
          {WORKOUT_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setSelectedFilter(filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedFilter === filter
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Selected Volume</span>
            <Activity className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {totals.distance.toFixed(1)}
            <span className="text-sm font-normal text-slate-500 ml-1">km</span>
          </p>
          <p className="mt-1 text-xs text-emerald-500 font-medium">
            {filteredRuns.length} logged runs &middot; {formatDuration(totals.timeSec)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Weighted Avg Pace</span>
            <Gauge className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {formatPace(totals.weightedPace)}
            <span className="text-sm font-normal text-slate-500 ml-1">/km</span>
          </p>
          <p className="mt-1 text-xs text-emerald-500 font-medium">
            -6 sec/km vs prior 4-week block
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Average Heart Rate</span>
            <Heart className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {totals.avgHr}
            <span className="text-sm font-normal text-slate-500 ml-1">bpm</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Efficiency Factor: <span className="metric-num font-semibold text-slate-700 dark:text-slate-200">1.46</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Elevation Gain</span>
            <Mountain className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold metric-num text-slate-900 dark:text-white">
            {totals.elevation}
            <span className="text-sm font-normal text-slate-500 ml-1">m</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Mixed road &amp; rolling foothill trails
          </p>
        </div>
      </div>

      {/* Main Grid: Weekly Trend + Split Inspector */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* 8-Week Volume Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-brand-500" />
                8-Week Mileage &amp; Pace Progression
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hover a bar to inspect weekly volume, run count, and aerobic share.
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-surface-850 text-slate-600 dark:text-slate-300">
              Peak: {maxWeeklyKm.toFixed(1)} km
            </span>
          </div>

          <div className="grid grid-cols-8 gap-2 sm:gap-3 items-end h-52 pt-4">
            {weeklySeries.map((week) => {
              const heightPct = Math.round((week.distanceKm / maxWeeklyKm) * 100)
              const isHovered = hoveredWeek === week.weekLabel
              const isLatest = week.weekLabel === 'W8'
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
                      style={{ height: `${heightPct}%` }}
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
                weeklySeries.find((w) => w.weekLabel === hoveredWeek) ??
                weeklySeries[weeklySeries.length - 1]
              return (
                <>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {active.weekLabel} Snapshot
                  </span>
                  <div className="flex flex-wrap gap-4 text-slate-600 dark:text-slate-400">
                    <span>
                      Distance: <strong className="metric-num text-slate-900 dark:text-white">{active.distanceKm} km</strong>
                    </span>
                    <span>
                      Avg Pace: <strong className="metric-num text-slate-900 dark:text-white">{formatPace(active.avgPaceSec)} /km</strong>
                    </span>
                    <span>
                      Aerobic Z1–Z2: <strong className="metric-num text-emerald-500">{active.aerobicSharePct}%</strong>
                    </span>
                  </div>
                </>
              )
            })()}
          </div>
        </div>

        {/* Selected Run Split Inspector */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono border ${TYPE_BADGE_STYLES[selectedRun.type]}`}
                >
                  {selectedRun.type}
                </span>
                <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {selectedRun.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {selectedRun.date} &middot; {selectedRun.location}
                </p>
              </div>
              <Link
                to={`/map-art?run=${selectedRun.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 hover:text-brand-400 shrink-0"
              >
                <Map className="h-3.5 w-3.5" />
                Map Art
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Key Split Stats */}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                <p className="text-[10px] uppercase font-mono text-slate-500">Cadence</p>
                <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                  {selectedRun.cadenceSpm} spm
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                <p className="text-[10px] uppercase font-mono text-slate-500">Max HR</p>
                <p className="text-sm font-bold metric-num text-rose-500 mt-0.5">
                  {selectedRun.maxHr} bpm
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-850">
                <p className="text-[10px] uppercase font-mono text-slate-500">Efficiency</p>
                <p className="text-sm font-bold metric-num text-emerald-500 mt-0.5">
                  {selectedRun.aerobicEfficiency.toFixed(2)}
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
                {selectedRun.splits.map((split) => {
                  const range = Math.max(slowestSplit - fastestSplit, 12)
                  // Faster pace => longer bar
                  const speedPct = Math.max(
                    28,
                    Math.min(100, Math.round(100 - ((split.paceSec - fastestSplit) / range) * 60)),
                  )
                  return (
                    <div key={split.km} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-2 font-mono text-slate-500">KM {split.km}</span>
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
          </div>
        </div>
      </div>

      {/* Recent Runs Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {dataSource === 'strava' ? 'Recent Strava Activities' : 'Recent Sample Activities'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Select a row to inspect splits
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-surface-850/70 text-xs font-mono uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Activity</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium text-right">Distance</th>
                <th className="px-4 py-3 font-medium text-right">Duration</th>
                <th className="px-4 py-3 font-medium text-right">Avg Pace</th>
                <th className="px-4 py-3 font-medium text-right">Avg HR</th>
                <th className="px-6 py-3 font-medium text-right">Elev</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredRuns.map((run) => {
                const isSelected = run.id === selectedRun.id
                return (
                  <tr
                    key={run.id}
                    onClick={() => setSelectedRunId(run.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-brand-500/8 dark:bg-brand-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-surface-850/50'
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{run.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {run.date} &middot; {run.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono border ${TYPE_BADGE_STYLES[run.type]}`}
                      >
                        {run.type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-semibold text-slate-900 dark:text-white">
                      {run.distanceKm.toFixed(1)} km
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-slate-600 dark:text-slate-300">
                      {formatDuration(run.movingTimeSec)}
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num font-semibold text-brand-600 dark:text-brand-400">
                      {formatPace(run.avgPaceSecPerKm)} /km
                    </td>
                    <td className="px-4 py-3.5 text-right metric-num text-slate-600 dark:text-slate-300">
                      {run.avgHr} bpm
                    </td>
                    <td className="px-6 py-3.5 text-right metric-num text-slate-600 dark:text-slate-300">
                      +{run.elevationGainM} m
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
