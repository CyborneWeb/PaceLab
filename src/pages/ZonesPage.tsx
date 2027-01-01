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
    barClass: 'bg-[#4B83A6]',
    tagClass: 'border-[#4B83A6] text-[#4B83A6]',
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
    barClass: 'bg-[#1C7C54]',
    tagClass: 'border-[#1C7C54] text-[#1C7C54] dark:text-[#4BB887]',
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
    barClass: 'bg-[#D49B27]',
    tagClass: 'border-[#D49B27] text-[#A87612] dark:text-[#E5B853]',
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
    barClass: 'bg-track-500',
    tagClass: 'border-track-500 text-track-600 dark:text-track-400',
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
    barClass: 'bg-[#8E1B28]',
    tagClass: 'border-[#8E1B28] text-[#8E1B28] dark:text-[#DF5B69]',
    purpose: 'Maximal aerobic power intervals and neuromuscular turnover.',
  },
]

const SPORT_SWATCHES: Record<SportCategory, string> = {
  Run: 'bg-track-500',
  Ride: 'bg-[#2E6B8A]',
  Swim: 'bg-[#1E7B85]',
  Hike: 'bg-[#1C7C54]',
  Strength: 'bg-[#6A4C93]',
  Winter: 'bg-[#455A8A]',
  Other: 'bg-[#7A776E]',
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header + Filters */}
      <header className="pb-6 border-b border-paper-300 dark:border-carbon-800 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-track-500">
            02 //{' '}
            {dataSource === 'strava'
              ? 'Live Multi-Sport Strava Load'
              : 'Multi-Sport Zone Preview'}
          </p>
          <h1 className="mt-1.5 font-condensed font-extrabold uppercase text-4xl sm:text-5xl tracking-[0.01em] leading-none">
            Heart Rate &amp; Pace Zones
          </h1>
          <p className="mt-2 text-sm text-[#5C5A54] dark:text-[#9C9990] max-w-2xl">
            Every sport from Strava counts into your total Z1–Z5 heart rate load; pace bands stay
            calibrated for running.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2 font-mono text-[11px]">
          {/* Time Window */}
          <div className="inline-flex border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900">
            {TIME_WINDOWS.map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() => setTimeWindow(win.id)}
                className={`px-3 py-1.5 uppercase cursor-pointer transition-colors ${
                  timeWindow === win.id
                    ? 'bg-[#141413] text-[#F4F2EC] dark:bg-[#F1EFEA] dark:text-[#0E0E0D] font-semibold'
                    : 'text-[#5C5A54] dark:text-[#9C9990] hover:text-[#141413] dark:hover:text-white'
                }`}
              >
                {win.label}
              </button>
            ))}
          </div>

          {/* Sport Scope */}
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setSportScope('All')}
              className={`px-2.5 py-1 border uppercase cursor-pointer transition-colors ${
                sportScope === 'All'
                  ? 'border-track-500 bg-track-500 text-white font-semibold'
                  : 'border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white'
              }`}
            >
              All ({timeFilteredActivities.length})
            </button>
            {availableSports.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => setSportScope(category)}
                className={`px-2.5 py-1 border uppercase cursor-pointer transition-colors ${
                  sportScope === category
                    ? 'border-track-500 bg-track-500 text-white font-semibold'
                    : 'border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white'
                }`}
              >
                {category} ({count})
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Calibration & Intensity Balance Grid */}
      <section className="grid lg:grid-cols-12 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 divide-y lg:divide-y-0 lg:divide-x divide-paper-300 dark:divide-carbon-800">
        {/* Left: Physiology Calibration + Sport Load */}
        <div className="lg:col-span-7 p-6 space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em]">
              Physiology Calibration
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860] dark:text-[#8E8B82]">
              HR: All Sports &middot; Pace: Runs
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="max-hr-slider"
                  className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6B6860] dark:text-[#8E8B82]"
                >
                  Max Heart Rate
                </label>
                <span className="font-condensed font-bold text-3xl leading-none metric-num">
                  {maxHr}
                  <span className="text-xs font-mono font-normal text-[#6B6860] ml-1">bpm</span>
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
              <div className="flex justify-between font-mono text-[10px] text-[#6B6860]">
                <span>165</span>
                <span>210</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="threshold-pace-slider"
                  className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6B6860] dark:text-[#8E8B82]"
                >
                  Run Threshold Pace
                </label>
                <span className="font-condensed font-bold text-3xl leading-none metric-num">
                  {formatPace(thresholdPaceSec)}
                  <span className="text-xs font-mono font-normal text-[#6B6860] ml-1">/km</span>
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
              <div className="flex justify-between font-mono text-[10px] text-[#6B6860]">
                <span>3:25</span>
                <span>6:00</span>
              </div>
            </div>
          </div>

          {/* Multi-Sport Load Contribution */}
          <div className="pt-5 border-t border-paper-300 dark:border-carbon-800 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="uppercase tracking-[0.08em] text-[#6B6860] dark:text-[#8E8B82]">
                Zone Load by Sport
              </span>
              <span>
                {scopedActivities.length}{' '}
                {scopedActivities.length === 1 ? 'activity' : 'activities'}
              </span>
            </div>

            <div className="h-2.5 w-full flex bg-paper-200 dark:bg-carbon-800">
              {zoneAnalytics.sportShares.map((share) => (
                <div
                  key={share.category}
                  className={SPORT_SWATCHES[share.category]}
                  style={{ width: `${share.pct}%` }}
                  title={`${share.category}: ${share.minutes}m (${share.pct}%)`}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs">
              {zoneAnalytics.sportShares.map((share) => (
                <span key={share.category} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 ${SPORT_SWATCHES[share.category]}`} />
                  <span className="uppercase text-[11px] font-semibold">{share.category}</span>
                  <span className="text-[#6B6860] dark:text-[#8E8B82]">
                    {share.minutes}m ({share.pct}%)
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Intensity Balance */}
        <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-baseline justify-between">
              <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em]">
                Intensity Balance
              </h2>
              <span className="font-mono text-xs text-[#6B6860] dark:text-[#8E8B82]">
                {zoneAnalytics.allMins} min total
              </span>
            </div>

            <div className="mt-4 h-3 w-full flex bg-paper-200 dark:bg-carbon-800">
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

            <div className="mt-5 grid grid-cols-2 border border-paper-300 dark:border-carbon-800 divide-x divide-paper-300 dark:divide-carbon-800">
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860]">
                  Low Intensity (Z1–Z2)
                </p>
                <p className="mt-1 font-condensed font-extrabold text-4xl leading-none metric-num text-[#1C7C54]">
                  {zoneAnalytics.easyPct}%
                </p>
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860]">
                  Mod–High (Z3–Z5)
                </p>
                <p className="mt-1 font-condensed font-extrabold text-4xl leading-none metric-num text-track-500">
                  {zoneAnalytics.hardPct}%
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#5C5A54] dark:text-[#9C9990] leading-relaxed">
            Polarized endurance target: ~75–80% Z1–Z2 aerobic work. Cycling, swimming, and hiking
            build aerobic volume without adding running impact load.
          </p>
        </div>
      </section>

      {/* 5-Zone Calibration Table */}
      <section className="border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900">
        <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 border-b border-paper-300 dark:border-carbon-800 bg-paper-100/70 dark:bg-carbon-950/60 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
          <span className="col-span-4">Zone &amp; Physiology</span>
          <span className="col-span-2">HR (All Sports)</span>
          <span className="col-span-2">Run Target Pace</span>
          <span className="col-span-4">Logged Volume</span>
        </div>

        <div className="divide-y divide-paper-300 dark:divide-carbon-800">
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
                className="p-5 grid md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-4 flex items-start gap-3">
                  <span
                    className={`px-2 py-0.5 border font-mono text-xs font-semibold shrink-0 ${zone.tagClass}`}
                  >
                    {zone.label}
                  </span>
                  <div>
                    <h3 className="font-semibold text-sm">{zone.name}</h3>
                    <p className="text-xs text-[#6B6860] dark:text-[#8E8B82] mt-0.5">
                      {zone.purpose}
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <p className="md:hidden font-mono text-[10px] uppercase text-[#6B6860]">
                    HR (All Sports)
                  </p>
                  <p className="metric-num text-sm font-semibold">
                    {minHr}–{maxZoneHr} <span className="text-xs font-normal text-[#6B6860]">bpm</span>
                  </p>
                </div>

                <div className="md:col-span-2">
                  <p className="md:hidden font-mono text-[10px] uppercase text-[#6B6860]">
                    Run Target Pace
                  </p>
                  <p className="metric-num text-sm font-semibold">
                    {formatPace(fastPace)}–{formatPace(slowPace)}
                  </p>
                </div>

                <div className="md:col-span-4 space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-semibold">{mins} min</span>
                    <span className="text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
                      {sportScope === 'All' && crossMins > 0
                        ? `${runMins}m Run · ${crossMins}m Cross`
                        : `${sharePct}%`}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-paper-200 dark:bg-carbon-800">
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
