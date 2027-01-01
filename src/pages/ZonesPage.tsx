import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  Activity,
  Flame,
  Gauge,
  HeartPulse,
  SlidersHorizontal,
} from 'lucide-react'
import { SportIcon } from '../components/SportIcon'
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  PageShell,
  SlidingTabs,
} from '../components/MotionPrimitives'
import { formatPace, type SportCategory } from '../data/mockRuns'
import { estimateZonesFromHr } from '../services/stravaService'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

interface ZoneSpec {
  id: 'z1' | 'z2' | 'z3' | 'z4' | 'z5'
  label: string
  name: string
  nameSl: string
  hrPctMin: number
  hrPctMax: number
  paceMultiplierMin: number
  paceMultiplierMax: number
  barClass: string
  badgeClass: string
  purpose: string
  purposeSl: string
}

const ZONE_SPECS: ZoneSpec[] = [
  {
    id: 'z1',
    label: 'Z1',
    name: 'Active Recovery',
    nameSl: 'Aktivna regeneracija',
    hrPctMin: 0.55,
    hrPctMax: 0.65,
    paceMultiplierMin: 1.28,
    paceMultiplierMax: 1.4,
    barClass: 'bg-slate-400',
    badgeClass: 'bg-slate-500/12 text-slate-600 dark:text-slate-300',
    purpose: 'Warmups, cooldowns, recovery spins, hikes, and flushing fatigue.',
    purposeSl: 'Ogrevanje, ohlajanje, lahke regeneracijske vožnje, pohodi in odpravljanje utrujenosti.',
  },
  {
    id: 'z2',
    label: 'Z2',
    name: 'Aerobic Endurance',
    nameSl: 'Aerobna vzdržljivost',
    hrPctMin: 0.65,
    hrPctMax: 0.77,
    paceMultiplierMin: 1.14,
    paceMultiplierMax: 1.27,
    barClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
    purpose: 'Builds mitochondrial density and aerobic base across runs and cross-training.',
    purposeSl: 'Gradi mitohondrijsko gostoto in aerobno bazo pri teku ter drugih športih.',
  },
  {
    id: 'z3',
    label: 'Z3',
    name: 'Aerobic Tempo',
    nameSl: 'Aerobni tempo',
    hrPctMin: 0.77,
    hrPctMax: 0.85,
    paceMultiplierMin: 1.05,
    paceMultiplierMax: 1.13,
    barClass: 'bg-amber-500',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
    purpose: 'Marathon-pace stamina, steady climbs, and sustained muscular durability.',
    purposeSl: 'Maratonska vzdržljivost, enakomerni vzponi in mišična odpornost.',
  },
  {
    id: 'z4',
    label: 'Z4',
    name: 'Lactate Threshold',
    nameSl: 'Laktatni prag',
    hrPctMin: 0.85,
    hrPctMax: 0.92,
    paceMultiplierMin: 0.97,
    paceMultiplierMax: 1.04,
    barClass: 'bg-accent',
    badgeClass: 'bg-accent/12 text-accent',
    purpose: 'Raises sustainable cruise pace and lactate clearance ceiling.',
    purposeSl: 'Dviga vzdržljivi tekmovalni tempo in zgornjo mejo presnove laktata.',
  },
  {
    id: 'z5',
    label: 'Z5',
    name: 'VO2 Max Speed',
    nameSl: 'VO2 Max hitrost',
    hrPctMin: 0.92,
    hrPctMax: 1.0,
    paceMultiplierMin: 0.86,
    paceMultiplierMax: 0.96,
    barClass: 'bg-rose-600',
    badgeClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
    purpose: 'Maximal aerobic power intervals and neuromuscular turnover.',
    purposeSl: 'Intervali maksimalne aerobne moči in živčno-mišična hitrost.',
  },
]

const SPORT_SWATCHES: Record<SportCategory, string> = {
  Run: 'bg-accent',
  Ride: 'bg-sky-500',
  Swim: 'bg-cyan-500',
  Hike: 'bg-emerald-500',
  Strength: 'bg-violet-500',
  Winter: 'bg-indigo-500',
  Other: 'bg-slate-400',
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
  const { bi, sportCategoryLabel } = useLanguage()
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

  const sportScopeOptions = useMemo(
    () => [
      {
        id: 'All' as const,
        label: `${bi('All', 'Vse')} (${timeFilteredActivities.length})`,
        icon: <Activity className="h-3 w-3" />,
      },
      ...availableSports.map(({ category, count }) => ({
        id: category,
        label: `${sportCategoryLabel(category)} (${count})`,
        icon: <SportIcon category={category} className="h-3 w-3" />,
      })),
    ],
    [timeFilteredActivities.length, availableSports, bi, sportCategoryLabel],
  )

  const timeWindowOptions = useMemo(
    () =>
      TIME_WINDOWS.map((w) => ({
        id: w.id,
        label:
          w.id === '30D'
            ? bi('30D', '30D')
            : w.id === '90D'
              ? bi('90D', '90D')
              : w.id === '1Y'
                ? bi('1Y', '1L')
                : bi('All', 'Vse'),
      })),
    [bi],
  )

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
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header + Sliding Filters */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="metric-num text-[11px] text-faint">
            {dataSource === 'strava'
              ? bi('Live multi-sport Strava load', 'Večšportna obremenitev Strava v živo')
              : bi('Multi-sport zone preview', 'Večšportni predogled con')}{' '}
            &middot; {bi('HR all sports', 'Utrip za vse športe')} &middot;{' '}
            {bi('Pace runs only', 'Tempo samo za teke')}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
            {bi('Heart Rate & Pace Zones', 'Cone srčnega utripa in tempa')}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            {bi(
              'Every sport from Strava counts into your total Z1–Z5 heart-rate load while pace bands stay calibrated for running.',
              'Vsak šport s Strave se upošteva v skupni Z1–Z5 obremenitvi srčnega utripa, pasovi tempa pa ostanejo umerjeni za tek.',
            )}
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <SlidingTabs
            options={timeWindowOptions}
            value={timeWindow}
            onChange={setTimeWindow}
            layoutGroupId="zones-time-window"
            size="xs"
          />
          <SlidingTabs
            options={sportScopeOptions}
            value={sportScope}
            onChange={setSportScope}
            layoutGroupId="zones-sport-scope"
            variant="accent"
            size="xs"
          />
        </div>
      </header>

      {/* Calibration & Intensity Balance */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Left: Calibration + Sport Share */}
        <div className="lg:col-span-7 app-card p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.02em]">
              <SlidersHorizontal className="h-4 w-4 text-accent" />
              {bi('Physiology Calibration', 'Fiziološka kalibracija')}
            </h2>
            <span className="metric-num text-[11px] text-faint">
              {bi('Live recalculation', 'Sprotni izračun')}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="app-inset p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="max-hr-slider"
                  className="inline-flex items-center gap-1.5 text-xs text-muted font-medium"
                >
                  <HeartPulse className="h-3.5 w-3.5 text-accent" />
                  {bi('Max Heart Rate', 'Maks. srčni utrip')}
                </label>
                <span className="metric-num text-2xl font-semibold">
                  {maxHr}
                  <span className="text-xs text-faint font-normal ml-1">bpm</span>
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

            <div className="app-inset p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="threshold-pace-slider"
                  className="inline-flex items-center gap-1.5 text-xs text-muted font-medium"
                >
                  <Gauge className="h-3.5 w-3.5 text-muted" />
                  {bi('Run Threshold Pace', 'Tekaški pragovni tempo')}
                </label>
                <span className="metric-num text-2xl font-semibold">
                  {formatPace(thresholdPaceSec)}
                  <span className="text-xs text-faint font-normal ml-1">/km</span>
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

          <div className="pt-4 border-t border-rule space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">
                {bi('Zone Load by Sport', 'Obremenitev con po športih')}
              </span>
              <span className="metric-num text-faint">
                {scopedActivities.length}{' '}
                {bi(scopedActivities.length === 1 ? 'activity' : 'activities', 'aktivnosti')}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-subtle">
              {zoneAnalytics.sportShares.map((share) => (
                <motion.div
                  key={share.category}
                  animate={{ width: `${share.pct}%` }}
                  transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                  className={SPORT_SWATCHES[share.category]}
                  title={`${sportCategoryLabel(share.category)}: ${share.minutes}m (${share.pct}%)`}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 metric-num text-xs">
              {zoneAnalytics.sportShares.map((share) => (
                <span key={share.category} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${SPORT_SWATCHES[share.category]}`} />
                  <span className="font-medium text-ink">{sportCategoryLabel(share.category)}</span>
                  <span className="text-faint">
                    {share.minutes}m ({share.pct}%)
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Intensity Balance */}
        <div className="lg:col-span-5 app-card p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.02em]">
                <Flame className="h-4 w-4 text-accent" />
                {bi('Intensity Balance', 'Ravnovesje intenzivnosti')}
              </h2>
              <span className="metric-num text-xs text-faint">
                <AnimatedNumber value={zoneAnalytics.allMins} /> {bi('min total', 'min skupaj')}
              </span>
            </div>

            <div className="h-3 w-full rounded-full overflow-hidden flex bg-subtle">
              {ZONE_SPECS.map((zone) => {
                const mins = zoneAnalytics.totals[zone.id]
                const pct = (mins / Math.max(zoneAnalytics.allMins, 1)) * 100
                return (
                  <motion.div
                    key={zone.id}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                    className={zone.barClass}
                    title={`${zone.label} ${bi(zone.name, zone.nameSl)}: ${mins} min`}
                  />
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="app-inset p-4">
                <p className="text-xs text-muted">{bi('Low Intensity (Z1–Z2)', 'Nizka intenzivnost (Z1–Z2)')}</p>
                <p className="mt-1.5 metric-num text-3xl font-semibold text-emerald-600 dark:text-emerald-400">
                  <AnimatedNumber value={zoneAnalytics.easyPct} />%
                </p>
              </div>
              <div className="app-inset p-4">
                <p className="text-xs text-muted">{bi('Mod–High (Z3–Z5)', 'Zmerna–visoka (Z3–Z5)')}</p>
                <p className="mt-1.5 metric-num text-3xl font-semibold text-accent">
                  <AnimatedNumber value={zoneAnalytics.hardPct} />%
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted leading-relaxed">
            {bi(
              'Polarized endurance target: ~75–80% Z1–Z2 aerobic volume. Low-impact cycling, swimming, and hiking build aerobic capacity without adding running impact load.',
              'Polariziran vzdržljivostni cilj: ~75–80 % aerobnega volumna v Z1–Z2. Kolesarjenje, plavanje in pohodništvo krepijo aerobno zmogljivost brez dodatnih udarcev na sklepe.',
            )}
          </p>
        </div>
      </section>

      {/* 5-Zone Breakdown Card */}
      <section className="app-card overflow-hidden">
        <div className="hidden md:grid md:grid-cols-12 gap-4 px-6 py-3 border-b border-rule bg-subtle/50 font-mono text-[11px] text-faint">
          <span className="col-span-4">{bi('Zone & Physiology', 'Cona in fiziologija')}</span>
          <span className="col-span-2">{bi('HR (All Sports)', 'Utrip (vsi športi)')}</span>
          <span className="col-span-2">{bi('Run Target Pace', 'Tekaški tempo')}</span>
          <span className="col-span-4">{bi('Logged Volume', 'Zabeležen volumen')}</span>
        </div>

        <div className="divide-y divide-rule">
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
              <div key={zone.id} className="p-5 sm:px-6 grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4 flex items-start gap-3">
                  <span
                    className={`px-2.5 py-1 rounded-[7px] font-mono text-xs font-semibold shrink-0 ${zone.badgeClass}`}
                  >
                    {zone.label}
                  </span>
                  <div>
                    <h3 className="font-semibold text-sm text-ink">{bi(zone.name, zone.nameSl)}</h3>
                    <p className="text-xs text-muted mt-0.5 leading-relaxed">
                      {bi(zone.purpose, zone.purposeSl)}
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <p className="md:hidden text-xs text-faint">{bi('HR (all sports)', 'Utrip (vsi športi)')}</p>
                  <p className="metric-num text-sm font-semibold">
                    {minHr}–{maxZoneHr}{' '}
                    <span className="text-xs font-normal text-faint">bpm</span>
                  </p>
                </div>

                <div className="md:col-span-2">
                  <p className="md:hidden text-xs text-faint">{bi('Run target pace', 'Tekaški tempo')}</p>
                  <p className="metric-num text-sm font-semibold">
                    {formatPace(fastPace)}–{formatPace(slowPace)}
                  </p>
                </div>

                <div className="md:col-span-4 space-y-2">
                  <div className="flex items-baseline justify-between metric-num text-xs">
                    <span className="font-semibold text-ink">{mins} min</span>
                    <span className="text-faint">
                      {sportScope === 'All' && crossMins > 0
                        ? `${runMins}m ${bi('Run', 'Tek')} · ${crossMins}m ${bi('Cross', 'Ostalo')}`
                        : `${sharePct}%`}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-subtle overflow-hidden">
                    <motion.div
                      animate={{ width: `${Math.max(sharePct, mins > 0 ? 3 : 0)}%` }}
                      transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                      className={`h-full rounded-full ${zone.barClass}`}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </PageShell>
  )
}
