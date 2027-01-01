import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { formatPace } from '../data/mockRuns'
import { CITY_PRESETS, SHAPE_PRESETS } from '../services/mapArtEngine'
import { useAuth } from '../context/AuthContext'

const SPECIFICATIONS = [
  {
    parameter: 'Running pace & volume',
    detail: 'Calculated strictly from Run, TrailRun, and VirtualRun entries. Cycling, swimming, and gym sessions never skew weekly mileage or weighted pace.',
  },
  {
    parameter: 'Heart-rate zone load',
    detail: 'Sums Z1–Z5 minutes across every Strava sport so aerobic work on the bike, in the pool, or on trails counts toward total endurance load.',
  },
  {
    parameter: 'Training history depth',
    detail: 'Paginates up to one year of Strava activities with 8-week, 12-week, and 12-month running mileage views plus 30-day, 90-day, and 1-year zone windows.',
  },
  {
    parameter: 'Route art & GPX output',
    detail: 'Projects preset shapes or freehand drawings onto any city via OpenStreetMap foot routing, scores the street match, and exports GPX 1.1 files.',
  },
  {
    parameter: 'Account authorization',
    detail: 'Read-only Strava OAuth 2.0 (read, activity:read_all). Client secrets remain server-side; disconnecting revokes the token immediately.',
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

  const liveIndexSummary = useMemo(() => {
    const totalRunKm = runs.reduce((sum, r) => sum + r.distanceKm, 0)
    const totalZoneMins = activities.reduce(
      (sum, a) => sum + a.zones.z1 + a.zones.z2 + a.zones.z3 + a.zones.z4 + a.zones.z5,
      0,
    )
    const lowIntensityMins = activities.reduce((sum, a) => sum + a.zones.z1 + a.zones.z2, 0)
    const lowIntensityPct = Math.round((lowIntensityMins / Math.max(totalZoneMins, 1)) * 100)
    return {
      runCount: runs.length,
      totalRunKm: totalRunKm.toFixed(1),
      activityCount: activities.length,
      totalZoneMins,
      lowIntensityPct,
    }
  }, [runs, activities])

  const workspaces = [
    {
      numeral: 'I',
      to: '/dashboard',
      title: 'Run Performance Ledger',
      summary:
        'Weekly and annual running mileage charts, weighted run pace, aerobic efficiency, and per-kilometer split breakdowns—kept strictly separate from cross-training while your complete multi-sport log stays inspectable below.',
      figure: `${liveIndexSummary.totalRunKm} km`,
      caption: `${liveIndexSummary.runCount} logged runs`,
    },
    {
      numeral: 'II',
      to: '/zones',
      title: 'Multi-Sport Heart Rate & Pace Zones',
      summary:
        'Calibrate max heart rate and running threshold pace on one sheet. Every ride, swim, hike, and strength session contributes to your five-zone heart-rate distribution while pace bands stay tuned for running.',
      figure: `${liveIndexSummary.lowIntensityPct}% Z1–Z2`,
      caption: `${liveIndexSummary.totalZoneMins} min across ${liveIndexSummary.activityCount} sessions`,
    },
    {
      numeral: 'III',
      to: '/map-art',
      title: 'Street-Snapped Route Art',
      summary:
        'Place a geometric shape or draw freehand over any city street grid. PaceLab snaps the outline to runnable footpaths and roads, scores the silhouette fidelity, and exports a watch-ready GPX file.',
      figure: `${SHAPE_PRESETS.length} shapes · ${CITY_PRESETS.length} cities`,
      caption: 'Plus global city search & freehand draw',
    },
  ]

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8">
      {/* Band 1: Asymmetric Editorial Masthead + Cartographic GPS Plate */}
      <section className="grid lg:grid-cols-12 border-b border-rule">
        <div className="lg:col-span-7 py-14 sm:py-20 lg:pr-14 lg:border-r border-rule flex flex-col justify-between gap-12">
          <div className="space-y-8">
            <h1 className="font-editorial font-normal text-[48px] sm:text-[68px] lg:text-[82px] leading-[0.94] tracking-[-0.035em] text-ink">
              Measure the runs.
              <br />
              Count <em className="italic text-accent">every</em> beat.
            </h1>

            <p className="text-base sm:text-[18px] text-muted max-w-xl leading-[1.7]">
              PaceLab reads your Strava log without muddying the numbers. Running mileage, splits,
              and weighted pace stay strictly run-only, while rides, swims, hikes, and strength
              sessions feed your true five-zone heart-rate load.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-6">
              {!isConnected && isConfigured ? (
                <button
                  type="button"
                  onClick={connectWithStrava}
                  className="inline-flex items-center gap-3 px-6 py-3.5 bg-accent hover:bg-accent-hover text-surface text-sm font-medium tracking-[0.01em] transition-colors duration-150 cursor-pointer"
                >
                  Connect with Strava
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-3 px-6 py-3.5 bg-accent hover:bg-accent-hover text-surface text-sm font-medium tracking-[0.01em] transition-colors duration-150"
                >
                  Open Performance Ledger
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <Link
                to={isConnected ? '/map-art' : '/dashboard'}
                className="inline-flex items-center gap-1.5 text-sm text-ink border-b border-ink pb-0.5 hover:text-accent hover:border-accent transition-colors duration-150"
              >
                {isConnected ? 'Open Route Art Studio' : 'Inspect sample data'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="pt-8 border-t border-rule grid grid-cols-3 gap-6 text-xs">
            <div>
              <p className="metric-num text-faint">Authorization</p>
              <p className="mt-1 font-medium text-ink">Read-only OAuth 2.0</p>
            </div>
            <div>
              <p className="metric-num text-faint">Run metrics</p>
              <p className="mt-1 font-medium text-ink">Strictly run activities</p>
            </div>
            <div>
              <p className="metric-num text-faint">Zone load</p>
              <p className="mt-1 font-medium text-ink">All Strava sports</p>
            </div>
          </div>
        </div>

        {/* Right Plate: Frameless Cartographic Specimen */}
        <div className="lg:col-span-5 py-12 lg:py-16 lg:pl-12 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-rule metric-num text-[11px] text-muted">
              <span>
                {isConnected ? 'Latest run' : 'Sample trace'} &mdash; {featuredRun.sportLabel}
              </span>
              <span>{featuredRun.date}</span>
            </div>

            <div className="relative py-4">
              <svg
                viewBox="0 0 400 300"
                className="w-full h-56 text-ink"
                role="img"
                aria-label={`GPS route drawing for ${featuredRun.name}`}
              >
                {/* Cartographic corner registration ticks */}
                <path
                  d="M 12 24 L 12 12 L 24 12 M 376 12 L 388 12 L 388 24 M 12 276 L 12 288 L 24 288 M 376 288 L 388 288 L 388 276"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
                <line
                  x1="200"
                  y1="18"
                  x2="200"
                  y2="282"
                  stroke="currentColor"
                  strokeOpacity="0.09"
                  strokeDasharray="2 6"
                />
                <line
                  x1="18"
                  y1="150"
                  x2="382"
                  y2="150"
                  stroke="currentColor"
                  strokeOpacity="0.09"
                  strokeDasharray="2 6"
                />
                <path
                  d={featuredRun.svgPath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.75"
                  strokeLinecap="square"
                  strokeLinejoin="round"
                />
                <rect
                  x={featuredRun.startPoint[0] - 4}
                  y={featuredRun.startPoint[1] - 4}
                  width="8"
                  height="8"
                  fill="currentColor"
                />
                <circle
                  cx={featuredRun.endPoint[0]}
                  cy={featuredRun.endPoint[1]}
                  r="4"
                  fill="var(--accent)"
                />
              </svg>
            </div>

            <div className="flex items-baseline justify-between gap-4 pt-3 border-t border-rule">
              <Link
                to={`/activity/${featuredRun.id}`}
                className="font-editorial text-xl tracking-[-0.02em] truncate hover:text-accent transition-colors duration-150 inline-flex items-center gap-1.5"
              >
                <span className="truncate">{featuredRun.name}</span>
                <ArrowUpRight className="h-4 w-4 text-accent shrink-0" />
              </Link>
              <p className="metric-num text-[11px] text-faint shrink-0">
                {featuredRun.coordinatesLabel}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-3 border-y border-rule divide-x divide-rule">
              <div className="py-4 pr-3">
                <p className="text-xs text-faint">Distance</p>
                <p className="mt-1.5 metric-num text-2xl font-medium tracking-[-0.02em]">
                  {featuredRun.distanceKm}
                  <span className="text-xs text-faint ml-1">km</span>
                </p>
              </div>
              <div className="py-4 px-3">
                <p className="text-xs text-faint">Avg pace</p>
                <p className="mt-1.5 metric-num text-2xl font-medium tracking-[-0.02em]">
                  {formatPace(featuredRun.avgPaceSecPerKm)}
                  <span className="text-xs text-faint ml-0.5">/km</span>
                </p>
              </div>
              <div className="py-4 pl-3">
                <p className="text-xs text-faint">Avg HR</p>
                <p className="mt-1.5 metric-num text-2xl font-medium tracking-[-0.02em] text-accent">
                  {featuredRun.avgHr}
                  <span className="text-xs text-faint ml-1">bpm</span>
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-muted">Heart-rate distribution (Z1–Z5)</span>
                <span className="metric-num text-ink font-medium">{aerobicPct}% aerobic</span>
              </div>
              <div className="h-2.5 w-full flex bg-ink/8">
                <div
                  className="bg-ink/18"
                  style={{ width: `${(featuredRun.zones.z1 / zTotal) * 100}%` }}
                  title={`Z1: ${featuredRun.zones.z1} min`}
                />
                <div
                  className="bg-ink/38"
                  style={{ width: `${(featuredRun.zones.z2 / zTotal) * 100}%` }}
                  title={`Z2: ${featuredRun.zones.z2} min`}
                />
                <div
                  className="bg-ink/64"
                  style={{ width: `${(featuredRun.zones.z3 / zTotal) * 100}%` }}
                  title={`Z3: ${featuredRun.zones.z3} min`}
                />
                <div
                  className="bg-ink"
                  style={{ width: `${(featuredRun.zones.z4 / zTotal) * 100}%` }}
                  title={`Z4: ${featuredRun.zones.z4} min`}
                />
                <div
                  className="bg-accent"
                  style={{ width: `${(featuredRun.zones.z5 / zTotal) * 100}%` }}
                  title={`Z5: ${featuredRun.zones.z5} min`}
                />
              </div>
              <div className="flex justify-between metric-num text-[10px] text-faint">
                <span>Z1 Recovery</span>
                <span>Z2</span>
                <span>Z3</span>
                <span>Z4</span>
                <span className="text-accent">Z5 Max</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Asymmetric Editorial Thesis & Structured Specification Table */}
      <section className="grid lg:grid-cols-12 border-b border-rule py-16 sm:py-20 gap-10 lg:gap-12">
        <div className="lg:col-span-5 space-y-5">
          <h2 className="font-editorial font-normal text-3xl sm:text-[44px] leading-[1.05] tracking-[-0.03em]">
            Separate running speed from total physiological load.
          </h2>
          <p className="text-sm sm:text-base text-muted leading-[1.75] max-w-md">
            Most training trackers either lump cycling kilometers into your weekly distance or
            ignore cross-training completely. PaceLab splits those two questions cleanly so neither
            chart lies to you.
          </p>
        </div>

        <div className="lg:col-span-7 border-t border-rule">
          <dl className="divide-y divide-rule">
            {SPECIFICATIONS.map((spec) => (
              <div
                key={spec.parameter}
                className="py-5 grid sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
              >
                <dt className="sm:col-span-4 text-sm font-medium text-ink">{spec.parameter}</dt>
                <dd className="sm:col-span-8 text-sm text-muted leading-[1.65]">{spec.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Band 3: Oversized Typographic Directory of Real Workspaces */}
      <section className="py-16 sm:py-20 border-b border-rule">
        <div className="flex items-baseline justify-between pb-6 border-b border-rule">
          <h2 className="font-editorial font-normal text-2xl sm:text-3xl tracking-[-0.025em]">
            Three focused instruments
          </h2>
          <span className="metric-num text-xs text-faint">
            {isConnected ? 'Live Strava totals' : 'Interactive sample totals'}
          </span>
        </div>

        <div className="divide-y divide-rule">
          {workspaces.map((ws) => (
            <Link
              key={ws.to}
              to={ws.to}
              className="group grid md:grid-cols-12 gap-5 py-9 transition-colors duration-150 items-baseline"
            >
              <div className="md:col-span-1 font-editorial italic text-3xl sm:text-4xl text-accent leading-none">
                {ws.numeral}.
              </div>

              <div className="md:col-span-4">
                <h3 className="font-editorial font-normal text-2xl sm:text-[32px] leading-[1.1] tracking-[-0.025em] group-hover:text-accent transition-colors duration-150">
                  {ws.title}
                </h3>
              </div>

              <p className="md:col-span-4 text-sm text-muted leading-[1.7]">{ws.summary}</p>

              <div className="md:col-span-3 flex md:flex-col md:items-end justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 metric-num text-sm font-medium text-ink group-hover:text-accent transition-colors duration-150">
                  {ws.figure}
                  <ArrowUpRight className="h-4 w-4 text-accent" />
                </span>
                <span className="text-xs text-faint md:text-right">{ws.caption}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Band 4: Print Colophon on Strava Data Handling */}
      <section className="pt-12 grid md:grid-cols-12 gap-6 items-baseline text-sm">
        <div className="md:col-span-8 text-muted leading-[1.7]">
          <span className="font-medium text-ink mr-2">Strava API handling:</span>
          OAuth client secrets stay strictly server-side, access tokens can be revoked in one click
          from the navigation bar, and athlete telemetry is never sold, shared, or shown to other
          users.
        </div>
        <div className="md:col-span-4 flex md:justify-end gap-6 text-xs font-mono">
          <Link
            to="/privacy"
            className="text-ink underline underline-offset-4 hover:text-accent transition-colors duration-150"
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            className="text-ink underline underline-offset-4 hover:text-accent transition-colors duration-150"
          >
            Terms of Service
          </Link>
        </div>
      </section>
    </div>
  )
}
