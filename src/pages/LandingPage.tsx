import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Compass,
  Footprints,
  HeartPulse,
  Map,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { SportIcon } from '../components/SportIcon'
import {
  EASE_OUT_EXPO,
  PageShell,
  Reveal,
  SPRING_SNAPPY,
} from '../components/MotionPrimitives'
import { formatPace } from '../data/mockRuns'
import { CITY_PRESETS, SHAPE_PRESETS } from '../services/mapArtEngine'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

export function LandingPage() {
  const { runs, activities, weeklySeries, isConnected, isConfigured, connectWithStrava } = useAuth()
  const { bi } = useLanguage()
  const [traceKey, setTraceKey] = useState(0)
  const featuredRun = runs[0] ?? activities[0]

  const zTotal = Math.max(
    featuredRun.zones.z1 +
      featuredRun.zones.z2 +
      featuredRun.zones.z3 +
      featuredRun.zones.z4 +
      featuredRun.zones.z5,
    1,
  )
  const aerobicPct = Math.round(((featuredRun.zones.z1 + featuredRun.zones.z2) / zTotal) * 100)

  const summary = useMemo(() => {
    const totalRunKm = runs.reduce((sum, r) => sum + r.distanceKm, 0)
    const totalZoneMins = activities.reduce(
      (sum, a) => sum + a.zones.z1 + a.zones.z2 + a.zones.z3 + a.zones.z4 + a.zones.z5,
      0,
    )
    const lowIntensityMins = activities.reduce((sum, a) => sum + a.zones.z1 + a.zones.z2, 0)
    const lowIntensityPct = Math.round((lowIntensityMins / Math.max(totalZoneMins, 1)) * 100)
    const peakKm = Math.max(...weeklySeries.map((w) => w.distanceKm), 1)
    return {
      runCount: runs.length,
      totalRunKm: totalRunKm.toFixed(1),
      activityCount: activities.length,
      totalZoneMins,
      lowIntensityPct,
      peakKm,
    }
  }, [runs, activities, weeklySeries])

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16">
      {/* Asymmetric Modern Hero */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Crisp Value Proposition */}
        <div className="lg:col-span-7 space-y-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            className="space-y-5"
          >
            <p className="metric-num text-xs uppercase tracking-[0.12em] text-muted">
              {bi(
                'Running Telemetry · Multi-Sport Zones · Route Art',
                'Tekaška telemetrija · Večšportne cone · GPS umetnost',
              )}
            </p>

            <h1 className="text-4xl sm:text-6xl lg:text-[66px] font-bold tracking-[-0.045em] leading-[0.98] text-ink">
              {bi('Measure the runs.', 'Izmeri vsak tek.')}
              <br />
              {bi('Count ', 'Upoštevaj ')}
              <span className="text-accent">{bi('every', 'vsak')}</span>
              {bi(' session.', ' trening.')}
            </h1>

            <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              {bi(
                'PaceLab connects to Strava to keep your running pace, splits, and weekly mileage strictly run-only—while factoring cycling, swimming, hiking, and strength into your five-zone heart-rate load.',
                'PaceLab se poveže s Stravo ter loči tekaški tempo, kilometre in rekorde izključno na teke — medtem ko kolesarjenje, plavanje, pohodništvo in moč vključi v pet-consko obremenitev srčnega utripa.',
              )}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="flex flex-wrap items-center gap-3"
          >
            {!isConnected && isConfigured ? (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={connectWithStrava}
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {bi('Connect with Strava', 'Poveži se s Stravo')}
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            ) : (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors"
              >
                {bi('Open Performance Dashboard', 'Odpri tekaško analitiko')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            <Link
              to={isConnected ? '/map-art' : '/dashboard'}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-[10px] border border-rule-strong bg-elevated hover:border-ink text-sm font-semibold text-ink transition-colors"
            >
              {isConnected
                ? bi('Launch Route Art Studio', 'Odpri studio za risanje poti')
                : bi('Explore Sample Data', 'Razišči vzorčne podatke')}
              <ArrowUpRight className="h-4 w-4 text-muted" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.16 }}
            className="pt-4 border-t border-rule grid grid-cols-3 gap-4 text-xs"
          >
            <div className="space-y-0.5">
              <p className="inline-flex items-center gap-1.5 text-faint">
                <Footprints className="h-3.5 w-3.5 text-accent" />
                {bi('Run KPIs', 'Tekaški KPI')}
              </p>
              <p className="font-semibold text-ink">{bi('Runs only', 'Samo teki')}</p>
            </div>
            <div className="space-y-0.5">
              <p className="inline-flex items-center gap-1.5 text-faint">
                <HeartPulse className="h-3.5 w-3.5 text-emerald-500" />
                {bi('Zone Load', 'Obremenitev con')}
              </p>
              <p className="font-semibold text-ink">{bi('All Strava sports', 'Vsi športi Strave')}</p>
            </div>
            <div className="space-y-0.5">
              <p className="inline-flex items-center gap-1.5 text-faint">
                <ShieldCheck className="h-3.5 w-3.5 text-muted" />
                OAuth 2.0
              </p>
              <p className="font-semibold text-ink">{bi('Read-only access', 'Samo bralni dostop')}</p>
            </div>
          </motion.div>
        </div>

        {/* Right: Live Animated Telemetry Instrument Card */}
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, delay: 0.06, ease: EASE_OUT_EXPO }}
          className="lg:col-span-5"
        >
          <div className="app-card overflow-hidden">
            {/* Top Bar */}
            <div className="px-4 py-3 border-b border-rule flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-ink">
                <SportIcon category={featuredRun.sportCategory} className="h-3.5 w-3.5 text-accent" />
                {isConnected ? bi('Latest Run', 'Zadnji tek') : bi('Sample Trace', 'Vzorčna sled')}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="metric-num text-[11px] text-faint">{featuredRun.date}</span>
                <button
                  type="button"
                  onClick={() => setTraceKey((k) => k + 1)}
                  title={bi('Replay route trace animation', 'Ponovi animacijo poti')}
                  aria-label={bi('Replay route trace animation', 'Ponovi animacijo poti')}
                  className="p-1 rounded-md text-faint hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Animated SVG Route Stage */}
            <div className="px-4 py-5 bg-subtle/50 border-b border-rule">
              <svg
                viewBox="0 0 400 300"
                className="w-full h-52 text-ink"
                role="img"
                aria-label={`Animated GPS route trace for ${featuredRun.name}`}
              >
                {/* Clean geometric grid */}
                <line
                  x1="200"
                  y1="16"
                  x2="200"
                  y2="284"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="3 6"
                />
                <line
                  x1="16"
                  y1="150"
                  x2="384"
                  y2="150"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="3 6"
                />
                {/* Subtle guide silhouette */}
                <path
                  d={featuredRun.svgPath}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Animated primary trace */}
                <motion.path
                  key={traceKey}
                  d={featuredRun.svgPath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.6, ease: EASE_OUT_EXPO }}
                />
                <motion.circle
                  key={`start-${traceKey}`}
                  cx={featuredRun.startPoint[0]}
                  cy={featuredRun.startPoint[1]}
                  r="4.5"
                  fill="var(--emerald)"
                  stroke="var(--surface-elevated)"
                  strokeWidth="2"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, ...SPRING_SNAPPY }}
                />
                <motion.circle
                  key={`end-${traceKey}`}
                  cx={featuredRun.endPoint[0]}
                  cy={featuredRun.endPoint[1]}
                  r="5"
                  fill="var(--accent)"
                  stroke="var(--surface-elevated)"
                  strokeWidth="2"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 1.45, ...SPRING_SNAPPY }}
                />
              </svg>

              <div className="mt-2 flex items-center justify-between gap-2">
                <Link
                  to={`/activity/${featuredRun.id}`}
                  className="text-sm font-semibold text-ink hover:text-accent transition-colors truncate inline-flex items-center gap-1"
                >
                  <span className="truncate">{featuredRun.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                </Link>
                <span className="inline-flex items-center gap-1 metric-num text-[10px] text-faint shrink-0">
                  <Compass className="h-3 w-3" />
                  {featuredRun.coordinatesLabel}
                </span>
              </div>
            </div>

            {/* Metrics & Zone Bar */}
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="app-inset p-3">
                  <p className="text-[11px] text-faint">{bi('Distance', 'Razdalja')}</p>
                  <p className="mt-0.5 metric-num text-lg font-semibold text-ink">
                    {featuredRun.distanceKm}
                    <span className="text-[11px] text-faint font-normal ml-0.5">km</span>
                  </p>
                </div>
                <div className="app-inset p-3">
                  <p className="text-[11px] text-faint">{bi('Avg Pace', 'Povp. tempo')}</p>
                  <p className="mt-0.5 metric-num text-lg font-semibold text-ink">
                    {formatPace(featuredRun.avgPaceSecPerKm)}
                    <span className="text-[11px] text-faint font-normal ml-0.5">/km</span>
                  </p>
                </div>
                <div className="app-inset p-3">
                  <p className="text-[11px] text-faint">{bi('Avg HR', 'Povp. utrip')}</p>
                  <p className="mt-0.5 metric-num text-lg font-semibold text-accent">
                    {featuredRun.avgHr}
                    <span className="text-[11px] text-faint font-normal ml-0.5">bpm</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">{bi('HR Zones (Z1–Z5)', 'Cone utripa (Z1–Z5)')}</span>
                  <span className="metric-num font-medium text-emerald-600 dark:text-emerald-400">
                    {aerobicPct}% {bi('aerobic', 'aerobno')}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-subtle">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(featuredRun.zones.z1 / zTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.15, ease: EASE_OUT_EXPO }}
                    className="bg-slate-400"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(featuredRun.zones.z2 / zTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.22, ease: EASE_OUT_EXPO }}
                    className="bg-emerald-500"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(featuredRun.zones.z3 / zTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.28, ease: EASE_OUT_EXPO }}
                    className="bg-amber-500"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(featuredRun.zones.z4 / zTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.34, ease: EASE_OUT_EXPO }}
                    className="bg-accent"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(featuredRun.zones.z5 / zTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.4, ease: EASE_OUT_EXPO }}
                    className="bg-rose-600"
                  />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Live Bento Product Showcase (Real Mini Visualizations, Not Icon Boxes) */}
      <Reveal className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="metric-num text-[11px] uppercase tracking-[0.12em] text-faint">
              {bi('Three Workspaces', 'Trije delovni prostori')}
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-[-0.03em]">
              {bi(
                'Built around how endurance athletes actually train.',
                'Zasnovano tako, kot vzdržljivostni športniki dejansko trenirajo.',
              )}
            </h2>
          </div>
          <span className="metric-num text-xs text-muted">
            {isConnected
              ? bi('Synced from Strava', 'Sinhronizirano s Strave')
              : bi('Interactive sample preview', 'Interaktivni vzorčni predogled')}
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-5">
          {/* Card 1: Run Performance (spans 5 cols) */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={SPRING_SNAPPY}
            className="lg:col-span-5"
          >
            <Link to="/dashboard" className="app-card p-6 h-full flex flex-col justify-between gap-6 group">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 metric-num text-[11px] text-accent font-medium">
                    <BarChart3 className="h-3.5 w-3.5" />
                    {bi('RUNS ONLY KPIs', 'SAMO TEKAŠKI KPI')}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-faint group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <h3 className="text-xl font-bold tracking-[-0.025em]">
                  {bi('Performance Ledger', 'Tekaška analitika')}
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  {bi(
                    '8-week, 12-week, and 1-year running mileage, weighted pace, and km splits—isolated from rides and gym sessions—plus an animated Share Studio.',
                    '8-tedenska, 12-tedenska in 1-letna tekaška kilometrina, utežen tempo in kilometrski vmesni časi — ločeno od kolesarjenja in fitnesa — skupaj z animiranim studiom za deljenje.',
                  )}
                </p>
              </div>

              {/* Mini Live Connected Sparkline */}
              <div className="space-y-3">
                <div className="h-20 px-3 py-2.5 rounded-[10px] bg-subtle/70 border border-rule">
                  {(() => {
                    const pts = weeklySeries.map((w, idx) => {
                      const x =
                        weeklySeries.length > 1 ? 8 + (idx / (weeklySeries.length - 1)) * 204 : 110
                      const y = 52 - (w.distanceKm / summary.peakKm) * 42
                      return [Number(x.toFixed(1)), Number(y.toFixed(1))] as [number, number]
                    })
                    const d = pts
                      .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`)
                      .join(' ')
                    const area =
                      pts.length > 0
                        ? `${d} L ${pts[pts.length - 1][0]} 56 L ${pts[0][0]} 56 Z`
                        : ''
                    return (
                      <svg viewBox="0 0 220 60" className="w-full h-full overflow-visible" aria-hidden="true">
                        <defs>
                          <linearGradient id="landingSparkFill" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {area && <path d={area} fill="url(#landingSparkFill)" />}
                        {d && (
                          <path
                            d={d}
                            fill="none"
                            stroke="var(--accent)"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {pts.map(([x, y], idx) => (
                          <circle
                            key={idx}
                            cx={x}
                            cy={y}
                            r={idx === pts.length - 1 ? 3.5 : 2.3}
                            fill={idx === pts.length - 1 ? 'var(--accent)' : 'var(--surface-elevated)'}
                            stroke="var(--accent)"
                            strokeWidth="1.6"
                          />
                        ))}
                      </svg>
                    )
                  })()}
                </div>
                <div className="flex items-baseline justify-between text-xs metric-num">
                  <span className="font-semibold text-ink">{summary.totalRunKm} km</span>
                  <span className="text-faint">
                    {summary.runCount} {bi('runs tracked', 'zabeleženih tekov')}
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Card 2: Multi-Sport Zones (spans 4 cols) */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={SPRING_SNAPPY}
            className="lg:col-span-4"
          >
            <Link to="/zones" className="app-card p-6 h-full flex flex-col justify-between gap-6 group">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 metric-num text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    <HeartPulse className="h-3.5 w-3.5" />
                    {bi('ALL STRAVA SPORTS', 'VSI ŠPORTI STRAVE')}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-faint group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <h3 className="text-xl font-bold tracking-[-0.025em]">
                  {bi('Zone Calibration', 'Kalibracija con')}
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  {bi(
                    'Every ride, swim, hike, and gym workout counts toward your Z1–Z5 aerobic load, while pace zones stay calibrated for running.',
                    'Vsaka vožnja s kolesom, plavanje, pohod in fitnes šteje v vašo aerobno obremenitev Z1–Z5, medtem ko pasovi tempa ostanejo umerjeni za tek.',
                  )}
                </p>
              </div>

              {/* Mini Zone Ladder */}
              <div className="space-y-3">
                <div className="p-3 rounded-[10px] bg-subtle/70 border border-rule space-y-2">
                  {[
                    { z: 'Z1', w: 22, c: 'bg-slate-400' },
                    { z: 'Z2', w: 78, c: 'bg-emerald-500' },
                    { z: 'Z3', w: 38, c: 'bg-amber-500' },
                    { z: 'Z4', w: 24, c: 'bg-accent' },
                    { z: 'Z5', w: 9, c: 'bg-rose-600' },
                  ].map((row) => (
                    <div key={row.z} className="flex items-center gap-2 metric-num text-[10px]">
                      <span className="w-5 text-faint">{row.z}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-ink/8 overflow-hidden">
                        <div className={`h-full rounded-full ${row.c}`} style={{ width: `${row.w}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-baseline justify-between text-xs metric-num">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {summary.lowIntensityPct}% Z1–Z2
                  </span>
                  <span className="text-faint">
                    {summary.activityCount} {bi('multi-sport logs', 'večšportnih vnosov')}
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Card 3: Route Art Studio (spans 3 cols) */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={SPRING_SNAPPY}
            className="lg:col-span-3"
          >
            <Link to="/map-art" className="app-card p-6 h-full flex flex-col justify-between gap-6 group">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 metric-num text-[11px] text-muted font-medium">
                    <Map className="h-3.5 w-3.5" />
                    {bi('OSM FOOT ROUTER', 'OSM PEŠ POTI')}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-faint group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <h3 className="text-xl font-bold tracking-[-0.025em]">
                  {bi('Route Art', 'Risanje poti')}
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  {bi(
                    'Drop a shape or sketch onto any city map—snap it to real streets and export GPX.',
                    'Postavite obliko ali skico na zemljevid kateregakoli mesta — pripnite jo na prave ulice in izvozite GPX.',
                  )}
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-24 rounded-[10px] bg-subtle/70 border border-rule flex items-center justify-center p-3">
                  <svg viewBox="0 0 120 90" className="h-full w-full text-ink" aria-hidden="true">
                    <path
                      d="M 15 20 H 105 M 15 45 H 105 M 15 70 H 105 M 35 10 V 80 M 60 10 V 80 M 85 10 V 80"
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeWidth="1"
                    />
                    <path
                      d="M 60 18 L 88 45 L 60 72 L 32 45 Z"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.35"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                    <path
                      d="M 60 20 H 72 V 32 H 85 V 45 H 72 V 58 H 60 V 70 H 48 V 58 H 35 V 45 H 48 V 32 H 60 Z"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="flex items-baseline justify-between text-xs metric-num">
                  <span className="font-semibold text-ink">
                    {SHAPE_PRESETS.length} {bi('shapes', 'oblik')}
                  </span>
                  <span className="text-faint">
                    {CITY_PRESETS.length}+ {bi('cities', 'mest')}
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        </div>
      </Reveal>

      {/* Clean Data Principles Bar */}
      <Reveal>
        <section className="app-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg font-bold tracking-[-0.02em]">
              {bi('Built cleanly on Strava API v3', 'Čista integracija s Strava API v3')}
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              {bi(
                'OAuth client secrets stay strictly server-side, access tokens can be revoked in one click from the navigation bar, and your activity data is never shared or resold.',
                'OAuth ključi ostajajo izključno na strežniku, žetone za dostop lahko prekličete z enim klikom v zgornji vrstici, vaši podatki o aktivnostih pa se nikoli ne delijo ali prodajajo.',
              )}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono shrink-0">
            <Link
              to="/privacy"
              className="px-3.5 py-2 rounded-[8px] border border-rule hover:border-ink text-ink transition-colors"
            >
              {bi('Privacy Policy', 'Politika zasebnosti')}
            </Link>
            <Link
              to="/terms"
              className="px-3.5 py-2 rounded-[8px] border border-rule hover:border-ink text-ink transition-colors"
            >
              {bi('Terms', 'Pogoji')}
            </Link>
          </div>
        </section>
      </Reveal>
    </PageShell>
  )
}
