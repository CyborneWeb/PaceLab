import { useMemo, useState } from 'react'
import { Flame, Gauge, HeartPulse, SlidersHorizontal } from 'lucide-react'
import { formatPace } from '../data/mockRuns'
import { useAuth } from '../context/AuthContext'

interface ZoneSpec {
  id: 'z1' | 'z2' | 'z3' | 'z4' | 'z5'
  label: string
  name: string
  hrPctMin: number
  hrPctMax: number
  paceMultiplierMin: number // relative to threshold pace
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
    purpose: 'Warmups, cooldowns, and flushing fatigue between key sessions.',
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
    purpose: 'Builds mitochondrial density, capillary volume, and fat oxidation.',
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
    purpose: 'Marathon-pace stamina and sustained muscular durability.',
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

export function ZonesPage() {
  const { runs, dataSource } = useAuth()
  const [maxHr, setMaxHr] = useState(192)
  const [thresholdPaceSec, setThresholdPaceSec] = useState(250) // 4:10 /km

  const zoneTotals = useMemo(() => {
    const totals = { z1: 0, z2: 0, z3: 0, z4: 0, z5: 0 }
    for (const run of runs) {
      totals.z1 += run.zones.z1
      totals.z2 += run.zones.z2
      totals.z3 += run.zones.z3
      totals.z4 += run.zones.z4
      totals.z5 += run.zones.z5
    }
    const allMins = totals.z1 + totals.z2 + totals.z3 + totals.z4 + totals.z5
    const easyPct = Math.round(((totals.z1 + totals.z2) / Math.max(allMins, 1)) * 100)
    const hardPct = 100 - easyPct
    return { totals, allMins, easyPct, hardPct }
  }, [runs])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
            {dataSource === 'strava' ? 'Live Strava Zone Telemetry' : 'Mock Zone Training Preview'}
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Heart Rate &amp; Pace Zones
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Tune your physiology parameters below to calculate live HR and pace targets alongside
            time-in-zone telemetry.
          </p>
        </div>
      </div>

      {/* Interactive Calibration + 80/20 Polarized Summary */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 space-y-6">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-brand-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Athlete Zone Calibration
            </h2>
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
                  Threshold Pace (LT)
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
        </div>

        {/* Polarized Balance Card */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Flame className="h-5 w-5 text-brand-500" />
                Intensity Distribution
              </h2>
              <span className="text-xs font-mono text-slate-500">{zoneTotals.allMins} min total</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Aggregated across {runs.length} {dataSource === 'strava' ? 'synced Strava' : 'sample'}{' '}
              activities.
            </p>

            {/* Stacked Distribution Bar */}
            <div className="mt-5 h-4 rounded-full overflow-hidden flex bg-slate-100 dark:bg-surface-850">
              {ZONE_SPECS.map((zone) => {
                const mins = zoneTotals.totals[zone.id]
                const pct = (mins / Math.max(zoneTotals.allMins, 1)) * 100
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
                  {zoneTotals.easyPct}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-brand-500/8 border border-brand-500/20">
                <p className="text-xs text-slate-500 dark:text-slate-400">Moderate–High (Z3–Z5)</p>
                <p className="text-2xl font-extrabold metric-num text-brand-500 mt-0.5">
                  {zoneTotals.hardPct}%
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Target benchmark for marathon builds: ~75–80% aerobic base (Z1–Z2) to minimize
            overtraining risk.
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
          const mins = zoneTotals.totals[zone.id]
          const sharePct = Math.round((mins / Math.max(zoneTotals.allMins, 1)) * 100)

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
                <p className="text-[10px] font-mono uppercase text-slate-500">Heart Rate</p>
                <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                  {minHr}–{maxZoneHr} bpm
                </p>
              </div>

              <div className="md:col-span-2">
                <p className="text-[10px] font-mono uppercase text-slate-500">Target Pace</p>
                <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                  {formatPace(fastPace)}–{formatPace(slowPace)}
                </p>
              </div>

              <div className="md:col-span-4">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="metric-num font-semibold text-slate-900 dark:text-white">
                    {mins} min
                  </span>
                  <span className="metric-num text-slate-500">{sharePct}% of block</span>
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
