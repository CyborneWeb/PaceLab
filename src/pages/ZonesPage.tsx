import { useMemo, useState } from 'react'
import { formatPace, type SportCategory } from '../data/mockRuns'
import { estimateZonesFromHr } from '../services/stravaService'
import { useAuth } from '../context/AuthContext'

interface ZoneSpec {
  id: 'z1' | 'z2' | 'z3' | 'z4' | 'z5'
  label: string
  name: string
  hrPctMin: number
  hrPctMax: number
  paceMultiplierMin: number
  paceMultiplierMax: number
  barClass: string
  tagClass: string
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
    barClass: 'bg-ink/18',
    tagClass: 'border-rule text-muted',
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
    barClass: 'bg-ink/38',
    tagClass: 'border-ink/40 text-ink',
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
    barClass: 'bg-ink/64',
    tagClass: 'border-ink/70 text-ink',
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
    barClass: 'bg-ink',
    tagClass: 'border-ink bg-ink text-surface',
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
    barClass: 'bg-accent',
    tagClass: 'border-accent bg-accent text-surface',
    purpose: 'Maximal aerobic power intervals and neuromuscular turnover.',
  },
]

const SPORT_SWATCHES: Record<SportCategory, string> = {
  Run: 'bg-accent',
  Ride: 'bg-ink',
  Swim: 'bg-ink/70',
  Hike: 'bg-ink/50',
  Strength: 'bg-ink/35',
  Winter: 'bg-ink/24',
  Other: 'bg-ink/14',
}

type SportScope = 'All' | SportCategory
type ZoneTimeWindow = '30D' | '90D' | '1Y' | 'All'

const TIME_WINDOWS: Array<{ id: ZoneTimeWindow; label: string; days: number | null }> = [
  { id: '30D', label: '30D', days: 30 },
  { id: '90D', label: '90D', days: 90 },
  { id: '1Y', label: '1Y', days: 365 },
  { id: 'All', label: 'All', days: null },
]

export function ZonesPage() {
  const { activities, dataSource } = useAuth()
  const [maxHr, setMaxHr] = useState(192)
  const [thresholdPaceSec, setThresholdPaceSec] = useState(250)
  const [sportScope, setSportScope] = useState<SportScope>('All')
  const [timeWindow, setTimeWindow] = useState<ZoneTimeWindow>('90D')

  const timeFilteredActivities = useMemo(() => {
    const win = TIME_WINDOWS.find((w) => w.id === timeWindow)
    if (!win?.days) return activities
    const cutoff = Date.now() - win.days * 24 * 60 * 60 * 1000
    return activities.filter((a) => new Date(`${a.date}T12:00:00`).getTime() >= cutoff)
  }, [activities, timeWindow])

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
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-12">
      {/* Header + Filters */}
      <header className="pb-8 border-b border-rule flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5">
          <h1 className="font-editorial font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[0.98] tracking-[-0.03em]">
            Heart Rate &amp; Pace Zones
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-2xl leading-[1.65]">
            {dataSource === 'strava'
              ? 'Aggregating all Strava sports into your Z1–Z5 heart-rate load. '
              : 'Previewing multi-sport Z1–Z5 heart-rate load. '}
            Running pace targets remain calibrated strictly for running.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2.5 font-mono text-xs">
          <div className="inline-flex border border-rule divide-x divide-rule">
            {TIME_WINDOWS.map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() => setTimeWindow(win.id)}
                className={`px-3.5 py-1.5 cursor-pointer transition-colors duration-150 ${
                  timeWindow === win.id
                    ? 'bg-ink text-surface font-medium'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {win.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSportScope('All')}
              className={`px-2.5 py-1 border cursor-pointer transition-colors duration-150 ${
                sportScope === 'All'
                  ? 'border-accent bg-accent text-surface font-medium'
                  : 'border-rule text-muted hover:border-ink hover:text-ink'
              }`}
            >
              All ({timeFilteredActivities.length})
            </button>
            {availableSports.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => setSportScope(category)}
                className={`px-2.5 py-1 border cursor-pointer transition-colors duration-150 ${
                  sportScope === category
                    ? 'border-accent bg-accent text-surface font-medium'
                    : 'border-rule text-muted hover:border-ink hover:text-ink'
                }`}
              >
                {category} ({count})
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Calibration & Intensity Balance Split */}
      <section className="grid lg:grid-cols-12 border-b border-rule pb-12 gap-10 lg:gap-0">
        {/* Left: Physiology Calibration + Sport Load */}
        <div className="lg:col-span-7 lg:pr-10 lg:border-r border-rule space-y-8">
          <div className="flex items-baseline justify-between pb-4 border-b border-rule">
            <h2 className="font-editorial text-2xl sm:text-[28px] tracking-[-0.025em]">
              Physiology calibration
            </h2>
            <span className="metric-num text-xs text-faint">
              HR: All sports &middot; Pace: Runs
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-8">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor="max-hr-slider" className="text-xs text-muted">
                  Max heart rate
                </label>
                <span className="metric-num text-2xl font-medium">
                  {maxHr}
                  <span className="text-xs text-faint ml-1">bpm</span>
                </span>
              </div>
              <input
                id="max-hr-slider"
                type="range"
                min={165}
                max={210}
                value={maxHr}
                onChange={(e) => setMaxHr(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between metric-num text-[10px] text-faint">
                <span>165 bpm</span>
                <span>210 bpm</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor="threshold-pace-slider" className="text-xs text-muted">
                  Run threshold pace
                </label>
                <span className="metric-num text-2xl font-medium">
                  {formatPace(thresholdPaceSec)}
                  <span className="text-xs text-faint ml-1">/km</span>
                </span>
              </div>
              <input
                id="threshold-pace-slider"
                type="range"
                min={205}
                max={360}
                value={thresholdPaceSec}
                onChange={(e) => setThresholdPaceSec(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between metric-num text-[10px] text-faint">
                <span>3:25 /km</span>
                <span>6:00 /km</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-rule space-y-3">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-muted">Zone load by sport</span>
              <span className="metric-num text-faint">
                {scopedActivities.length}{' '}
                {scopedActivities.length === 1 ? 'activity' : 'activities'}
              </span>
            </div>

            <div className="h-2.5 w-full flex bg-ink/8">
              {zoneAnalytics.sportShares.map((share) => (
                <div
                  key={share.category}
                  className={SPORT_SWATCHES[share.category]}
                  style={{ width: `${share.pct}%` }}
                  title={`${share.category}: ${share.minutes}m (${share.pct}%)`}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 metric-num text-xs">
              {zoneAnalytics.sportShares.map((share) => (
                <span key={share.category} className="inline-flex items-center gap-2">
                  <span className={`h-2 w-2 ${SPORT_SWATCHES[share.category]}`} />
                  <span className="font-medium text-ink">{share.category}</span>
                  <span className="text-faint">
                    {share.minutes}m ({share.pct}%)
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Intensity Balance */}
        <div className="lg:col-span-5 lg:pl-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-baseline justify-between pb-4 border-b border-rule">
              <h2 className="font-editorial text-2xl sm:text-[28px] tracking-[-0.025em]">
                Intensity balance
              </h2>
              <span className="metric-num text-xs text-faint">
                {zoneAnalytics.allMins} min total
              </span>
            </div>

            <div className="h-3 w-full flex bg-ink/8">
              {ZONE_SPECS.map((zone) => {
                const mins = zoneAnalytics.totals[zone.id]
                const pct = (mins / Math.max(zoneAnalytics.allMins, 1)) * 100
                return (
                  <div
                    key={zone.id}
                    className={zone.barClass}
                    style={{ width: `${pct}%` }}
                    title={`${zone.label} ${zone.name}: ${mins} min`}
                  />
                )
              })}
            </div>

            <div className="grid grid-cols-2 border-y border-rule divide-x divide-rule">
              <div className="py-4 pr-4">
                <p className="text-xs text-faint">Low intensity (Z1–Z2)</p>
                <p className="mt-2 metric-num text-4xl font-normal tracking-[-0.03em] leading-none">
                  {zoneAnalytics.easyPct}%
                </p>
              </div>
              <div className="py-4 pl-4">
                <p className="text-xs text-faint">Moderate–high (Z3–Z5)</p>
                <p className="mt-2 metric-num text-4xl font-normal tracking-[-0.03em] leading-none text-accent">
                  {zoneAnalytics.hardPct}%
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-muted leading-[1.7]">
            Polarized endurance target: roughly 75–80% Z1–Z2 aerobic volume. Cycling, swimming, and
            hiking expand aerobic capacity without adding running impact load.
          </p>
        </div>
      </section>

      {/* 5-Zone Calibration Ledger */}
      <section className="space-y-4">
        <div className="hidden md:grid md:grid-cols-12 gap-4 pb-3 border-b border-rule font-mono text-[11px] text-faint">
          <span className="col-span-4">Zone &amp; physiology</span>
          <span className="col-span-2">HR (all sports)</span>
          <span className="col-span-2">Run target pace</span>
          <span className="col-span-4">Logged volume</span>
        </div>

        <div className="divide-y divide-rule border-b border-rule">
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
              <div key={zone.id} className="py-6 grid md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-4 flex items-start gap-3.5">
                  <span
                    className={`px-2 py-0.5 border font-mono text-xs font-medium shrink-0 ${zone.tagClass}`}
                  >
                    {zone.label}
                  </span>
                  <div>
                    <h3 className="font-medium text-sm text-ink">{zone.name}</h3>
                    <p className="text-xs text-muted mt-1 leading-relaxed">{zone.purpose}</p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <p className="md:hidden text-xs text-faint">HR (all sports)</p>
                  <p className="metric-num text-sm font-medium">
                    {minHr}–{maxZoneHr} <span className="text-xs font-normal text-faint">bpm</span>
                  </p>
                </div>

                <div className="md:col-span-2">
                  <p className="md:hidden text-xs text-faint">Run target pace</p>
                  <p className="metric-num text-sm font-medium">
                    {formatPace(fastPace)}–{formatPace(slowPace)}
                  </p>
                </div>

                <div className="md:col-span-4 space-y-2">
                  <div className="flex items-baseline justify-between metric-num text-xs">
                    <span className="font-medium text-ink">{mins} min</span>
                    <span className="text-faint">
                      {sportScope === 'All' && crossMins > 0
                        ? `${runMins}m Run · ${crossMins}m Cross`
                        : `${sharePct}%`}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-ink/8">
                    <div
                      className={`h-full ${zone.barClass}`}
                      style={{ width: `${Math.max(sharePct, mins > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
