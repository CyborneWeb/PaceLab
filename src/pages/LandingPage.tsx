import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { formatPace } from '../data/mockRuns'
import { useAuth } from '../context/AuthContext'

const modules = [
  {
    index: '01',
    to: '/dashboard',
    title: 'Run Performance Ledger',
    scope: 'Runs Only KPIs · All-Sport Feed',
    summary:
      'Weekly mileage, weighted pace, aerobic efficiency, and per-kilometer splits stay strictly run-only — while your full multi-sport Strava log remains browsable below.',
    statLabel: 'HISTORY',
    statValue: '8W / 12W / 1Y',
  },
  {
    index: '02',
    to: '/zones',
    title: 'Multi-Sport HR & Pace Zones',
    scope: 'All Strava Sports · 5-Zone Model',
    summary:
      'Every ride, swim, hike, and gym session counts toward your total aerobic and anaerobic heart rate load, while pace targets remain calibrated strictly for running.',
    statLabel: 'LOAD MODEL',
    statValue: 'Z1–Z5 COMBINED',
  },
  {
    index: '03',
    to: '/map-art',
    title: 'Street-Snapped Route Art',
    scope: 'OpenStreetMap Foot Routing · GPX 1.1',
    summary:
      'Drop a preset shape or freehand sketch over any city on Earth. PaceLab snaps it to real runnable footpaths and streets, scores the match, and exports a watch-ready GPX.',
    statLabel: 'OUTPUT',
    statValue: 'RUNNABLE GPX',
  },
]

export function LandingPage() {
  const { runs, activities, isConnected, isConfigured, connectWithStrava } = useAuth()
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Asymmetric Editorial Hero */}
      <section className="grid lg:grid-cols-12 border-b border-paper-300 dark:border-carbon-800">
        {/* Left Column: Statement & Actions */}
        <div className="lg:col-span-7 py-12 sm:py-16 lg:pr-12 lg:border-r border-paper-300 dark:border-carbon-800 flex flex-col justify-between gap-10">
          <div className="space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6860] dark:text-[#8E8B82]">
              Running Telemetry &middot; Multi-Sport Zone Load &middot; Route Art
            </p>

            <h1 className="font-condensed font-extrabold uppercase text-5xl sm:text-6xl lg:text-[76px] leading-[0.94] tracking-[-0.01em] text-[#141413] dark:text-[#F1EFEA]">
              Track the runs.
              <br />
              Count <span className="text-track-500">all</span> the work.
            </h1>

            <p className="text-base sm:text-lg text-[#4D4B45] dark:text-[#A9A69E] max-w-xl leading-relaxed">
              PaceLab connects to Strava to keep your running pace, splits, and mileage cleanly
              isolated—while folding cycling, swimming, hiking, and strength into your real heart
              rate zone load.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              {!isConnected && isConfigured ? (
                <button
                  type="button"
                  onClick={connectWithStrava}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-track-500 hover:bg-track-600 text-white font-mono text-xs uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                >
                  Connect with Strava
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-track-500 hover:bg-track-600 text-white font-mono text-xs uppercase tracking-[0.12em] font-medium transition-colors"
                >
                  Open Performance Ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.1em] text-[#141413] dark:text-[#F1EFEA] border-b border-[#141413] dark:border-[#F1EFEA] pb-0.5 hover:text-track-500 hover:border-track-500 transition-colors"
              >
                {isConnected ? 'View Route Art Studio' : 'Inspect Sample Telemetry'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Bottom Spec Micro-Row */}
          <div className="grid grid-cols-3 gap-4 pt-8 border-t border-paper-300 dark:border-carbon-800 text-xs">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
                Strava Sync
              </p>
              <p className="mt-1 font-medium">Read-only OAuth 2.0</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
                Run Tracking
              </p>
              <p className="mt-1 font-medium">Strictly Run Activities</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
                Zone Load
              </p>
              <p className="mt-1 font-medium">All Sports Combined</p>
            </div>
          </div>
        </div>

        {/* Right Column: Archival Telemetry Specimen */}
        <div className="lg:col-span-5 py-10 lg:py-12 lg:pl-10 flex flex-col justify-between">
          <div className="border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900">
            {/* Specimen Header */}
            <div className="px-4 py-2.5 border-b border-paper-300 dark:border-carbon-800 flex items-center justify-between font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
              <span>
                {isConnected ? 'LATEST RUN' : 'SPECIMEN 01'} // {featuredRun.sportLabel.toUpperCase()}
              </span>
              <span>{featuredRun.date}</span>
            </div>

            {/* Technical Route Drawing */}
            <div className="px-4 py-5 border-b border-paper-300 dark:border-carbon-800 bg-paper-100/70 dark:bg-carbon-950">
              <svg
                viewBox="0 0 400 300"
                className="w-full h-48"
                role="img"
                aria-label="Running GPS trace drawing"
              >
                {/* Crisp Drafting Crosshairs */}
                <line
                  x1="200"
                  y1="14"
                  x2="200"
                  y2="286"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeDasharray="3 5"
                />
                <line
                  x1="20"
                  y1="150"
                  x2="380"
                  y2="150"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeDasharray="3 5"
                />
                <path
                  d={featuredRun.svgPath}
                  fill="none"
                  stroke="#D9381E"
                  strokeWidth="3"
                  strokeLinecap="square"
                  strokeLinejoin="round"
                />
                <rect
                  x={featuredRun.startPoint[0] - 4}
                  y={featuredRun.startPoint[1] - 4}
                  width="8"
                  height="8"
                  fill="#1C7C54"
                />
                <circle
                  cx={featuredRun.endPoint[0]}
                  cy={featuredRun.endPoint[1]}
                  r="4.5"
                  fill="#D9381E"
                />
              </svg>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold truncate">{featuredRun.name}</p>
                <p className="font-mono text-[10px] text-[#6B6860] dark:text-[#8E8B82] shrink-0">
                  {featuredRun.coordinatesLabel}
                </p>
              </div>
            </div>

            {/* Tabular Metrics Strip */}
            <div className="grid grid-cols-3 divide-x divide-paper-300 dark:divide-carbon-800 border-b border-paper-300 dark:border-carbon-800">
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860] dark:text-[#8E8B82]">
                  Distance
                </p>
                <p className="mt-1 font-condensed font-bold text-3xl leading-none metric-num">
                  {featuredRun.distanceKm}
                  <span className="text-xs font-mono font-normal text-[#6B6860] ml-1">km</span>
                </p>
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860] dark:text-[#8E8B82]">
                  Avg Pace
                </p>
                <p className="mt-1 font-condensed font-bold text-3xl leading-none metric-num">
                  {formatPace(featuredRun.avgPaceSecPerKm)}
                  <span className="text-xs font-mono font-normal text-[#6B6860] ml-0.5">/km</span>
                </p>
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860] dark:text-[#8E8B82]">
                  Avg HR
                </p>
                <p className="mt-1 font-condensed font-bold text-3xl leading-none metric-num text-track-500">
                  {featuredRun.avgHr}
                  <span className="text-xs font-mono font-normal text-[#6B6860] ml-1">bpm</span>
                </p>
              </div>
            </div>

            {/* Flat Zone Distribution Strip */}
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="uppercase tracking-[0.08em] text-[#6B6860] dark:text-[#8E8B82]">
                  HR Zone Split
                </span>
                <span className="text-[#1C7C54] font-semibold">{aerobicPct}% Z1–Z2 Aerobic</span>
              </div>
              <div className="h-2 w-full flex bg-paper-200 dark:bg-carbon-800">
                <div
                  className="bg-[#4B83A6]"
                  style={{ width: `${(featuredRun.zones.z1 / zTotal) * 100}%` }}
                />
                <div
                  className="bg-[#1C7C54]"
                  style={{ width: `${(featuredRun.zones.z2 / zTotal) * 100}%` }}
                />
                <div
                  className="bg-[#D49B27]"
                  style={{ width: `${(featuredRun.zones.z3 / zTotal) * 100}%` }}
                />
                <div
                  className="bg-track-500"
                  style={{ width: `${(featuredRun.zones.z4 / zTotal) * 100}%` }}
                />
                <div
                  className="bg-[#8E1B28]"
                  style={{ width: `${(featuredRun.zones.z5 / zTotal) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Numbered Architectural Module Index */}
      <section className="py-12">
        <div className="flex items-baseline justify-between pb-4 border-b border-paper-300 dark:border-carbon-800">
          <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
            System Modules
          </h2>
          <span className="font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
            01 — 03
          </span>
        </div>

        <div className="divide-y divide-paper-300 dark:divide-carbon-800 border-b border-paper-300 dark:border-carbon-800">
          {modules.map((mod) => (
            <Link
              key={mod.to}
              to={mod.to}
              className="group grid md:grid-cols-12 gap-4 py-7 px-2 -mx-2 hover:bg-paper-50 dark:hover:bg-carbon-900/80 transition-colors items-baseline"
            >
              <div className="md:col-span-1 font-mono text-xs text-track-500 font-semibold">
                {mod.index}
              </div>
              <div className="md:col-span-4">
                <h3 className="font-condensed font-bold uppercase text-2xl sm:text-3xl tracking-[0.01em] group-hover:text-track-500 transition-colors">
                  {mod.title}
                </h3>
                <p className="font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82] mt-1">
                  {mod.scope}
                </p>
              </div>
              <p className="md:col-span-5 text-sm text-[#4D4B45] dark:text-[#A9A69E] leading-relaxed">
                {mod.summary}
              </p>
              <div className="md:col-span-2 flex md:flex-col md:items-end justify-between gap-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6860] dark:text-[#8E8B82]">
                  {mod.statLabel}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold">
                  {mod.statValue}
                  <ArrowUpRight className="h-3.5 w-3.5 text-track-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Plain Technical Attribution Note */}
      <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#5C5A54] dark:text-[#9C9990]">
        <p className="max-w-2xl leading-relaxed">
          <strong className="font-mono uppercase text-[11px] text-[#141413] dark:text-[#F1EFEA] mr-2">
            Strava API Compliance:
          </strong>
          OAuth client secrets stay strictly server-side, activity tokens can be revoked at any
          time, and athlete telemetry is never sold or exposed to other users.
        </p>
        <div className="flex items-center gap-4 font-mono text-[11px] uppercase shrink-0">
          <Link to="/privacy" className="underline underline-offset-4 hover:text-track-500">
            Privacy Policy
          </Link>
          <Link to="/terms" className="underline underline-offset-4 hover:text-track-500">
            Terms
          </Link>
        </div>
      </section>
    </div>
  )
}
