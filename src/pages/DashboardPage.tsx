import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import {
  formatActivityPrimaryMetric,
  formatDuration,
  formatPace,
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

const SPORT_TAG_STYLES: Record<SportCategory, string> = {
  Run: 'border-track-500 text-track-600 dark:text-track-400',
  Ride: 'border-[#2E6B8A] text-[#2E6B8A] dark:text-[#6CB2D1]',
  Swim: 'border-[#1E7B85] text-[#1E7B85] dark:text-[#58C4D0]',
  Hike: 'border-[#1C7C54] text-[#1C7C54] dark:text-[#4BB887]',
  Strength: 'border-[#6A4C93] text-[#6A4C93] dark:text-[#B399D4]',
  Winter: 'border-[#455A8A] text-[#455A8A] dark:text-[#8DA4D6]',
  Other: 'border-paper-300 dark:border-carbon-700 text-[#5C5A54] dark:text-[#9C9990]',
}

export function DashboardPage() {
  const { activities, runs, weeklySeries, dataSource, isLoadingRuns } = useAuth()
  const [runFilter, setRunFilter] = useState<RunWorkoutFilter>('All')
  const [chartRange, setChartRange] = useState<ChartRange>('8W')
  const [sportFeedFilter, setSportFeedFilter] = useState<'All' | SportCategory>('All')
  const [showAllActivities, setShowAllActivities] = useState<boolean>(false)
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    runs[0]?.id ?? activities[0]?.id ?? '',
  )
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <header className="pb-6 border-b border-paper-300 dark:border-carbon-800 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-track-500">
            01 //{' '}
            {dataSource === 'strava'
              ? isLoadingRuns
                ? 'Syncing Strava Archive'
                : 'Live Strava Telemetry'
              : 'Preview Telemetry'}{' '}
            &middot; Performance KPIs: Runs Only
          </p>
          <h1 className="mt-1.5 font-condensed font-extrabold uppercase text-4xl sm:text-5xl tracking-[0.01em] leading-none">
            Run Performance Ledger
          </h1>
          <p className="mt-2 text-sm text-[#5C5A54] dark:text-[#9C9990]">
            Distance, pace, and efficiency strictly track{' '}
            <strong className="text-[#141413] dark:text-[#F1EFEA] font-semibold">runs only</strong>.
            All {activities.length} multi-sport activities appear in the log below and feed{' '}
            <Link to="/zones" className="underline underline-offset-4 hover:text-track-500">
              Zone Training
            </Link>
            .
          </p>
        </div>

        {/* Run Workout Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 p-1">
          {RUN_WORKOUT_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setRunFilter(filter)}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                runFilter === filter
                  ? 'bg-[#141413] text-[#F4F2EC] dark:bg-[#F1EFEA] dark:text-[#0E0E0D] font-semibold'
                  : 'text-[#5C5A54] dark:text-[#9C9990] hover:text-[#141413] dark:hover:text-white'
              }`}
            >
              {filter === 'All' ? 'All Runs' : filter}
            </button>
          ))}
        </div>
      </header>

      {/* Unified 4-Column Run KPI Strip */}
      <section
        aria-label="Running performance totals"
        className="grid grid-cols-2 lg:grid-cols-4 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 divide-y lg:divide-y-0 divide-x divide-paper-300 dark:divide-carbon-800"
      >
        <div className="p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
            Running Volume
          </p>
          <p className="mt-2 font-condensed font-extrabold text-4xl sm:text-5xl leading-none metric-num">
            {runTotals.distance.toFixed(1)}
            <span className="text-sm font-mono font-normal text-[#6B6860] ml-1.5">km</span>
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#5C5A54] dark:text-[#9C9990]">
            {filteredRuns.length} runs &middot; {formatDuration(runTotals.timeSec)}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
            Weighted Run Pace
          </p>
          <p className="mt-2 font-condensed font-extrabold text-4xl sm:text-5xl leading-none metric-num">
            {formatPace(runTotals.weightedPace)}
            <span className="text-sm font-mono font-normal text-[#6B6860] ml-1">/km</span>
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#5C5A54] dark:text-[#9C9990]">
            Excludes rides, swim &amp; gym
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
            Average Run HR
          </p>
          <p className="mt-2 font-condensed font-extrabold text-4xl sm:text-5xl leading-none metric-num text-track-500">
            {runTotals.avgHr || '--'}
            <span className="text-sm font-mono font-normal text-[#6B6860] ml-1.5">bpm</span>
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#5C5A54] dark:text-[#9C9990]">
            Efficiency:{' '}
            <strong className="text-[#141413] dark:text-[#F1EFEA]">
              {runTotals.avgEfficiency > 0 ? runTotals.avgEfficiency.toFixed(2) : '--'}
            </strong>
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
            Run Elevation Gain
          </p>
          <p className="mt-2 font-condensed font-extrabold text-4xl sm:text-5xl leading-none metric-num">
            {runTotals.elevation}
            <span className="text-sm font-mono font-normal text-[#6B6860] ml-1">m</span>
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#5C5A54] dark:text-[#9C9990]">
            +{crossTrainCount} cross-train in Zones
          </p>
        </div>
      </section>

      {/* Main Split: Running Progression Chart + Activity Inspector */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Running Mileage Chart */}
        <div className="lg:col-span-7 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 flex flex-col justify-between">
          <div className="px-5 py-4 border-b border-paper-300 dark:border-carbon-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em]">
                {chartRange === '1Y'
                  ? '12-Month Running Mileage'
                  : `${chartRange === '12W' ? '12' : '8'}-Week Running Mileage`}
              </h2>
              <p className="font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
                Runs only &middot; Peak {maxWeeklyKm.toFixed(1)} km
              </p>
            </div>

            <div className="inline-flex border border-paper-300 dark:border-carbon-800 font-mono text-[11px]">
              {(['8W', '12W', '1Y'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setChartRange(r)
                    setHoveredWeek(null)
                  }}
                  className={`px-2.5 py-1 cursor-pointer transition-colors ${
                    chartRange === r
                      ? 'bg-track-500 text-white font-semibold'
                      : 'text-[#5C5A54] dark:text-[#9C9990] hover:text-[#141413] dark:hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5">
            <div className="relative h-52">
              {/* Subtle Drafting Reference Lines */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
                {[0, 1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="border-t border-dashed border-paper-300/70 dark:border-carbon-800"
                  />
                ))}
              </div>

              <div
                className="relative z-10 grid gap-1.5 sm:gap-2.5 items-end h-full"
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
                        className={`text-[10px] metric-num mb-1 ${
                          isHovered || isLatest
                            ? 'text-track-500 font-semibold'
                            : 'text-[#6B6860] dark:text-[#8E8B82]'
                        }`}
                      >
                        {week.distanceKm.toFixed(0)}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          style={{ height: `${Math.max(heightPct, week.distanceKm > 0 ? 5 : 2)}%` }}
                          className={`w-full transition-colors ${
                            isLatest
                              ? 'bg-track-500'
                              : isHovered
                                ? 'bg-[#141413] dark:bg-[#F1EFEA]'
                                : 'bg-[#141413]/22 dark:bg-[#F1EFEA]/22 group-hover:bg-[#141413]/55 dark:group-hover:bg-[#F1EFEA]/55'
                          }`}
                        />
                      </div>
                      <span className="mt-2 text-[10px] font-mono uppercase text-[#6B6860] dark:text-[#8E8B82]">
                        {week.weekLabel}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Active Snapshot Bar */}
          <div className="px-5 py-3 border-t border-paper-300 dark:border-carbon-800 bg-paper-100/60 dark:bg-carbon-950/60 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px]">
            {(() => {
              const active =
                chartSeries.find((w) => w.weekLabel === hoveredWeek) ??
                chartSeries[chartSeries.length - 1]
              return (
                <>
                  <span className="uppercase font-semibold">{active.weekLabel} Snapshot</span>
                  <div className="flex flex-wrap gap-5 text-[#5C5A54] dark:text-[#9C9990]">
                    <span>
                      DIST{' '}
                      <strong className="text-[#141413] dark:text-[#F1EFEA]">
                        {active.distanceKm} km
                      </strong>
                    </span>
                    <span>
                      PACE{' '}
                      <strong className="text-[#141413] dark:text-[#F1EFEA]">
                        {formatPace(active.avgPaceSec)} /km
                      </strong>
                    </span>
                    <span>
                      Z1–Z2{' '}
                      <strong className="text-[#1C7C54]">{active.aerobicSharePct}%</strong>
                    </span>
                  </div>
                </>
              )
            })()}
          </div>
        </div>

        {/* Selected Activity Inspector */}
        <div className="lg:col-span-5 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 flex flex-col justify-between">
          {selectedActivity && (
            <>
              <div className="px-5 py-4 border-b border-paper-300 dark:border-carbon-800 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em]">
                    <span
                      className={`px-1.5 py-0.5 border ${SPORT_TAG_STYLES[selectedActivity.sportCategory]}`}
                    >
                      {selectedActivity.sportLabel}
                    </span>
                    <span className="text-[#6B6860] dark:text-[#8E8B82]">
                      {selectedActivity.date}
                    </span>
                  </div>
                  <h2 className="mt-2 font-condensed font-bold uppercase text-2xl tracking-[0.01em] truncate">
                    {selectedActivity.name}
                  </h2>
                  <p className="text-xs text-[#6B6860] dark:text-[#8E8B82] truncate">
                    {selectedActivity.location}
                  </p>
                </div>

                <Link
                  to={selectedActivity.isRun ? '/map-art' : '/zones'}
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.08em] text-track-500 hover:underline shrink-0"
                >
                  {selectedActivity.isRun ? 'Route Art' : 'Zones'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {selectedActivity.isRun ? (
                <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                  <div className="grid grid-cols-3 border border-paper-300 dark:border-carbon-800 divide-x divide-paper-300 dark:divide-carbon-800">
                    <div className="p-3">
                      <p className="font-mono text-[10px] uppercase text-[#6B6860]">Cadence</p>
                      <p className="mt-1 metric-num text-base font-semibold">
                        {selectedActivity.cadenceSpm}{' '}
                        <span className="text-[10px] text-[#6B6860]">spm</span>
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="font-mono text-[10px] uppercase text-[#6B6860]">Max HR</p>
                      <p className="mt-1 metric-num text-base font-semibold text-track-500">
                        {selectedActivity.maxHr}{' '}
                        <span className="text-[10px] text-[#6B6860]">bpm</span>
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="font-mono text-[10px] uppercase text-[#6B6860]">Efficiency</p>
                      <p className="mt-1 metric-num text-base font-semibold text-[#1C7C54]">
                        {selectedActivity.aerobicEfficiency.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860] dark:text-[#8E8B82] mb-2.5">
                      <span>Opening Splits</span>
                      <span>Fastest {formatPace(fastestSplit)} /km</span>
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
                          <div
                            key={split.km}
                            className="grid grid-cols-12 items-center gap-2 font-mono text-xs"
                          >
                            <span className="col-span-2 text-[11px] text-[#6B6860]">
                              KM {String(split.km).padStart(2, '0')}
                            </span>
                            <div className="col-span-6 h-2 bg-paper-200 dark:bg-carbon-800">
                              <div
                                className="h-full bg-track-500"
                                style={{ width: `${speedPct}%` }}
                              />
                            </div>
                            <span className="col-span-2 text-right font-semibold">
                              {formatPace(split.paceSec)}
                            </span>
                            <span className="col-span-2 text-right text-[#6B6860]">
                              {split.avgHr}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                  <div className="grid grid-cols-3 border border-paper-300 dark:border-carbon-800 divide-x divide-paper-300 dark:divide-carbon-800">
                    <div className="p-3">
                      <p className="font-mono text-[10px] uppercase text-[#6B6860]">Duration</p>
                      <p className="mt-1 metric-num text-sm font-semibold">
                        {formatDuration(selectedActivity.movingTimeSec)}
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="font-mono text-[10px] uppercase text-[#6B6860]">Avg HR</p>
                      <p className="mt-1 metric-num text-sm font-semibold text-track-500">
                        {selectedActivity.avgHr} bpm
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="font-mono text-[10px] uppercase text-[#6B6860]">Distance</p>
                      <p className="mt-1 metric-num text-sm font-semibold">
                        {selectedActivity.distanceKm > 0
                          ? `${selectedActivity.distanceKm.toFixed(1)} km`
                          : 'Indoor'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860]">
                      <span>HR Zone Load Added</span>
                      <span className="text-[#1C7C54]">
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
                        ['Z1 Recovery', selectedActivity.zones.z1, 'bg-[#4B83A6]'],
                        ['Z2 Aerobic', selectedActivity.zones.z2, 'bg-[#1C7C54]'],
                        ['Z3 Tempo', selectedActivity.zones.z3, 'bg-[#D49B27]'],
                        ['Z4 Threshold', selectedActivity.zones.z4, 'bg-track-500'],
                        ['Z5 VO2 Max', selectedActivity.zones.z5, 'bg-[#8E1B28]'],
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
                          className="grid grid-cols-12 items-center gap-2 font-mono text-xs"
                        >
                          <span className="col-span-4 text-[11px] text-[#6B6860]">{label}</span>
                          <div className="col-span-6 h-2 bg-paper-200 dark:bg-carbon-800">
                            <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="col-span-2 text-right">{mins}m</span>
                        </div>
                      )
                    })}
                  </div>

                  <p className="border-t border-paper-300 dark:border-carbon-800 pt-3 text-xs text-[#5C5A54] dark:text-[#9C9990]">
                    Counted toward total{' '}
                    <Link to="/zones" className="underline hover:text-track-500">
                      Zone Training
                    </Link>{' '}
                    load; excluded from Running Performance KPIs above.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* All-Sports Strava Activity Ledger Table */}
      <section className="border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900">
        <div className="px-5 py-4 border-b border-paper-300 dark:border-carbon-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em]">
              {dataSource === 'strava'
                ? 'All Strava Activities'
                : 'All Sample Activities (Multi-Sport)'}
            </h2>
            <p className="font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
              Select any row to inspect splits or cross-training zone contribution
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setSportFeedFilter('All')}
              className={`px-2.5 py-1 border transition-colors cursor-pointer ${
                sportFeedFilter === 'All'
                  ? 'border-[#141413] bg-[#141413] text-[#F4F2EC] dark:border-[#F1EFEA] dark:bg-[#F1EFEA] dark:text-[#0E0E0D]'
                  : 'border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white'
              }`}
            >
              ALL ({activities.length})
            </button>
            {availableSports.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => setSportFeedFilter(category)}
                className={`px-2.5 py-1 border uppercase transition-colors cursor-pointer ${
                  sportFeedFilter === category
                    ? 'border-[#141413] bg-[#141413] text-[#F4F2EC] dark:border-[#F1EFEA] dark:bg-[#F1EFEA] dark:text-[#0E0E0D]'
                    : 'border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white'
                }`}
              >
                {category} ({count})
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-paper-300 dark:border-carbon-800 bg-paper-100/70 dark:bg-carbon-950/60 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
              <tr>
                <th className="px-5 py-3 font-medium">Activity</th>
                <th className="px-4 py-3 font-medium">Sport</th>
                <th className="px-4 py-3 font-medium text-right">Distance</th>
                <th className="px-4 py-3 font-medium text-right">Duration</th>
                <th className="px-4 py-3 font-medium text-right">Pace / Speed</th>
                <th className="px-4 py-3 font-medium text-right">Avg HR</th>
                <th className="px-5 py-3 font-medium text-right">Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-200 dark:divide-carbon-800">
              {visibleActivities.map((act) => {
                const isSelected = act.id === selectedActivity?.id
                return (
                  <tr
                    key={act.id}
                    onClick={() => setSelectedActivityId(act.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-track-500/8 dark:bg-track-500/12'
                        : 'hover:bg-paper-100/80 dark:hover:bg-carbon-850/60'
                    }`}
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-sm">{act.name}</p>
                      <p className="font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
                        {act.date} &middot; {act.location}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-1.5 py-0.5 border font-mono text-[10px] uppercase tracking-[0.06em] ${SPORT_TAG_STYLES[act.sportCategory]}`}
                      >
                        {act.sportLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right metric-num font-medium">
                      {act.distanceKm > 0 ? `${act.distanceKm.toFixed(1)} km` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right metric-num text-[#5C5A54] dark:text-[#9C9990]">
                      {formatDuration(act.movingTimeSec)}
                    </td>
                    <td className="px-4 py-3 text-right metric-num font-semibold text-track-600 dark:text-track-400">
                      {formatActivityPrimaryMetric(act)}
                    </td>
                    <td className="px-4 py-3 text-right metric-num text-[#5C5A54] dark:text-[#9C9990]">
                      {act.avgHr} bpm
                      {!act.hasHeartRate && (
                        <span className="ml-1 text-[10px] opacity-60">est</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
                      {act.isRun ? 'Run KPIs + Zones' : 'Zones Only'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filteredActivities.length > 20 && (
          <div className="px-5 py-3 border-t border-paper-300 dark:border-carbon-800 flex items-center justify-between font-mono text-xs text-[#6B6860] dark:text-[#8E8B82]">
            <span>
              Showing {visibleActivities.length} of {filteredActivities.length} activities
            </span>
            <button
              type="button"
              onClick={() => setShowAllActivities((prev) => !prev)}
              className="uppercase tracking-[0.08em] text-track-500 hover:underline font-semibold cursor-pointer"
            >
              {showAllActivities ? 'Show Recent 20' : `Show All ${filteredActivities.length}`}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
