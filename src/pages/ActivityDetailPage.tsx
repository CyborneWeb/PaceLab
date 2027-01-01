import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Share2,
} from 'lucide-react'
import { ActivityShareModal } from '../components/ActivityShareModal'
import {
  formatActivityPrimaryMetric,
  formatDuration,
  formatPace,
  type ActivityItem,
} from '../data/mockRuns'
import { buildGpxXml } from '../services/mapArtEngine'
import { useAuth } from '../context/AuthContext'

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

const ZONE_ROWS = [
  { key: 'z1' as const, label: 'Z1', name: 'Active Recovery', barClass: 'bg-ink/18' },
  { key: 'z2' as const, label: 'Z2', name: 'Aerobic Endurance', barClass: 'bg-ink/38' },
  { key: 'z3' as const, label: 'Z3', name: 'Aerobic Tempo', barClass: 'bg-ink/64' },
  { key: 'z4' as const, label: 'Z4', name: 'Lactate Threshold', barClass: 'bg-ink' },
  { key: 'z5' as const, label: 'Z5', name: 'VO2 Max Speed', barClass: 'bg-accent' },
]

function ActivityGpsMap({ gpsPath }: { gpsPath: Array<[number, number]> }) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!containerRef.current || gpsPath.length < 2) return

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    })

    L.tileLayer(OSM_TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    const line = L.polyline(gpsPath, {
      color: '#C83219',
      weight: 3.5,
      opacity: 1,
      lineJoin: 'miter',
      lineCap: 'square',
    }).addTo(map)

    L.circleMarker(gpsPath[0], {
      radius: 5,
      color: '#F5F2EA',
      fillColor: '#141311',
      fillOpacity: 1,
      weight: 2,
    })
      .bindTooltip('Start', { direction: 'top' })
      .addTo(map)

    L.circleMarker(gpsPath[gpsPath.length - 1], {
      radius: 5,
      color: '#F5F2EA',
      fillColor: '#C83219',
      fillOpacity: 1,
      weight: 2,
    })
      .bindTooltip('Finish', { direction: 'top' })
      .addTo(map)

    map.fitBounds(line.getBounds(), { padding: [28, 28] })

    return () => {
      map.remove()
    }
  }, [gpsPath])

  return (
    <div className="relative pacelab-map border border-rule">
      <div ref={containerRef} className="w-full h-[360px] sm:h-[400px] z-0" />
      <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-4 px-3 py-1.5 bg-surface border border-rule font-mono text-[10px]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 bg-ink" />
          Start
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 bg-accent" />
          Finish
        </span>
      </div>
    </div>
  )
}

function ElevationChart({ profile, distanceKm }: { profile: number[]; distanceKm: number }) {
  const { linePoints, areaPoints, minElev, maxElev } = useMemo(() => {
    const safe = profile.length >= 2 ? profile : [0, 0]
    const minVal = Math.min(...safe)
    const maxVal = Math.max(...safe)
    const span = Math.max(maxVal - minVal, 10)
    const width = 420
    const height = 132
    const padTop = 14
    const padBottom = 18

    const coords = safe.map((val, idx) => {
      const x = (idx / Math.max(safe.length - 1, 1)) * width
      const norm = (val - minVal) / span
      const y = height - padBottom - norm * (height - padTop - padBottom)
      return [Number(x.toFixed(1)), Number(y.toFixed(1))] as [number, number]
    })

    const line = coords.map(([x, y]) => `${x},${y}`).join(' ')
    const area = `0,${height - padBottom} ${line} ${width},${height - padBottom}`
    return { linePoints: line, areaPoints: area, minElev: minVal, maxElev: maxVal }
  }, [profile])

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-muted">Elevation contour</span>
        <span className="metric-num text-faint">
          {minElev} m &ndash; {maxElev} m
        </span>
      </div>
      <div className="border-y border-rule py-3">
        <svg
          viewBox="0 0 420 132"
          className="w-full h-32 text-ink"
          role="img"
          aria-label="Activity elevation profile"
        >
          <line
            x1="0"
            y1="14"
            x2="420"
            y2="14"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="2 5"
          />
          <line
            x1="0"
            y1="64"
            x2="420"
            y2="64"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="2 5"
          />
          <line
            x1="0"
            y1="114"
            x2="420"
            y2="114"
            stroke="currentColor"
            strokeOpacity="0.2"
          />
          <polygon points={areaPoints} fill="currentColor" fillOpacity="0.07" />
          <polyline
            points={linePoints}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinejoin="miter"
          />
        </svg>
      </div>
      <div className="flex justify-between metric-num text-[10px] text-faint">
        <span>0.0 km</span>
        {distanceKm > 0 && <span>{(distanceKm / 2).toFixed(1)} km</span>}
        <span>{distanceKm > 0 ? `${distanceKm.toFixed(1)} km` : 'End'}</span>
      </div>
    </div>
  )
}

export function ActivityDetailPage() {
  const { activityId } = useParams<{ activityId: string }>()
  const { activities, dataSource, loadActivityDetail } = useAuth()
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [detailNotice, setDetailNotice] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)

  const currentIndex = useMemo(
    () => activities.findIndex((a) => a.id === activityId),
    [activities, activityId],
  )
  const activity: ActivityItem | undefined =
    currentIndex >= 0 ? activities[currentIndex] : undefined

  const prevActivity = currentIndex > 0 ? activities[currentIndex - 1] : undefined
  const nextActivity =
    currentIndex >= 0 && currentIndex < activities.length - 1
      ? activities[currentIndex + 1]
      : undefined

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [activityId])

  useEffect(() => {
    if (!activity || !activity.stravaId || activity.hasOfficialSplits) {
      setIsLoadingDetail(false)
      setDetailNotice(null)
      return
    }

    let cancelled = false
    setIsLoadingDetail(true)
    setDetailNotice(null)

    loadActivityDetail(activity.id)
      .catch((err) => {
        if (!cancelled) {
          setDetailNotice(
            err instanceof Error ? err.message : 'Showing summary Strava metrics for this session.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingDetail(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activity?.id, activity?.stravaId, activity?.hasOfficialSplits, loadActivityDetail])

  if (!activity) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-20 space-y-6">
        <h1 className="font-editorial text-4xl tracking-[-0.03em]">Activity not found</h1>
        <p className="text-sm text-muted leading-relaxed">
          This session is not in the currently loaded activity log. If it belongs to a Strava
          account, connect Strava or return to your performance ledger.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-surface text-xs font-medium transition-colors duration-150"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Performance Ledger
        </Link>
      </div>
    )
  }

  const totalZoneMins = Math.max(
    activity.zones.z1 +
      activity.zones.z2 +
      activity.zones.z3 +
      activity.zones.z4 +
      activity.zones.z5,
    1,
  )
  const lowIntensityPct = Math.round(
    ((activity.zones.z1 + activity.zones.z2) / totalZoneMins) * 100,
  )
  const highIntensityPct = 100 - lowIntensityPct

  const fastestSplit =
    activity.splits.length > 0 ? Math.min(...activity.splits.map((s) => s.paceSec)) : 0
  const slowestSplit =
    activity.splits.length > 0 ? Math.max(...activity.splits.map((s) => s.paceSec)) : 0

  const hasElevationVariance =
    activity.elevationGainM > 0 ||
    (activity.elevationProfile.length >= 2 &&
      Math.max(...activity.elevationProfile) - Math.min(...activity.elevationProfile) > 0)

  const handleExportGpx = () => {
    if (!activity.gpsPath || activity.gpsPath.length < 2) return
    const gpx = buildGpxXml(activity.name, activity.gpsPath)
    const blob = new Blob([gpx], { type: 'application/gpx+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activity.date}-${activity.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.gpx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const specs: Array<{ label: string; value: string }> = [
    { label: 'Sport classification', value: `${activity.sportLabel} (${activity.sportType})` },
    { label: 'Session type', value: activity.type },
    {
      label: 'Ledger scope',
      value: activity.isRun ? 'Run KPIs + Multi-sport Zones' : 'Multi-sport Zones only',
    },
    ...(activity.elapsedTimeSec && activity.elapsedTimeSec !== activity.movingTimeSec
      ? [{ label: 'Elapsed time', value: formatDuration(activity.elapsedTimeSec) }]
      : []),
    ...(activity.cadenceSpm > 0
      ? [
          {
            label: 'Average cadence',
            value: `${activity.cadenceSpm} ${activity.isRun ? 'spm' : 'rpm'}`,
          },
        ]
      : []),
    ...(activity.isRun && activity.aerobicEfficiency > 0
      ? [{ label: 'Aerobic efficiency', value: activity.aerobicEfficiency.toFixed(2) }]
      : []),
    ...(activity.averageWatts
      ? [{ label: 'Average power', value: `${activity.averageWatts} W` }]
      : []),
    ...(activity.calories ? [{ label: 'Energy output', value: `${activity.calories} kcal` }] : []),
    ...(activity.sufferScore
      ? [{ label: 'Relative effort', value: String(activity.sufferScore) }]
      : []),
    ...(activity.gearName ? [{ label: 'Equipment', value: activity.gearName }] : []),
    ...(activity.deviceName ? [{ label: 'Recording device', value: activity.deviceName }] : []),
  ]

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 space-y-12">
      {/* Top Utility Navigation Bar */}
      <div className="pb-5 border-b border-rule flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-muted hover:text-ink transition-colors duration-150"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Performance Ledger
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-accent hover:bg-accent-hover text-surface transition-colors duration-150 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>

          {activity.gpsPath && activity.gpsPath.length >= 2 && (
            <button
              type="button"
              onClick={handleExportGpx}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rule text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export GPX
            </button>
          )}

          {activity.stravaId && (
            <a
              href={`https://www.strava.com/activities/${activity.stravaId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-rule text-muted hover:border-accent hover:text-accent transition-colors duration-150"
            >
              View on Strava
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}

          <div className="inline-flex border border-rule divide-x divide-rule">
            {prevActivity ? (
              <Link
                to={`/activity/${prevActivity.id}`}
                title={`Newer: ${prevActivity.name}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-muted hover:text-ink transition-colors duration-150"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Newer
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-faint opacity-50">
                <ChevronLeft className="h-3.5 w-3.5" />
                Newer
              </span>
            )}
            {nextActivity ? (
              <Link
                to={`/activity/${nextActivity.id}`}
                title={`Older: ${nextActivity.name}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-muted hover:text-ink transition-colors duration-150"
              >
                Older
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-faint opacity-50">
                Older
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Activity Title & Metadata Header */}
      <header className="pb-8 border-b border-rule space-y-4">
        <div className="flex flex-wrap items-center gap-3 metric-num text-xs">
          <span
            className={`px-2 py-0.5 border ${
              activity.isRun ? 'border-accent text-accent' : 'border-rule text-muted'
            }`}
          >
            {activity.sportLabel}
          </span>
          <span className="text-muted">{activity.date}</span>
          <span className="text-faint">&middot;</span>
          <span className="text-muted">{activity.location}</span>
          <span className="text-faint">&middot;</span>
          <span className="text-faint">{activity.coordinatesLabel}</span>
          {isLoadingDetail && (
            <span className="inline-flex items-center gap-1.5 text-accent ml-auto">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading Strava splits &amp; metadata
            </span>
          )}
        </div>

        <h1 className="font-editorial font-normal text-4xl sm:text-5xl lg:text-[60px] leading-[0.98] tracking-[-0.03em]">
          {activity.name}
        </h1>

        {activity.description && (
          <p className="text-sm sm:text-base text-muted max-w-3xl leading-[1.7] pt-1">
            {activity.description}
          </p>
        )}

        {detailNotice && (
          <p className="metric-num text-xs text-faint">{detailNotice}</p>
        )}
      </header>

      {/* Core 5-Column Telemetry Strip */}
      <section
        aria-label="Session telemetry"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-b border-rule pb-10 gap-y-8 lg:divide-x divide-rule"
      >
        <div className="lg:pr-6">
          <p className="text-xs text-faint">Distance</p>
          <p className="mt-2 font-editorial text-4xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">
              {activity.distanceKm > 0 ? activity.distanceKm.toFixed(2) : 'Indoor'}
            </span>
            {activity.distanceKm > 0 && (
              <span className="text-xs font-mono text-faint ml-1">km</span>
            )}
          </p>
        </div>

        <div className="pl-5 lg:px-6">
          <p className="text-xs text-faint">Moving time</p>
          <p className="mt-2 font-editorial text-4xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">{formatDuration(activity.movingTimeSec)}</span>
          </p>
        </div>

        <div className="lg:px-6">
          <p className="text-xs text-faint">
            {activity.isRun ? 'Average pace' : activity.sportCategory === 'Swim' ? 'Swim pace' : 'Average speed'}
          </p>
          <p className="mt-2 font-editorial text-4xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">
              {formatActivityPrimaryMetric(activity).split(' ')[0]}
            </span>
            <span className="text-xs font-mono text-faint ml-1">
              {formatActivityPrimaryMetric(activity).split(' ').slice(1).join(' ')}
            </span>
          </p>
        </div>

        <div className="pl-5 sm:pl-0 lg:px-6">
          <p className="text-xs text-faint">Heart rate (avg / max)</p>
          <p className="mt-2 font-editorial text-4xl tracking-[-0.03em] leading-none text-accent">
            <span className="metric-num font-normal">{activity.avgHr}</span>
            <span className="text-sm font-mono text-faint ml-1">/ {activity.maxHr}</span>
          </p>
          {!activity.hasHeartRate && (
            <p className="mt-1.5 metric-num text-[10px] text-faint">Estimated from sport</p>
          )}
        </div>

        <div className="lg:pl-6">
          <p className="text-xs text-faint">Elevation gain</p>
          <p className="mt-2 font-editorial text-4xl tracking-[-0.03em] leading-none">
            <span className="metric-num font-normal">{activity.elevationGainM}</span>
            <span className="text-xs font-mono text-faint ml-1">m</span>
          </p>
        </div>
      </section>

      {/* Asymmetric 7/5 Route Plate & Elevation / Specification Split */}
      <section className="grid lg:grid-cols-12 border-b border-rule pb-12 gap-10 lg:gap-0">
        {/* Left: Interactive Map or Cartographic SVG Plate */}
        <div className="lg:col-span-7 lg:pr-10 lg:border-r border-rule space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-editorial text-2xl sm:text-[28px] tracking-[-0.025em]">
              {activity.gpsPath && activity.gpsPath.length >= 2
                ? 'Recorded GPS route'
                : activity.distanceKm > 0
                  ? 'Route trace plate'
                  : 'Indoor session'}
            </h2>
            <span className="metric-num text-xs text-faint">
              {activity.gpsPath && activity.gpsPath.length >= 2
                ? `${activity.gpsPath.length} GPS points`
                : dataSource === 'mock'
                  ? 'Sample trace geometry'
                  : 'No GPS stream'}
            </span>
          </div>

          {activity.gpsPath && activity.gpsPath.length >= 2 ? (
            <ActivityGpsMap gpsPath={activity.gpsPath} />
          ) : activity.distanceKm > 0 ? (
            <div className="border border-rule p-6 space-y-4">
              <svg
                viewBox="0 0 400 300"
                className="w-full h-72 sm:h-80 text-ink"
                role="img"
                aria-label={`Route trace for ${activity.name}`}
              >
                <path
                  d="M 12 24 L 12 12 L 24 12 M 376 12 L 388 12 L 388 24 M 12 276 L 12 288 L 24 288 M 376 288 L 388 288 L 388 276"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
                <line
                  x1="200"
                  y1="16"
                  x2="200"
                  y2="284"
                  stroke="currentColor"
                  strokeOpacity="0.09"
                  strokeDasharray="2 6"
                />
                <line
                  x1="16"
                  y1="150"
                  x2="384"
                  y2="150"
                  stroke="currentColor"
                  strokeOpacity="0.09"
                  strokeDasharray="2 6"
                />
                <path
                  d={activity.svgPath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="square"
                  strokeLinejoin="round"
                />
                <rect
                  x={activity.startPoint[0] - 4.5}
                  y={activity.startPoint[1] - 4.5}
                  width="9"
                  height="9"
                  fill="currentColor"
                />
                <circle
                  cx={activity.endPoint[0]}
                  cy={activity.endPoint[1]}
                  r="4.5"
                  fill="var(--accent)"
                />
              </svg>
              <div className="flex items-center justify-between pt-3 border-t border-rule metric-num text-[11px] text-faint">
                <span>{activity.coordinatesLabel}</span>
                <span className="inline-flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 bg-ink" />
                    Start
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 bg-accent" />
                    Finish
                  </span>
                </span>
              </div>
            </div>
          ) : (
            <div className="border border-rule p-8 space-y-3">
              <p className="font-editorial text-2xl tracking-[-0.02em]">
                Stationary / indoor training log
              </p>
              <p className="text-sm text-muted leading-relaxed max-w-md">
                This {activity.sportLabel.toLowerCase()} session has no outdoor GPS trace. Its
                duration and heart-rate distribution are still included in your multi-sport zone
                load.
              </p>
            </div>
          )}
        </div>

        {/* Right: Elevation Profile & Session Specification Table */}
        <div className="lg:col-span-5 lg:pl-10 flex flex-col justify-between gap-8">
          {hasElevationVariance && (
            <ElevationChart profile={activity.elevationProfile} distanceKm={activity.distanceKm} />
          )}

          <div className="space-y-3">
            <h2 className="font-editorial text-2xl tracking-[-0.02em]">Session ledger</h2>
            <dl className="border-t border-rule divide-y divide-rule text-sm">
              {specs.map((row) => (
                <div key={row.label} className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-xs text-faint">{row.label}</dt>
                  <dd className="metric-num text-xs font-medium text-ink text-right">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Heart-Rate Zone Distribution */}
      <section className="space-y-6 border-b border-rule pb-12">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl tracking-[-0.025em]">
              Heart-rate zone distribution
            </h2>
            <p className="mt-1 text-xs text-muted">
              {lowIntensityPct}% low intensity (Z1–Z2) &middot; {highIntensityPct}% moderate–high
              (Z3–Z5)
            </p>
          </div>
          <Link
            to="/zones"
            className="inline-flex items-center gap-1 metric-num text-xs text-accent hover:underline underline-offset-4"
          >
            Calibrate zones
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="h-3 w-full flex bg-ink/8">
          {ZONE_ROWS.map((z) => {
            const mins = activity.zones[z.key]
            const pct = (mins / totalZoneMins) * 100
            return (
              <div
                key={z.key}
                className={z.barClass}
                style={{ width: `${pct}%` }}
                title={`${z.label} ${z.name}: ${mins} min`}
              />
            )
          })}
        </div>

        <div className="grid sm:grid-cols-5 border-y border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
          {ZONE_ROWS.map((z) => {
            const mins = activity.zones[z.key]
            const pct = Math.round((mins / totalZoneMins) * 100)
            return (
              <div key={z.key} className="py-4 sm:px-4 first:sm:pl-0 last:sm:pr-0 space-y-1.5">
                <div className="flex items-center justify-between metric-num text-xs">
                  <span className={z.key === 'z5' ? 'text-accent font-medium' : 'font-medium'}>
                    {z.label}
                  </span>
                  <span className="text-faint">{pct}%</span>
                </div>
                <p className="text-xs text-muted">{z.name}</p>
                <p className="metric-num text-lg font-medium">{mins} min</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Kilometer Splits Table */}
      {activity.splits.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl tracking-[-0.025em]">
                Kilometer splits
              </h2>
              <p className="mt-1 text-xs text-muted">
                {activity.hasOfficialSplits
                  ? 'Official metric splits from Strava.'
                  : dataSource === 'strava'
                    ? 'Summary split estimate.'
                    : 'Sample kilometer splits.'}{' '}
                Fastest kilometer highlighted in vermilion ({formatPace(fastestSplit)} /km).
              </p>
            </div>
            <span className="metric-num text-xs text-faint">
              {activity.splits.length} splits
            </span>
          </div>

          <div className="overflow-x-auto border-y border-rule">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule font-mono text-[11px] text-faint">
                <tr>
                  <th className="py-3 pr-4 font-normal w-20">Split</th>
                  <th className="px-4 py-3 font-normal">Relative speed</th>
                  <th className="px-4 py-3 font-normal text-right w-28">Pace</th>
                  <th className="px-4 py-3 font-normal text-right w-24">Avg HR</th>
                  <th className="pl-4 py-3 font-normal text-right w-24">Elev &Delta;</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule metric-num text-xs">
                {activity.splits.map((split) => {
                  const range = Math.max(slowestSplit - fastestSplit, 12)
                  const speedPct = Math.max(
                    24,
                    Math.min(
                      100,
                      Math.round(100 - ((split.paceSec - fastestSplit) / range) * 65),
                    ),
                  )
                  const isFastest = split.paceSec === fastestSplit
                  return (
                    <tr key={split.km}>
                      <td className="py-3 pr-4 text-faint">
                        KM {String(split.km).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-2 w-full max-w-md bg-ink/8">
                          <div
                            className={isFastest ? 'h-full bg-accent' : 'h-full bg-ink/70'}
                            style={{ width: `${speedPct}%` }}
                          />
                        </div>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-medium ${
                          isFastest ? 'text-accent' : 'text-ink'
                        }`}
                      >
                        {formatPace(split.paceSec)} /km
                      </td>
                      <td className="px-4 py-3 text-right text-muted">{split.avgHr} bpm</td>
                      <td className="pl-4 py-3 text-right text-muted">
                        {split.elevationDelta > 0
                          ? `+${split.elevationDelta} m`
                          : `${split.elevationDelta} m`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {shareOpen && (
        <ActivityShareModal activity={activity} onClose={() => setShareOpen(false)} />
      )}
    </div>
  )
}
