import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Flame,
  HeartPulse,
  Link2,
  Map,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { formatPace } from '../data/mockRuns'
import { useAuth } from '../context/AuthContext'

const features = [
  {
    to: '/dashboard',
    badge: 'Runs Only KPIs',
    title: 'Run Performance Analytics',
    description:
      'Keep weekly mileage, aerobic efficiency, split consistency, and pace trends strictly run-only — while still viewing every sport logged on your Strava account.',
    icon: BarChart3,
    cta: 'Open Analytics Dashboard',
    metrics: [
      { label: '8-Wk Peak', value: '84.9 km' },
      { label: 'Avg Pace', value: '4:31 /km' },
      { label: 'Scope', value: 'Runs Only' },
    ],
  },
  {
    to: '/zones',
    badge: 'All-Sport Load',
    title: 'Multi-Sport HR & Pace Zones',
    description:
      'Account for every sport from Strava — runs, rides, swims, hikes, and strength — in your 5-zone aerobic load while keeping pace bands calibrated for running.',
    icon: Flame,
    cta: 'Explore Zone Training',
    metrics: [
      { label: 'Aerobic Share', value: '80%+' },
      { label: 'Sports', value: 'All Strava' },
      { label: 'Threshold HR', value: '168 bpm' },
    ],
  },
  {
    to: '/map-art',
    badge: 'Route Art Engine',
    title: 'GPS Route Art Generator',
    description:
      'Drop a shape or sketch onto any real city map — PaceLab snaps it to the closest runnable streets, scores the match, and exports a ready-to-run GPX file.',
    icon: Map,
    cta: 'Launch Route Art Studio',
    metrics: [
      { label: 'Routing', value: 'Real Streets' },
      { label: 'Input', value: 'Shapes / Draw' },
      { label: 'Export', value: 'GPX 1.1' },
    ],
  },
]

const workflowSteps = [
  {
    step: '01',
    title: 'Connect via Strava OAuth 2.0',
    description:
      'Read-only authorization pulls your run summaries, splits, heart rate streams, and GPS routes with zero posting or profile edits.',
  },
  {
    step: '02',
    title: 'Decode Pace & Zone Telemetry',
    description:
      'Automatically classify time-in-zone, spot aerobic drift across long runs, and compare block-over-block fitness progression.',
  },
  {
    step: '03',
    title: 'Snap Shapes to Real Streets',
    description:
      'Place or draw a shape over any city map to generate the closest runnable street match and export a GPX route for your watch.',
  },
]

export function LandingPage() {
  const { runs, activities, isConnected, isConfigured, connectWithStrava } = useAuth()
  const featuredRun = runs[0] ?? activities[0]

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 grid-backdrop">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-[440px] w-[440px] rounded-full bg-brand-500/15 blur-3xl"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-500/30 bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-mono font-semibold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                Built for Strava API v3 Integration
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
                Precision run telemetry &amp;{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-500 via-orange-400 to-rose-500">
                  minimalist GPS map art.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                PaceLab turns raw running activities into structured performance analytics,
                calibrated heart rate &amp; pace zone insights, and street-snapped GPS route art
                you can export as a runnable GPX file.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {!isConnected && isConfigured ? (
                  <>
                    <button
                      type="button"
                      onClick={connectWithStrava}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 transition-colors cursor-pointer"
                    >
                      <Link2 className="h-4 w-4" />
                      Connect with Strava
                    </button>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-surface-900 hover:border-brand-500/50 text-slate-900 dark:text-white font-semibold text-sm transition-colors"
                    >
                      Explore Dashboard
                      <ArrowRight className="h-4 w-4 text-brand-500" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 transition-colors"
                    >
                      Open Performance Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/map-art"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-surface-900 hover:border-brand-500/50 text-slate-900 dark:text-white font-semibold text-sm transition-colors"
                    >
                      <Map className="h-4 w-4 text-brand-500" />
                      Open Map Art Studio
                    </Link>
                  </>
                )}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Read-only Strava OAuth scopes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Interactive sample dataset live now
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Street-matched GPX route export
                </span>
              </div>
            </div>

            {/* Hero Live Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-surface-900/95 shadow-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                    <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Sample Telemetry &middot; {featuredRun.type}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {featuredRun.date}
                  </span>
                </div>

                {/* Stylized GPS Route Visual */}
                <div className="relative bg-slate-950 px-5 py-6 overflow-hidden">
                  <div className="absolute inset-0 opacity-20 grid-backdrop" />
                  <svg
                    viewBox="0 0 400 320"
                    className="w-full h-52 relative z-10"
                    role="img"
                    aria-label="Sample GPS running route trace"
                  >
                    <defs>
                      <linearGradient id="heroRouteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FF4D24" />
                        <stop offset="60%" stopColor="#FB923C" />
                        <stop offset="100%" stopColor="#F43F5E" />
                      </linearGradient>
                      <filter id="heroGlow">
                        <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                        <feMerge>
                          <feMergeNode in="coloredBlur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <path
                      d={featuredRun.svgPath}
                      fill="none"
                      stroke="url(#heroRouteGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.22"
                      filter="url(#heroGlow)"
                    />
                    <path
                      d={featuredRun.svgPath}
                      fill="none"
                      stroke="url(#heroRouteGrad)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={featuredRun.startPoint[0]}
                      cy={featuredRun.startPoint[1]}
                      r="5.5"
                      fill="#10B981"
                      stroke="#090B10"
                      strokeWidth="2"
                    />
                    <circle
                      cx={featuredRun.endPoint[0]}
                      cy={featuredRun.endPoint[1]}
                      r="5.5"
                      fill="#FF4D24"
                      stroke="#090B10"
                      strokeWidth="2"
                    />
                  </svg>

                  <div className="relative z-10 flex items-end justify-between mt-2">
                    <div>
                      <p className="text-sm font-semibold text-white">{featuredRun.name}</p>
                      <p className="text-xs font-mono text-slate-400">
                        {featuredRun.coordinatesLabel}
                      </p>
                    </div>
                    <Link
                      to="/map-art"
                      className="text-xs font-mono text-brand-400 hover:text-brand-300 inline-flex items-center gap-1"
                    >
                      Customize
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                {/* Telemetry Stats Footer */}
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-850 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Distance</p>
                      <p className="mt-0.5 text-lg font-bold metric-num text-slate-900 dark:text-white">
                        {featuredRun.distanceKm}
                        <span className="text-xs font-normal text-slate-500 ml-0.5">km</span>
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-850 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Avg Pace</p>
                      <p className="mt-0.5 text-lg font-bold metric-num text-slate-900 dark:text-white">
                        {formatPace(featuredRun.avgPaceSecPerKm)}
                        <span className="text-xs font-normal text-slate-500 ml-0.5">/km</span>
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-850 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Avg HR</p>
                      <p className="mt-0.5 text-lg font-bold metric-num text-brand-500">
                        {featuredRun.avgHr}
                        <span className="text-xs font-normal text-slate-500 ml-0.5">bpm</span>
                      </p>
                    </div>
                  </div>

                  {/* Mini Zone Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500 dark:text-slate-400 font-medium inline-flex items-center gap-1">
                        <HeartPulse className="h-3.5 w-3.5 text-brand-500" />
                        Zone Distribution
                      </span>
                      <span className="font-mono text-emerald-500 font-semibold">
                        72% Aerobic Z1–Z2
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-surface-800">
                      <div className="bg-sky-400" style={{ width: '8%' }} title="Z1 Recovery" />
                      <div className="bg-emerald-500" style={{ width: '64%' }} title="Z2 Endurance" />
                      <div className="bg-amber-400" style={{ width: '23%' }} title="Z3 Tempo" />
                      <div className="bg-brand-500" style={{ width: '5%' }} title="Z4 Threshold" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
            Core Modules
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Three focused tools for serious runners.
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400 text-base">
            Every module below is live in interactive preview mode so you can inspect the UX and
            data model before connecting your athlete account.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <Link
                key={feature.to}
                to={feature.to}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-6 flex flex-col justify-between hover:border-brand-500/50 hover:shadow-xl hover:shadow-brand-500/5 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="h-11 w-11 rounded-xl bg-brand-500/12 border border-brand-500/20 flex items-center justify-center text-brand-500">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-surface-850 text-slate-600 dark:text-slate-400">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {feature.description}
                  </p>

                  <div className="mt-6 grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    {feature.metrics.map((metric) => (
                      <div key={metric.label}>
                        <p className="text-[10px] font-mono uppercase text-slate-500">
                          {metric.label}
                        </p>
                        <p className="text-sm font-bold metric-num text-slate-900 dark:text-white mt-0.5">
                          {metric.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-sm font-semibold text-brand-600 dark:text-brand-400">
                  <span>{feature.cta}</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Strava Integration Readiness Section */}
      <section className="border-y border-slate-200 dark:border-slate-800/80 bg-white dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
                <Compass className="h-4 w-4" />
                Integration Architecture
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Designed to work seamlessly with Strava.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                PaceLab is an independent companion web application architected around the
                official Strava API v3. Token exchanges and secrets remain strictly server-side,
                and athlete data is never shared or resold.
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-surface-900 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Backend Token Exchange Only
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-surface-900 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <Zap className="h-4 w-4 text-brand-500" />
                  Compatible with Strava Activity Streams
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
              {workflowSteps.map((item) => (
                <div
                  key={item.step}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-surface-900"
                >
                  <span className="text-xs font-mono font-bold text-brand-500">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Transparent API Attribution Note */}
          <div className="mt-10 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-surface-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-brand-500/12 flex items-center justify-center text-brand-500 shrink-0">
                <Activity className="h-4 w-4" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">API Readiness Notice:</strong>{' '}
                Live &ldquo;Powered by Strava&rdquo; activity sync will activate as soon as OAuth
                credentials are approved. Review our{' '}
                <Link to="/privacy" className="text-brand-500 hover:underline">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/terms" className="text-brand-500 hover:underline">
                  Terms of Service
                </Link>{' '}
                for full data-handling details.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
