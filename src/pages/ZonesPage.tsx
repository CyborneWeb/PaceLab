import { useMemo, useState } from 'react'
import { Flame, Gauge, HeartPulse, Layers, SlidersHorizontal } from 'lucide-react'
import { formatPace, type SportCategory } from '../data/mockRuns'
import { estimateZonesFromHr } from '../services/stravaService'
import { useAuth } from '../context/AuthContext'

interface ZoneSpec {
  id: 'z1' | 'z2' | 'z3' | 'z4' | 'z5'
  label: string
  name: string
  hrPctMin: number
  hrPctMax: number
  paceMultiplierMin: number // relative to running threshold pace
  paceMultiplierMax: number
  barClass: string
  badgeClass: string
  purpose: string
}

const ZONE_SPECS: ZoneSpec[] = [
  {
    id: 'z1',
    label: 'Z1',
    name: 'Active Recovery',
    hrPctMin: 0.55,
    hrPctMax: 0.65,
    paceMultiplierMin: 1.28,
    paceMultiplierMax: 1.4,
    barClass: 'bg-sky-400',
    badgeClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
    purpose: 'Warmups, cooldowns, recovery spins, hikes, and flushing fatigue.',
  },
  {
    id: 'z2',
    label: 'Z2',
    name: 'Aerobic Endurance',
    hrPctMin: 0.65,
    hrPctMax: 0.77,
    paceMultiplierMin: 1.14,
    paceMultiplierMax: 1.27,
    barClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    purpose: 'Builds mitochondrial density and aerobic base across runs and cross-training.',
  },
  {
    id: 'z3',
    label: 'Z3',
    name: 'Aerobic Tempo',
    hrPctMin: 0.77,
    hrPctMax: 0.85,
    paceMultiplierMin: 1.05,
    paceMultiplierMax: 1.13,
    barClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
    purpose: 'Marathon-pace stamina, steady climbs, and sustained muscular durability.',
  },
  {
    id: 'z4',
    label: 'Z4',
    name: 'Lactate Threshold',
    hrPctMin: 0.85,
    hrPctMax: 0.92,
    paceMultiplierMin: 0.97,
    paceMultiplierMax: 1.04,
    barClass: 'bg-brand-500',
    badgeClass: 'bg-brand-500/12 text-brand-600 dark:text-brand-400 border-brand-500/25',
    purpose: 'Raises sustainable cruise pace and lactate clearance ceiling.',
  },
  {
    id: 'z5',
    label: 'Z5',
    name: 'VO2 Max Speed',
    hrPctMin: 0.92,
    hrPctMax: 1.0,
    paceMultiplierMin: 0.86,
    paceMultiplierMax: 0.96,
    barClass: 'bg-rose-500',
    badgeClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
    purpose: 'Maximal aerobic power intervals and neuromuscular turnover.',
  },
]

const SPORT_DOT_COLORS: Record<SportCategory, string> = {
  Run: 'bg-brand-500',
  Ride: 'bg-sky-400',
  Swim: 'bg-cyan-400',
  Hike: 'bg-emerald-500',
  Strength: 'bg-violet-400',
  Winter: 'bg-indigo-400',
  Other: 'bg-slate-400',
}

type SportScope = 'All' | SportCategory
type ZoneTimeWindow = '30D' | '90D' | '1Y' | 'All'

const TIME_WINDOWS: Array<{ id: ZoneTimeWindow; label: string; days: number | null }> = [
  { id: '30D', label: '30 Days', days: 30 },
  { id: '90D', label: '90 Days', days: 90 },
  { id: '1Y', label: '1 Year', days: 365 },
  { id: 'All', label: 'All Synced', days: null },
]

export function ZonesPage() {
  const { activities, dataSource } = useAuth()
  const [maxHr, setMaxHr] = useState(192)
  const [thresholdPaceSec, setThresholdPaceSec] = useState(250) // 4:10 /km
  const [sportScope, setSportScope] = useState<SportScope>('All')
  const [timeWindow, setTimeWindow] = useState<ZoneTimeWindow>('90D')

  const timeFilteredActivities = useMemo(() => {
    const win = TIME_WINDOWS.find((w) => w.id === timeWindow)
    if (!win?.days) return activities
    const cutoff = Date.now() - win.days * 24 * 60 * 60 * 1000
    return activities.filter((a) => new Date(`${a.date}T12:00:00`).getTime() >= cutoff)
  }, [activities, timeWindow])

  // Available sport categories present in time-filtered activities
  const availableSports = useMemo(() => {
    const order: SportCategory[] = ['Run', 'Ride', 'Swim', 'Hike', 'Strength', 'Winter', 'Other']
    const counts = new Map<SportCategory, number>()
    for (const act of timeFilteredActivities) {
      counts.set(act.sportCategory, (counts.get(act.sportCategory) ?? 0) + 1)
    }
    return order
      .filter((cat) => (counts.get(cat) ?? 0) > 0)
      .map((cat) => ({ category: cat, count: counts.get(cat) ?? 0 }))
  }, [timeFilteredActivities])

  const scopedActivities = useMemo(() => {
    if (sportScope === 'All') return timeFilteredActivities
    return timeFilteredActivities.filter((a) => a.sportCategory === sportScope)
  }, [timeFilteredActivities, sportScope])

  const zoneAnalytics = useMemo(() => {
    const totals = { z1: 0, z2: 0, z3: 0, z4: 0, z5: 0 }
    const runTotals = { z1: 0, z2: 0, z3: 0, z4: 0, z5: 0 }
    const crossTotals = { z1: 0, z2: 0, z3: 0, z4: 0, z5: 0 }
    const minutesBySport = new Map<SportCategory, number>()

    for (const act of scopedActivities) {
      const z =
        maxHr === 192
          ? act.zones
          : estimateZonesFromHr(act.movingTimeSec / 60, act.avgHr, maxHr)

      totals.z1 += z.z1
      totals.z2 += z.z2
      totals.z3 += z.z3
      totals.z4 += z.z4
      totals.z5 += z.z5

      const targetBucket = act.isRun ? runTotals : crossTotals
      targetBucket.z1 += z.z1
      targetBucket.z2 += z.z2
      targetBucket.z3 += z.z3
      targetBucket.z4 += z.z4
      targetBucket.z5 += z.z5

      const actMins = z.z1 + z.z2 + z.z3 + z.z4 + z.z5
      minutesBySport.set(
        act.sportCategory,
        (minutesBySport.get(act.sportCategory) ?? 0) + actMins,
      )
    }

    const allMins = totals.z1 + totals.z2 + totals.z3 + totals.z4 + totals.z5
    const easyPct = Math.round(((totals.z1 + totals.z2) / Math.max(allMins, 1)) * 100)
    const hardPct = allMins > 0 ? 100 - easyPct : 0

    const sportShares = Array.from(minutesBySport.entries())
      .map(([category, minutes]) => ({
        category,
        minutes,
        pct: Math.round((minutes / Math.max(allMins, 1)) * 100),
      }))
      .sort((a, b) => b.minutes - a.minutes)

    return { totals, runTotals, crossTotals, allMins, easyPct, hardPct, sportShares }
  }, [scopedActivities, maxHr])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header + Sport Scope Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
            {dataSource === 'strava'
              ? 'Live Multi-Sport Strava Zone Telemetry'
              : 'Multi-Sport Zone Training Preview'}
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Heart Rate &amp; Pace Zones
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Accounts for <strong className="text-slate-900 dark:text-white">all sports</strong> from
            your Strava account in total aerobic &amp; anaerobic HR zone load, while pace targets
            stay calibrated for running.
          </p>
        </div>

        {/* Time Window & Sport Scope Switchers */}
        <div className="flex flex-col sm:items-end gap-2">
          <div className="inline-flex items-center gap-1 bg-white dark:bg-surface-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {TIME_WINDOWS.map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() => setTimeWindow(win.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  timeWindow === win.id
                    ? 'bg-slate-900 dark:bg-surface-800 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {win.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-surface-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSportScope('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sportScope === 'All'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Sports ({timeFilteredActivities.length})
            </button>
            {availableSports.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => setSportScope(category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  sportScope === category
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {category} ({count})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Calibration + Multi-Sport Polarized Summary */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-brand-500" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Athlete Zone Calibration
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              HR: All Sports &middot; Pace: Runs
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            {/* Max HR Slider */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-850 border border-slate-200/70 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="max-hr-slider"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <HeartPulse className="h-4 w-4 text-rose-500" />
                  Max Heart Rate
                </label>
                <span className="text-lg font-bold metric-num text-slate-900 dark:text-white">
                  {maxHr} <span className="text-xs font-normal text-slate-500">bpm</span>
                </span>
              </div>
              <input
                id="max-hr-slider"
                type="range"
                min={165}
                max={210}
                value={maxHr}
                onChange={(e) => setMaxHr(Number(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
                <span>165 bpm</span>
                <span>210 bpm</span>
              </div>
            </div>

            {/* Threshold Pace Slider */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-850 border border-slate-200/70 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="threshold-pace-slider"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <Gauge className="h-4 w-4 text-brand-500" />
                  Run Threshold Pace
                </label>
                <span className="text-lg font-bold metric-num text-slate-900 dark:text-white">
                  {formatPace(thresholdPaceSec)}{' '}
                  <span className="text-xs font-normal text-slate-500">/km</span>
                </span>
              </div>
              <input
                id="threshold-pace-slider"
                type="range"
                min={205}
                max={360}
                value={thresholdPaceSec}
                onChange={(e) => setThresholdPaceSec(Number(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
                <span>3:25 /km</span>
                <span>6:00 /km</span>
              </div>
            </div>
          </div>

          {/* Multi-Sport Load Contribution Bar */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-brand-500" />
                Zone Load Contribution by Sport
              </span>
              <span className="font-mono text-slate-500">
                {scopedActivities.length} {scopedActivities.length === 1 ? 'activity' : 'activities'}
              </span>
            </div>

            <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-surface-850">
              {zoneAnalytics.sportShares.map((share) => (
                <div
                  key={share.category}
                  className={SPORT_DOT_COLORS[share.category]}
                  style={{ width: `${share.pct}%` }}
                  title={`${share.category}: ${share.minutes} min (${share.pct}%)`}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {zoneAnalytics.sportShares.map((share) => (
                <span
                  key={share.category}
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300"
                >
                  <span className={`h-2 w-2 rounded-full ${SPORT_DOT_COLORS[share.category]}`} />
                  <span className="font-medium text-slate-900 dark:text-white">
                    {share.category}
                  </span>
                  <span className="metric-num text-slate-500">
                    {share.minutes}m ({share.pct}%)
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Polarized Balance Card */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Flame className="h-5 w-5 text-brand-500" />
                Total Intensity Balance
              </h2>
              <span className="text-xs font-mono text-slate-500">
                {zoneAnalytics.allMins} min total
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {sportScope === 'All'
                ? 'Combined HR time-in-zone across running and all cross-training sports.'
                : `Filtered to ${sportScope} activities only.`}
            </p>

            {/* Stacked Distribution Bar */}
            <div className="mt-5 h-4 rounded-full overflow-hidden flex bg-slate-100 dark:bg-surface-850">
              {ZONE_SPECS.map((zone) => {
                const mins = zoneAnalytics.totals[zone.id]
                const pct = (mins / Math.max(zoneAnalytics.allMins, 1)) * 100
                return (
                  <div
                    key={zone.id}
                    className={zone.barClass}
                    style={{ width: `${pct}%` }}
                    title={`${zone.label} ${zone.name}: ${mins} min (${Math.round(pct)}%)`}
                  />
                )
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
                <p className="text-xs text-slate-500 dark:text-slate-400">Low Intensity (Z1–Z2)</p>
                <p className="text-2xl font-extrabold metric-num text-emerald-500 mt-0.5">
                  {zoneAnalytics.easyPct}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-brand-500/8 border border-brand-500/20">
                <p className="text-xs text-slate-500 dark:text-slate-400">Moderate–High (Z3–Z5)</p>
                <p className="text-2xl font-extrabold metric-num text-brand-500 mt-0.5">
                  {zoneAnalytics.hardPct}%
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Low-impact cross-training (cycling, swimming, hiking) counts directly toward your Z1–Z2
            aerobic base without adding running impact stress.
          </p>
        </div>
      </div>

      {/* 5-Zone Breakdown Cards */}
      <div className="space-y-3">
        {ZONE_SPECS.map((zone) => {
          const minHr = Math.round(maxHr * zone.hrPctMin)
          const maxZoneHr = Math.round(maxHr * zone.hrPctMax)
          const fastPace = Math.round(thresholdPaceSec * zone.paceMultiplierMin)
          const slowPace = Math.round(thresholdPaceSec * zone.paceMultiplierMax)
          const mins = zoneAnalytics.totals[zone.id]
          const runMins = zoneAnalytics.runTotals[zone.id]
          const crossMins = zoneAnalytics.crossTotals[zone.id]
          const sharePct = Math.round((mins / Math.max(zoneAnalytics.allMins, 1)) * 100)

          return (
            <div
              key={zone.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-5 grid md:grid-cols-12 gap-4 items-center"
            >
              <div className="md:col-span-4 flex items-start gap-3">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border shrink-0 ${zone.badgeClass}`}
                >
                  {zone.label}
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {zone.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {zone.purpose}
                  </p>
                </div>
              </div>

              <div className="md:col-span-2">
                <p className="text-[10px] font-mono uppercase text-slate-500">HR (All Sports)</p>
                <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                  {minHr}–{maxZoneHr} bpm
                </p>
              </div>

              <div className="md:col-span-2">
                <p className="text-[10px] font-mono uppercase text-slate-500">Run Target Pace</p>
                <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                  {formatPace(fastPace)}–{formatPace(slowPace)}
                </p>
              </div>

              <div className="md:col-span-4">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="metric-num font-semibold text-slate-900 dark:text-white">
                    {mins} min
                  </span>
                  <span className="metric-num text-slate-500">
                    {sportScope === 'All' && crossMins > 0
                      ? `${runMins}m Run · ${crossMins}m Cross`
                      : `${sharePct}% of block`}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-surface-850 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${zone.barClass}`}
                    style={{ width: `${Math.max(sharePct, mins > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
