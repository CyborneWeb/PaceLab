import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  Gauge,
  HeartPulse,
  ListChecks,
  Loader2,
  Map,
  MapPin,
  Mountain,
  Route,
  Share2,
  Timer,
} from 'lucide-react'
import { ActivityShareModal } from '../components/ActivityShareModal'
import { SportIcon } from '../components/SportIcon'
import { EASE_OUT_EXPO, PageShell } from '../components/MotionPrimitives'
import {
  formatActivityPrimaryMetric,
  formatDuration,
  formatPace,
  type ActivityItem,
} from '../data/mockRuns'
import { buildGpxXml } from '../services/mapArtEngine'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

const ZONE_ROWS = [
  { key: 'z1' as const, label: 'Z1', nameEn: 'Active Recovery', nameSl: 'Aktivna regeneracija', barClass: 'bg-slate-400', dotClass: 'bg-slate-400' },
  { key: 'z2' as const, label: 'Z2', nameEn: 'Aerobic Endurance', nameSl: 'Aerobna vzdržljivost', barClass: 'bg-emerald-500', dotClass: 'bg-emerald-500' },
  { key: 'z3' as const, label: 'Z3', nameEn: 'Aerobic Tempo', nameSl: 'Aerobni tempo', barClass: 'bg-amber-500', dotClass: 'bg-amber-500' },
  { key: 'z4' as const, label: 'Z4', nameEn: 'Lactate Threshold', nameSl: 'Laktatni prag', barClass: 'bg-accent', dotClass: 'bg-accent' },
  { key: 'z5' as const, label: 'Z5', nameEn: 'VO2 Max Speed', nameSl: 'VO2 Max hitrost', barClass: 'bg-rose-600', dotClass: 'bg-rose-600' },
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
      color: '#E5481F',
      weight: 4,
      opacity: 1,
      lineJoin: 'round',
      lineCap: 'round',
    }).addTo(map)

    L.circleMarker(gpsPath[0], {
      radius: 5.5,
      color: '#FFFFFF',
      fillColor: '#10B981',
      fillOpacity: 1,
      weight: 2,
    })
      .bindTooltip('Start', { direction: 'top' })
      .addTo(map)

    L.circleMarker(gpsPath[gpsPath.length - 1], {
      radius: 5.5,
      color: '#FFFFFF',
      fillColor: '#E5481F',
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
    <div className="relative pacelab-map rounded-[12px] overflow-hidden border border-rule">
      <div ref={containerRef} className="w-full h-[360px] sm:h-[400px] z-0" />
      <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-3.5 px-3 py-1.5 rounded-[8px] bg-elevated/95 backdrop-blur-sm border border-rule font-mono text-[10px]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Start
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" />
          Finish
        </span>
      </div>
    </div>
  )
}

function ElevationChart({
  profile,
  distanceKm,
  title,
  endLabel,
}: {
  profile: number[]
  distanceKm: number
  title: string
  endLabel: string
}) {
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
        <span className="font-semibold text-ink">{title}</span>
        <span className="metric-num text-faint">
          {minElev} m &ndash; {maxElev} m
        </span>
      </div>
      <div className="app-inset p-3">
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
            strokeOpacity="0.08"
            strokeDasharray="2 5"
          />
          <line
            x1="0"
            y1="64"
            x2="420"
            y2="64"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeDasharray="2 5"
          />
          <line
            x1="0"
            y1="114"
            x2="420"
            y2="114"
            stroke="currentColor"
            strokeOpacity="0.16"
          />
          <polygon points={areaPoints} fill="var(--accent)" fillOpacity="0.1" />
          <motion.polyline
            points={linePoints}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
          />
        </svg>
      </div>
      <div className="flex justify-between metric-num text-[10px] text-faint">
        <span>0.0 km</span>
        {distanceKm > 0 && <span>{(distanceKm / 2).toFixed(1)} km</span>}
        <span>{distanceKm > 0 ? `${distanceKm.toFixed(1)} km` : endLabel}</span>
      </div>
    </div>
  )
}

export function ActivityDetailPage() {
  const { activityId } = useParams<{ activityId: string }>()
  const { activities, dataSource, loadActivityDetail } = useAuth()
  const { bi, workoutTypeLabel } = useLanguage()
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
      <PageShell className="max-w-3xl mx-auto px-5 py-20 space-y-5">
        <h1 className="text-3xl font-bold tracking-[-0.03em]">
          {bi('Activity not found', 'Aktivnost ni bila najdena')}
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          {bi(
            'This session is not in the currently loaded activity log.',
            'Ta trening ni v trenutno naloženem dnevniku aktivnosti.',
          )}
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {bi('Back to Performance', 'Nazaj na analitiko')}
        </Link>
      </PageShell>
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
    { label: bi('Sport classification', 'Vrsta športa'), value: `${activity.sportLabel} (${activity.sportType})` },
    { label: bi('Session type', 'Tip treninga'), value: workoutTypeLabel(activity.type) },
    {
      label: bi('Ledger scope', 'Vključitev v statistiko'),
      value: activity.isRun
        ? bi('Run KPIs + Multi-sport Zones', 'Tekaški KPI + večšportne cone')
        : bi('Multi-sport Zones only', 'Samo večšportne cone'),
    },
    ...(activity.elapsedTimeSec && activity.elapsedTimeSec !== activity.movingTimeSec
      ? [{ label: bi('Elapsed time', 'Skupni čas'), value: formatDuration(activity.elapsedTimeSec) }]
      : []),
    ...(activity.cadenceSpm > 0
      ? [
          {
            label: bi('Average cadence', 'Povprečna kadenca'),
            value: `${activity.cadenceSpm} ${activity.isRun ? 'spm' : 'rpm'}`,
          },
        ]
      : []),
    ...(activity.isRun && activity.aerobicEfficiency > 0
      ? [{ label: bi('Aerobic efficiency', 'Aerobna učinkovitost'), value: activity.aerobicEfficiency.toFixed(2) }]
      : []),
    ...(activity.averageWatts
      ? [{ label: bi('Average power', 'Povprečna moč'), value: `${activity.averageWatts} W` }]
      : []),
    ...(activity.calories ? [{ label: bi('Energy output', 'Porabljena energija'), value: `${activity.calories} kcal` }] : []),
    ...(activity.sufferScore
      ? [{ label: bi('Relative effort', 'Relativni napor'), value: String(activity.sufferScore) }]
      : []),
    ...(activity.gearName ? [{ label: bi('Equipment', 'Oprema'), value: activity.gearName }] : []),
    ...(activity.deviceName ? [{ label: bi('Recording device', 'Naprava'), value: activity.deviceName }] : []),
  ]

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-rule bg-elevated text-muted hover:text-ink transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {bi('Back to Performance', 'Nazaj na analitiko')}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            {bi('Share Studio', 'Studio za deljenje')}
          </motion.button>

          {activity.gpsPath && activity.gpsPath.length >= 2 && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleExportGpx}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] border border-rule bg-elevated text-ink hover:border-ink transition-colors font-medium cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {bi('Export GPX', 'Izvozi GPX')}
            </motion.button>
          )}

          {activity.stravaId && (
            <a
              href={`https://www.strava.com/activities/${activity.stravaId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-[9px] border border-rule bg-elevated text-muted hover:text-accent hover:border-accent/40 transition-colors font-medium"
            >
              Strava
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}

          <div className="inline-flex rounded-[9px] border border-rule bg-elevated divide-x divide-rule overflow-hidden font-mono text-[11px]">
            {prevActivity ? (
              <Link
                to={`/activity/${prevActivity.id}`}
                title={`${bi('Newer', 'Novejša')}: ${prevActivity.name}`}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-muted hover:text-ink hover:bg-subtle transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {bi('Newer', 'Novejša')}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-2 text-faint opacity-45">
                <ChevronLeft className="h-3.5 w-3.5" />
                {bi('Newer', 'Novejša')}
              </span>
            )}
            {nextActivity ? (
              <Link
                to={`/activity/${nextActivity.id}`}
                title={`${bi('Older', 'Starejša')}: ${nextActivity.name}`}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-muted hover:text-ink hover:bg-subtle transition-colors"
              >
                {bi('Older', 'Starejša')}
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-2 text-faint opacity-45">
                {bi('Older', 'Starejša')}
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Title & Metadata Card */}
      <header className="app-card p-6 space-y-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 metric-num text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium ${
                activity.isRun ? 'bg-accent/12 text-accent' : 'bg-subtle text-muted'
              }`}
            >
              <SportIcon category={activity.sportCategory} className="h-3.5 w-3.5" />
              {activity.sportLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-muted">
              <Calendar className="h-3.5 w-3.5 text-faint" />
              {activity.date}
            </span>
            <span className="inline-flex items-center gap-1 text-muted">
              <MapPin className="h-3.5 w-3.5 text-faint" />
              {activity.location}
            </span>
            <span className="inline-flex items-center gap-1 text-faint">
              <Compass className="h-3.5 w-3.5" />
              {activity.coordinatesLabel}
            </span>
            {isLoadingDetail && (
              <span className="inline-flex items-center gap-1.5 text-accent ml-auto">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {bi('Loading Strava splits...', 'Nalagam vmesne čase Strava...')}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-[-0.035em] leading-tight">
            {activity.name}
          </h1>

          {activity.description && (
            <p className="text-sm text-muted max-w-3xl leading-relaxed">{activity.description}</p>
          )}
          {detailNotice && <p className="metric-num text-xs text-faint">{detailNotice}</p>}
        </div>

        {/* 5-Column Core Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
          <div className="app-inset p-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-faint">
              <Route className="h-3.5 w-3.5" />
              {bi('Distance', 'Razdalja')}
            </p>
            <p className="mt-1.5 metric-num text-2xl font-semibold">
              {activity.distanceKm > 0 ? activity.distanceKm.toFixed(2) : bi('Indoor', 'Notranji')}
              {activity.distanceKm > 0 && (
                <span className="text-xs font-normal text-faint ml-1">km</span>
              )}
            </p>
          </div>

          <div className="app-inset p-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-faint">
              <Clock className="h-3.5 w-3.5" />
              {bi('Moving time', 'Čas gibanja')}
            </p>
            <p className="mt-1.5 metric-num text-2xl font-semibold">
              {formatDuration(activity.movingTimeSec)}
            </p>
          </div>

          <div className="app-inset p-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-faint">
              <Gauge className="h-3.5 w-3.5" />
              {activity.isRun
                ? bi('Average pace', 'Povprečni tempo')
                : activity.sportCategory === 'Swim'
                  ? bi('Swim pace', 'Plavalni tempo')
                  : bi('Average speed', 'Povprečna hitrost')}
            </p>
            <p className="mt-1.5 metric-num text-2xl font-semibold">
              {formatActivityPrimaryMetric(activity).split(' ')[0]}
              <span className="text-xs font-normal text-faint ml-1">
                {formatActivityPrimaryMetric(activity).split(' ').slice(1).join(' ')}
              </span>
            </p>
          </div>

          <div className="app-inset p-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-faint">
              <HeartPulse className="h-3.5 w-3.5 text-accent" />
              {bi('Heart rate', 'Srčni utrip')}
            </p>
            <p className="mt-1.5 metric-num text-2xl font-semibold text-accent">
              {activity.avgHr}
              <span className="text-xs font-normal text-faint ml-1">/ {activity.maxHr}</span>
            </p>
          </div>

          <div className="app-inset p-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-faint">
              <Mountain className="h-3.5 w-3.5 text-emerald-500" />
              {bi('Elevation gain', 'Višinska razlika')}
            </p>
            <p className="mt-1.5 metric-num text-2xl font-semibold">
              {activity.elevationGainM}
              <span className="text-xs font-normal text-faint ml-1">m</span>
            </p>
          </div>
        </div>
      </header>

      {/* Route Map + Elevation & Spec Sheet */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 app-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-bold">
              <Map className="h-4 w-4 text-accent" />
              {activity.gpsPath && activity.gpsPath.length >= 2
                ? bi('Recorded GPS Route', 'Zabeležena GPS pot')
                : activity.distanceKm > 0
                  ? bi('Route Trace', 'Sled poti')
                  : bi('Indoor Session', 'Trening v zaprtem prostoru')}
            </h2>
            <span className="metric-num text-xs text-faint">
              {activity.gpsPath && activity.gpsPath.length >= 2
                ? `${activity.gpsPath.length} ${bi('GPS points', 'GPS točk')}`
                : dataSource === 'mock'
                  ? bi('Sample trace', 'Vzorčna sled')
                  : bi('No GPS stream', 'Brez GPS sledi')}
            </span>
          </div>

          {activity.gpsPath && activity.gpsPath.length >= 2 ? (
            <ActivityGpsMap gpsPath={activity.gpsPath} />
          ) : activity.distanceKm > 0 ? (
            <div className="app-inset p-6 space-y-3">
              <svg
                viewBox="0 0 400 300"
                className="w-full h-72 text-ink"
                role="img"
                aria-label={`Route trace for ${activity.name}`}
              >
                <motion.path
                  d={activity.svgPath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, ease: EASE_OUT_EXPO }}
                />
                <circle
                  cx={activity.startPoint[0]}
                  cy={activity.startPoint[1]}
                  r="5"
                  fill="var(--emerald)"
                />
                <circle
                  cx={activity.endPoint[0]}
                  cy={activity.endPoint[1]}
                  r="5"
                  fill="var(--accent)"
                />
              </svg>
            </div>
          ) : (
            <div className="app-inset p-8 space-y-2">
              <p className="text-base font-semibold">
                {bi('Stationary / indoor training log', 'Trening v zaprtem prostoru')}
              </p>
              <p className="text-sm text-muted max-w-md">
                {bi(
                  `This ${activity.sportLabel.toLowerCase()} session has no GPS trace. Its duration and heart-rate distribution are included in your multi-sport zone load.`,
                  'Ta trening nima GPS sledi. Njegovo trajanje in porazdelitev srčnega utripa sta vključena v vašo večšportno obremenitev con.',
                )}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 app-card p-5 flex flex-col justify-between gap-6">
          {hasElevationVariance && (
            <ElevationChart
              profile={activity.elevationProfile}
              distanceKm={activity.distanceKm}
              title={bi('Elevation Profile', 'Višinski profil')}
              endLabel={bi('End', 'Konec')}
            />
          )}

          <div className="space-y-3">
            <h2 className="inline-flex items-center gap-2 text-base font-bold">
              <ListChecks className="h-4 w-4 text-muted" />
              {bi('Session Details', 'Podrobnosti treninga')}
            </h2>
            <dl className="divide-y divide-rule border-t border-rule text-sm">
              {specs.map((row) => (
                <div key={row.label} className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-xs text-muted">{row.label}</dt>
                  <dd className="metric-num text-xs font-medium text-ink text-right">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Heart-Rate Zone Distribution Card */}
      <section className="app-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 text-lg font-bold">
              <HeartPulse className="h-4 w-4 text-accent" />
              {bi('Heart-Rate Zone Distribution', 'Porazdelitev con srčnega utripa')}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {lowIntensityPct}% {bi('low intensity (Z1–Z2)', 'nizka intenzivnost (Z1–Z2)')} &middot;{' '}
              {highIntensityPct}% {bi('moderate–high (Z3–Z5)', 'zmerna–visoka (Z3–Z5)')}
            </p>
          </div>
          <Link
            to="/zones"
            className="inline-flex items-center gap-1 metric-num text-xs text-accent hover:underline"
          >
            {bi('Calibrate zones', 'Umeri cone')}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="h-3 w-full rounded-full overflow-hidden flex bg-subtle">
          {ZONE_ROWS.map((z, idx) => {
            const mins = activity.zones[z.key]
            const pct = (mins / totalZoneMins) * 100
            const zoneName = bi(z.nameEn, z.nameSl)
            return (
              <motion.div
                key={z.key}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                className={z.barClass}
                title={`${z.label} ${zoneName}: ${mins} min`}
              />
            )
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {ZONE_ROWS.map((z) => {
            const mins = activity.zones[z.key]
            const pct = Math.round((mins / totalZoneMins) * 100)
            return (
              <div key={z.key} className="app-inset p-3.5 space-y-1">
                <div className="flex items-center justify-between metric-num text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className={`h-2 w-2 rounded-full ${z.dotClass}`} />
                    {z.label}
                  </span>
                  <span className="text-faint">{pct}%</span>
                </div>
                <p className="text-[11px] text-muted truncate">{bi(z.nameEn, z.nameSl)}</p>
                <p className="metric-num text-lg font-semibold">{mins} min</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Kilometer Splits Card */}
      {activity.splits.length > 0 && (
        <section className="app-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-rule flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-bold">
                <Timer className="h-4 w-4 text-muted" />
                {bi('Kilometer Splits', 'Kilometrski vmesni časi')}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                {activity.hasOfficialSplits
                  ? bi('Official metric splits from Strava.', 'Uradni metrični vmesni časi s Strave.')
                  : dataSource === 'strava'
                    ? bi('Summary split estimate.', 'Ocena povzetka vmesnih časov.')
                    : bi('Sample kilometer splits.', 'Vzorčni kilometrski vmesni časi.')}{' '}
                {bi('Fastest split highlighted', 'Najhitrejši kilometer označen')} ({formatPace(fastestSplit)} /km).
              </p>
            </div>
            <span className="metric-num text-xs text-faint">
              {activity.splits.length} {bi('splits', 'vmesnih časov')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-subtle/50 font-mono text-[11px] text-faint">
                <tr>
                  <th className="py-3 pl-5 pr-4 font-medium w-20">{bi('Split', 'Km')}</th>
                  <th className="px-4 py-3 font-medium">{bi('Relative speed', 'Relativna hitrost')}</th>
                  <th className="px-4 py-3 font-medium text-right w-28">{bi('Pace', 'Tempo')}</th>
                  <th className="px-4 py-3 font-medium text-right w-24">{bi('Avg HR', 'Povp. utrip')}</th>
                  <th className="pl-4 pr-5 py-3 font-medium text-right w-24">{bi('Elev Δ', 'Višina Δ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule metric-num text-xs">
                {activity.splits.map((split, idx) => {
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
                      <td className="py-3 pl-5 pr-4 text-faint">
                        KM {String(split.km).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-2 w-full max-w-md rounded-full bg-subtle overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${speedPct}%` }}
                            transition={{
                              duration: 0.4,
                              delay: Math.min(idx * 0.025, 0.35),
                              ease: EASE_OUT_EXPO,
                            }}
                            className={`h-full rounded-full ${isFastest ? 'bg-accent' : 'bg-ink/70'}`}
                          />
                        </div>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          isFastest ? 'text-accent' : 'text-ink'
                        }`}
                      >
                        {formatPace(split.paceSec)} /km
                      </td>
                      <td className="px-4 py-3 text-right text-muted">{split.avgHr} bpm</td>
                      <td className="pl-4 pr-5 py-3 text-right text-muted">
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

      <AnimatePresence>
        {shareOpen && (
          <ActivityShareModal activity={activity} onClose={() => setShareOpen(false)} />
        )}
      </AnimatePresence>
    </PageShell>
  )
}
