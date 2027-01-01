import {
  MOCK_ACTIVITIES,
  WEEKLY_VOLUME_SERIES,
  type ActivityItem,
  type KmSplit,
  type SportCategory,
  type StravaBestEffort,
  type WeeklyVolumePoint,
  type WorkoutType,
  type ZoneDistribution,
} from '../data/mockRuns'

/**
 * Strava API v3 integration service for PaceLab.
 *
 * Security model:
 * - Client-side code ONLY reads VITE_STRAVA_CLIENT_ID, optional VITE_STRAVA_REDIRECT_URI,
 *   and optional VITE_STRAVA_AUTH_API_BASE.
 * - STRAVA_CLIENT_SECRET lives strictly in backend middleware / Firebase Cloud Functions
 *   and is NEVER bundled into browser assets.
 */

export interface StravaAuthConfig {
  clientId: string
  redirectUri: string
  apiBase: string
  scopes: string[]
}

export interface StravaAthlete {
  id: number
  firstname: string
  lastname: string
  profile?: string
  profileMedium?: string
  measurementPreference?: 'meters' | 'feet'
}

export interface StravaSession {
  accessToken: string
  refreshToken: string
  expiresAt: number // unix seconds
  athlete: StravaAthlete
}

interface RawStravaTokenResponse {
  token_type: 'Bearer'
  expires_at: number
  expires_in: number
  refresh_token: string
  access_token: string
  athlete?: {
    id: number
    firstname: string
    lastname: string
    profile?: string
    profile_medium?: string
    measurement_preference?: 'meters' | 'feet'
  }
  message?: string
  error?: string
}

interface RawStravaActivity {
  id: number
  name: string
  type: string
  sport_type?: string
  start_date_local: string
  distance: number // meters
  moving_time: number // seconds
  elapsed_time: number
  total_elevation_gain: number
  average_speed: number // m/s
  average_heartrate?: number
  max_heartrate?: number
  has_heartrate?: boolean
  average_cadence?: number // Strava reports half-cadence for runs
  workout_type?: number | null
  location_city?: string | null
  location_country?: string | null
  start_latlng?: [number, number] | null
  map?: {
    summary_polyline?: string | null
    polyline?: string | null
  }
}

interface RawStravaSplitMetric {
  distance: number
  elapsed_time: number
  moving_time: number
  elevation_difference: number
  split: number
  average_speed: number
  average_heartrate?: number
}

interface RawStravaBestEffort {
  name: string
  distance: number
  elapsed_time: number
  moving_time: number
  start_date_local?: string
  pr_rank?: number | null
}

interface RawStravaDetailedActivity extends RawStravaActivity {
  description?: string | null
  calories?: number
  device_name?: string | null
  suffer_score?: number | null
  average_watts?: number
  gear?: {
    name?: string | null
  } | null
  splits_metric?: RawStravaSplitMetric[]
  best_efforts?: RawStravaBestEffort[]
}

const DETAIL_CACHE_KEY = 'pacelab-strava-detail-cache-v1'

interface CachedActivityDetail {
  splits: KmSplit[]
  hasOfficialSplits: boolean
  bestEfforts: StravaBestEffort[]
  cachedAt: number
}

function readDetailCache(): Record<string, CachedActivityDetail> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(DETAIL_CACHE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, CachedActivityDetail>
  } catch {
    return {}
  }
}

export function saveCachedActivityDetail(activity: ActivityItem): void {
  if (typeof window === 'undefined' || !activity.stravaId) return
  try {
    const cache = readDetailCache()
    cache[String(activity.stravaId)] = {
      splits: activity.splits,
      hasOfficialSplits: Boolean(activity.hasOfficialSplits),
      bestEfforts: activity.bestEfforts ?? [],
      cachedAt: Date.now(),
    }
    // Keep cache compact (max 180 most recently cached runs)
    const keys = Object.keys(cache)
    if (keys.length > 180) {
      keys
        .sort((a, b) => (cache[a].cachedAt ?? 0) - (cache[b].cachedAt ?? 0))
        .slice(0, keys.length - 180)
        .forEach((k) => delete cache[k])
    }
    window.localStorage.setItem(DETAIL_CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Ignore storage quota errors
  }
}

export function applyCachedDetailsToActivities(activities: ActivityItem[]): ActivityItem[] {
  const cache = readDetailCache()
  if (Object.keys(cache).length === 0) return activities
  return activities.map((act) => {
    if (!act.stravaId) return act
    const cached = cache[String(act.stravaId)]
    if (!cached) return act
    return {
      ...act,
      splits: cached.splits.length > 0 ? cached.splits : act.splits,
      hasOfficialSplits: cached.hasOfficialSplits,
      bestEfforts: cached.bestEfforts,
      hasDetailLoaded: true,
    }
  })
}

const STRAVA_OAUTH_AUTHORIZE_URL = 'https://www.strava.com/oauth/authorize'
const STRAVA_API_BASE = 'https://www.strava.com/api/v3'
const STRAVA_DEAUTHORIZE_URL = 'https://www.strava.com/oauth/deauthorize'
const DEFAULT_SCOPES = ['read', 'activity:read_all']
const OAUTH_STATE_KEY = 'pacelab-strava-oauth-state'

const FALLBACK_SVG_PATH =
  'M 80 246 Q 145 190, 200 184 T 320 124 Q 332 152, 294 180 T 174 236 Q 124 258, 80 246'

const RUN_SPORT_TYPES = new Set(['Run', 'TrailRun', 'VirtualRun'])
const RIDE_SPORT_TYPES = new Set([
  'Ride',
  'GravelRide',
  'MountainBikeRide',
  'VirtualRide',
  'EBikeRide',
  'EMountainBikeRide',
  'Handcycle',
  'Velomobile',
])
const SWIM_SPORT_TYPES = new Set(['Swim'])
const HIKE_SPORT_TYPES = new Set(['Hike', 'Walk', 'Snowshoe'])
const STRENGTH_SPORT_TYPES = new Set([
  'WeightTraining',
  'Workout',
  'Crossfit',
  'HighIntensityIntervalTraining',
  'Yoga',
  'Pilates',
])
const WINTER_SPORT_TYPES = new Set([
  'NordicSki',
  'AlpineSki',
  'BackcountrySki',
  'Snowboard',
  'RollerSki',
  'IceSkate',
])

export function getStravaAuthConfig(): StravaAuthConfig {
  const configuredRedirect = (import.meta.env.VITE_STRAVA_REDIRECT_URI ?? '').trim()
  const configuredApiBase = (import.meta.env.VITE_STRAVA_AUTH_API_BASE ?? '').trim().replace(/\/$/, '')
  const fallbackRedirect =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/strava/callback` : ''

  return {
    clientId: (import.meta.env.VITE_STRAVA_CLIENT_ID ?? '').trim(),
    redirectUri: configuredRedirect || fallbackRedirect,
    apiBase: configuredApiBase,
    scopes: DEFAULT_SCOPES,
  }
}

export function isStravaConfigured(): boolean {
  const { clientId, redirectUri } = getStravaAuthConfig()
  return Boolean(clientId && redirectUri)
}

function generateOAuthState(): string {
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function buildStravaAuthorizeUrl(): string | null {
  const { clientId, redirectUri, scopes } = getStravaAuthConfig()
  if (!clientId || !redirectUri) {
    return null
  }

  const state = generateOAuthState()
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(OAUTH_STATE_KEY, state)
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    approval_prompt: 'auto',
    scope: scopes.join(','),
    state,
  })

  return `${STRAVA_OAUTH_AUTHORIZE_URL}?${params.toString()}`
}

export function consumeAndVerifyOAuthState(receivedState: string | null): boolean {
  if (typeof window === 'undefined') return false
  const expected = window.sessionStorage.getItem(OAUTH_STATE_KEY)
  window.sessionStorage.removeItem(OAUTH_STATE_KEY)
  if (!expected || !receivedState) return false
  return expected === receivedState
}

async function parseTokenEndpointResponse(res: Response): Promise<RawStravaTokenResponse> {
  const contentType = res.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    throw new Error(
      'The Strava token backend endpoint (/api/strava/token) is not active on this host yet. Run locally with `npm run dev` (which includes the local auth middleware) or deploy the Cloud Function in `functions/` on Firebase Blaze.',
    )
  }

  const data = (await res.json()) as RawStravaTokenResponse
  if (!res.ok) {
    throw new Error(data.error || data.message || `Strava token request failed (${res.status}).`)
  }
  return data
}

export async function exchangeAuthorizationCode(code: string): Promise<StravaSession> {
  const { apiBase } = getStravaAuthConfig()
  const res = await fetch(`${apiBase}/api/strava/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })

  const data = await parseTokenEndpointResponse(res)

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_at,
    athlete: {
      id: data.athlete?.id ?? 0,
      firstname: data.athlete?.firstname ?? 'Strava',
      lastname: data.athlete?.lastname ?? 'Athlete',
      profile: data.athlete?.profile,
      profileMedium: data.athlete?.profile_medium,
      measurementPreference: data.athlete?.measurement_preference,
    },
  }
}

export async function refreshStravaSession(session: StravaSession): Promise<StravaSession> {
  const { apiBase } = getStravaAuthConfig()
  const res = await fetch(`${apiBase}/api/strava/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  })

  const data = await parseTokenEndpointResponse(res)

  return {
    ...session,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_at,
  }
}

export async function deauthorizeStrava(accessToken: string): Promise<void> {
  try {
    await fetch(STRAVA_DEAUTHORIZE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ access_token: accessToken }).toString(),
    })
  } catch {
    // Clear local session even if the network deauth call fails.
  }
}

function decodePolyline(encoded: string): Array<[number, number]> {
  const coords: Array<[number, number]> = []
  let index = 0
  let lat = 0
  let lng = 0

  while (index < encoded.length) {
    let shift = 0
    let result = 0
    let byte: number
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const dLat = result & 1 ? ~(result >> 1) : result >> 1
    lat += dLat

    shift = 0
    result = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const dLng = result & 1 ? ~(result >> 1) : result >> 1
    lng += dLng

    coords.push([lat / 1e5, lng / 1e5])
  }

  return coords
}

function polylineToSvg(encoded?: string | null): {
  svgPath: string
  startPoint: [number, number]
  endPoint: [number, number]
} {
  if (!encoded) {
    return { svgPath: FALLBACK_SVG_PATH, startPoint: [80, 246], endPoint: [320, 124] }
  }

  const pts = decodePolyline(encoded)
  if (pts.length < 2) {
    return { svgPath: FALLBACK_SVG_PATH, startPoint: [80, 246], endPoint: [320, 124] }
  }

  const midLatRad = ((pts[0][0] + pts[pts.length - 1][0]) / 2) * (Math.PI / 180)
  const cosLat = Math.max(Math.cos(midLatRad), 0.2)

  const projected = pts.map(([lat, lng]) => [lng * cosLat, lat] as [number, number])
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  for (const [x, y] of projected) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }

  const spanX = Math.max(maxX - minX, 1e-6)
  const spanY = Math.max(maxY - minY, 1e-6)
  const boxW = 280
  const boxH = 210
  const scale = Math.min(boxW / spanX, boxH / spanY)
  const offsetX = (400 - spanX * scale) / 2
  const offsetY = (320 - spanY * scale) / 2

  const svgPts: Array<[number, number]> = projected.map(([x, y]) => [
    Number((offsetX + (x - minX) * scale).toFixed(1)),
    Number((offsetY + (maxY - y) * scale).toFixed(1)),
  ])

  const svgPath = svgPts
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ')

  return {
    svgPath,
    startPoint: svgPts[0],
    endPoint: svgPts[svgPts.length - 1],
  }
}

function classifySport(rawSportType: string): {
  category: SportCategory
  label: string
  isRun: boolean
} {
  if (RUN_SPORT_TYPES.has(rawSportType)) {
    const label =
      rawSportType === 'TrailRun'
        ? 'Trail Run'
        : rawSportType === 'VirtualRun'
          ? 'Virtual Run'
          : 'Run'
    return { category: 'Run', label, isRun: true }
  }
  if (RIDE_SPORT_TYPES.has(rawSportType)) {
    const label = rawSportType.replace(/([a-z])([A-Z])/g, '$1 $2')
    return { category: 'Ride', label, isRun: false }
  }
  if (SWIM_SPORT_TYPES.has(rawSportType)) {
    return { category: 'Swim', label: 'Swim', isRun: false }
  }
  if (HIKE_SPORT_TYPES.has(rawSportType)) {
    return { category: 'Hike', label: rawSportType, isRun: false }
  }
  if (STRENGTH_SPORT_TYPES.has(rawSportType)) {
    const label =
      rawSportType === 'WeightTraining'
        ? 'Strength'
        : rawSportType === 'HighIntensityIntervalTraining'
          ? 'HIIT'
          : rawSportType
    return { category: 'Strength', label, isRun: false }
  }
  if (WINTER_SPORT_TYPES.has(rawSportType)) {
    const label = rawSportType.replace(/([a-z])([A-Z])/g, '$1 $2')
    return { category: 'Winter', label, isRun: false }
  }

  const label = rawSportType.replace(/([a-z])([A-Z])/g, '$1 $2') || 'Activity'
  return { category: 'Other', label, isRun: false }
}

function inferWorkoutType(
  act: RawStravaActivity,
  isRun: boolean,
  distanceKm: number,
  avgPaceSec: number,
): WorkoutType {
  if (!isRun) return 'Cross-Train'
  if (act.workout_type === 1) return 'Race'
  if (act.workout_type === 2 || distanceKm >= 16) return 'Long'
  if (act.workout_type === 3) return 'Intervals'
  const lower = act.name.toLowerCase()
  if (
    lower.includes('race') ||
    lower.includes('marathon') ||
    lower.includes('5k') ||
    lower.includes('10k')
  ) {
    return 'Race'
  }
  if (lower.includes('interval') || lower.includes('track') || lower.includes('repeat')) {
    return 'Intervals'
  }
  if (lower.includes('tempo') || lower.includes('threshold') || (avgPaceSec > 0 && avgPaceSec < 275)) {
    return 'Tempo'
  }
  return 'Easy'
}

/**
 * Estimates HR zone minutes for an activity based on duration, avg HR, and athlete Max HR.
 */
export function estimateZonesFromHr(
  durationMin: number,
  avgHr: number,
  maxHr = 192,
): ZoneDistribution {
  const total = Math.max(Math.round(durationMin), 1)
  const hrRatio = avgHr / Math.max(maxHr, 140)

  if (hrRatio < 0.65) {
    return {
      z1: Math.round(total * 0.65),
      z2: Math.round(total * 0.32),
      z3: Math.round(total * 0.03),
      z4: 0,
      z5: 0,
    }
  }
  if (hrRatio < 0.74) {
    return {
      z1: Math.round(total * 0.25),
      z2: Math.round(total * 0.65),
      z3: Math.round(total * 0.1),
      z4: 0,
      z5: 0,
    }
  }
  if (hrRatio < 0.81) {
    return {
      z1: Math.round(total * 0.1),
      z2: Math.round(total * 0.62),
      z3: Math.round(total * 0.23),
      z4: Math.round(total * 0.05),
      z5: 0,
    }
  }
  if (hrRatio < 0.87) {
    return {
      z1: Math.round(total * 0.07),
      z2: Math.round(total * 0.25),
      z3: Math.round(total * 0.42),
      z4: Math.round(total * 0.23),
      z5: Math.round(total * 0.03),
    }
  }
  return {
    z1: Math.round(total * 0.05),
    z2: Math.round(total * 0.14),
    z3: Math.round(total * 0.25),
    z4: Math.round(total * 0.42),
    z5: Math.round(total * 0.14),
  }
}

function defaultEstimatedHrForSport(category: SportCategory): number {
  switch (category) {
    case 'Run':
      return 148
    case 'Ride':
      return 138
    case 'Swim':
      return 134
    case 'Hike':
      return 124
    case 'Strength':
      return 118
    case 'Winter':
      return 142
    default:
      return 132
  }
}

function formatCoordsLabel(latlng?: [number, number] | null): string {
  if (!latlng || latlng.length < 2) return 'GPS Telemetry'
  const [lat, lng] = latlng
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lng >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`
}

function mapStravaActivity(act: RawStravaActivity): ActivityItem {
  const rawSport = act.sport_type || act.type || 'Workout'
  const { category, label, isRun } = classifySport(rawSport)
  const distanceKm = Number((act.distance / 1000).toFixed(2))
  const avgPaceSecPerKm =
    isRun && distanceKm > 0.05 ? Math.round(act.moving_time / distanceKm) : 0
  const avgSpeedKmh =
    act.average_speed > 0
      ? Number((act.average_speed * 3.6).toFixed(1))
      : distanceKm > 0 && act.moving_time > 0
        ? Number(((distanceKm / act.moving_time) * 3600).toFixed(1))
        : 0

  const hasHeartRate = Boolean(act.average_heartrate && act.average_heartrate > 0)
  const avgHr = Math.round(act.average_heartrate ?? defaultEstimatedHrForSport(category))
  const maxHr = Math.round(act.max_heartrate ?? avgHr + 18)
  const cadenceSpm = act.average_cadence
    ? Math.round(isRun ? act.average_cadence * 2 : act.average_cadence)
    : isRun
      ? 174
      : 0

  const speedMps =
    act.average_speed > 0
      ? act.average_speed
      : avgPaceSecPerKm > 0
        ? 1000 / avgPaceSecPerKm
        : 0
  const aerobicEfficiency =
    isRun && speedMps > 0 ? Number(((speedMps / Math.max(avgHr, 1)) * 60).toFixed(2)) : 0

  const { svgPath, startPoint, endPoint } = polylineToSvg(act.map?.summary_polyline)
  const gpsPath = act.map?.summary_polyline ? decodePolyline(act.map.summary_polyline) : undefined
  const type = inferWorkoutType(act, isRun, distanceKm, avgPaceSecPerKm)

  const splitCount = isRun ? Math.min(Math.max(Math.floor(distanceKm), 1), 8) : 0
  const splits = Array.from({ length: splitCount }, (_, idx) => {
    const wave = Math.round(Math.sin(idx * 1.1) * 5)
    return {
      km: idx + 1,
      paceSec: Math.max(180, avgPaceSecPerKm + wave),
      avgHr: Math.min(maxHr, Math.max(115, avgHr - 6 + idx * 2)),
      elevationDelta: Math.round(act.total_elevation_gain / Math.max(splitCount, 1)),
    }
  })

  const baseElev = 280
  const elevationProfile = Array.from({ length: 12 }, (_, idx) => {
    const progress = Math.sin((idx / 11) * Math.PI)
    return Math.round(baseElev + progress * Math.max(act.total_elevation_gain, 20))
  })

  const locationParts = [act.location_city, act.location_country].filter(Boolean)
  const location = locationParts.length > 0 ? locationParts.join(', ') : `Strava ${label}`

  return {
    id: `strava-${act.id}`,
    name: act.name,
    date: act.start_date_local.slice(0, 10),
    location,
    coordinatesLabel: formatCoordsLabel(act.start_latlng),
    sportType: rawSport,
    sportCategory: category,
    sportLabel: label,
    isRun,
    type,
    distanceKm,
    movingTimeSec: act.moving_time,
    avgPaceSecPerKm,
    avgSpeedKmh,
    avgHr,
    maxHr,
    hasHeartRate,
    elevationGainM: Math.round(act.total_elevation_gain),
    cadenceSpm,
    aerobicEfficiency,
    zones: estimateZonesFromHr(act.moving_time / 60, avgHr),
    splits,
    svgPath,
    startPoint,
    endPoint,
    elevationProfile,
    stravaId: act.id,
    elapsedTimeSec: act.elapsed_time,
    gpsPath,
  }
}

/**
 * Builds an N-week running mileage & pace progression strictly from RUN activities.
 */
export function buildWeeklyVolumeSeries(
  runsOnly: ActivityItem[],
  weekCount = 8,
): WeeklyVolumePoint[] {
  const runs = runsOnly.filter((a) => a.isRun)
  const now = new Date()
  const weeks: WeeklyVolumePoint[] = []

  for (let i = weekCount - 1; i >= 0; i--) {
    const end = new Date(now)
    end.setDate(now.getDate() - i * 7)
    const start = new Date(end)
    start.setDate(end.getDate() - 7)

    const weekRuns = runs.filter((r) => {
      const d = new Date(`${r.date}T12:00:00`)
      return d > start && d <= end
    })

    const distanceKm = Number(
      weekRuns.reduce((sum, r) => sum + r.distanceKm, 0).toFixed(1),
    )
    const totalSec = weekRuns.reduce((sum, r) => sum + r.movingTimeSec, 0)
    const avgPaceSec = distanceKm > 0 ? Math.round(totalSec / distanceKm) : 0

    let easyMin = 0
    let allMin = 0
    for (const r of weekRuns) {
      easyMin += r.zones.z1 + r.zones.z2
      allMin += r.zones.z1 + r.zones.z2 + r.zones.z3 + r.zones.z4 + r.zones.z5
    }

    weeks.push({
      weekLabel: `W${weekCount - i}`,
      distanceKm,
      avgPaceSec,
      runsCount: weekRuns.length,
      aerobicSharePct: allMin > 0 ? Math.round((easyMin / allMin) * 100) : 0,
    })
  }

  return weeks
}

/**
 * Builds an N-month running mileage & pace progression strictly from RUN activities.
 */
export function buildMonthlyVolumeSeries(
  runsOnly: ActivityItem[],
  monthCount = 12,
): WeeklyVolumePoint[] {
  const runs = runsOnly.filter((a) => a.isRun)
  const now = new Date()
  const months: WeeklyVolumePoint[] = []
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  for (let i = monthCount - 1; i >= 0; i--) {
    const target = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = target.getFullYear()
    const month = target.getMonth()

    const monthRuns = runs.filter((r) => {
      const d = new Date(`${r.date}T12:00:00`)
      return d.getFullYear() === year && d.getMonth() === month
    })

    const distanceKm = Number(
      monthRuns.reduce((sum, r) => sum + r.distanceKm, 0).toFixed(1),
    )
    const totalSec = monthRuns.reduce((sum, r) => sum + r.movingTimeSec, 0)
    const avgPaceSec = distanceKm > 0 ? Math.round(totalSec / distanceKm) : 0

    let easyMin = 0
    let allMin = 0
    for (const r of monthRuns) {
      easyMin += r.zones.z1 + r.zones.z2
      allMin += r.zones.z1 + r.zones.z2 + r.zones.z3 + r.zones.z4 + r.zones.z5
    }

    months.push({
      weekLabel: monthNames[month],
      distanceKm,
      avgPaceSec,
      runsCount: monthRuns.length,
      aerobicSharePct: allMin > 0 ? Math.round((easyMin / allMin) * 100) : 0,
    })
  }

  return months
}

/**
 * Fetches Strava activities across every sport using `per_page=200` with pagination.
 * Defaults to the past 365 days (up to 4 pages = 800 activities), stopping as soon
 * as a partial page is returned so typical accounts only make 1–2 API calls.
 */
export async function fetchStravaActivities(
  accessToken: string,
  options?: { daysBack?: number; maxPages?: number },
): Promise<ActivityItem[]> {
  const daysBack = options?.daysBack ?? 365
  const maxPages = options?.maxPages ?? 4
  const perPage = 200
  const afterUnix = Math.floor((Date.now() - daysBack * 24 * 60 * 60 * 1000) / 1000)

  const allRaw: RawStravaActivity[] = []

  for (let page = 1; page <= maxPages; page++) {
    const params = new URLSearchParams({
      per_page: String(perPage),
      page: String(page),
      after: String(afterUnix),
    })

    const res = await fetch(`${STRAVA_API_BASE}/athlete/activities?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (!res.ok) {
      throw new Error(`Failed to load Strava activities (${res.status}).`)
    }

    const batch = (await res.json()) as RawStravaActivity[]
    allRaw.push(...batch)

    if (batch.length < perPage) {
      break
    }
  }

  // Ensure newest-first ordering across pages
  allRaw.sort((a, b) => (b.start_date_local > a.start_date_local ? 1 : -1))
  return allRaw.map(mapStravaActivity)
}

export async function fetchStravaActivityDetail(
  accessToken: string,
  stravaId: number,
  baseActivity: ActivityItem,
): Promise<ActivityItem> {
  const res = await fetch(`${STRAVA_API_BASE}/activities/${stravaId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!res.ok) {
    throw new Error(`Unable to load Strava activity details (${res.status}).`)
  }

  const raw = (await res.json()) as RawStravaDetailedActivity
  const fullPolyline = raw.map?.polyline || raw.map?.summary_polyline
  const gpsPath = fullPolyline ? decodePolyline(fullPolyline) : baseActivity.gpsPath
  const svgMeta = fullPolyline ? polylineToSvg(fullPolyline) : null

  const officialSplits =
    raw.splits_metric && raw.splits_metric.length > 0
      ? raw.splits_metric
          .filter((s) => s.distance >= 250 && s.moving_time > 0)
          .map((s) => {
            const paceSec =
              s.average_speed > 0
                ? Math.round(1000 / s.average_speed)
                : Math.round((s.moving_time / Math.max(s.distance, 1)) * 1000)
            return {
              km: s.split,
              paceSec,
              avgHr: Math.round(s.average_heartrate ?? baseActivity.avgHr),
              elevationDelta: Math.round(s.elevation_difference ?? 0),
            }
          })
      : baseActivity.splits

  const elevationProfile =
    officialSplits.length >= 2 && raw.splits_metric && raw.splits_metric.length >= 2
      ? officialSplits.reduce<number[]>((acc, split) => {
          const prev = acc[acc.length - 1] ?? 280
          acc.push(Math.round(prev + split.elevationDelta))
          return acc
        }, [280])
      : baseActivity.elevationProfile

  const bestEfforts: StravaBestEffort[] = Array.isArray(raw.best_efforts)
    ? raw.best_efforts
        .filter((e) => e && e.distance > 0 && (e.elapsed_time > 0 || e.moving_time > 0))
        .map((e) => ({
          name: e.name,
          distanceM: Math.round(e.distance),
          elapsedTimeSec: Math.round(e.elapsed_time),
          movingTimeSec: Math.round(e.moving_time || e.elapsed_time),
          startDateLocal: e.start_date_local,
          prRank: e.pr_rank ?? null,
        }))
    : []

  const enriched: ActivityItem = {
    ...baseActivity,
    elapsedTimeSec: raw.elapsed_time ?? baseActivity.elapsedTimeSec,
    description: raw.description?.trim() || undefined,
    calories: raw.calories && raw.calories > 0 ? Math.round(raw.calories) : undefined,
    deviceName: raw.device_name?.trim() || undefined,
    gearName: raw.gear?.name?.trim() || undefined,
    averageWatts: raw.average_watts && raw.average_watts > 0 ? Math.round(raw.average_watts) : undefined,
    sufferScore: raw.suffer_score && raw.suffer_score > 0 ? Math.round(raw.suffer_score) : undefined,
    gpsPath,
    svgPath: svgMeta?.svgPath ?? baseActivity.svgPath,
    startPoint: svgMeta?.startPoint ?? baseActivity.startPoint,
    endPoint: svgMeta?.endPoint ?? baseActivity.endPoint,
    splits: officialSplits,
    elevationProfile,
    hasOfficialSplits: Boolean(raw.splits_metric && raw.splits_metric.length > 0),
    hasDetailLoaded: true,
    bestEfforts,
  }

  saveCachedActivityDetail(enriched)
  return enriched
}

export function getPreviewFallbackData(): {
  activities: ActivityItem[]
  runs: ActivityItem[]
  weeklySeries: WeeklyVolumePoint[]
} {
  return {
    activities: MOCK_ACTIVITIES,
    runs: MOCK_ACTIVITIES.filter((a) => a.isRun),
    weeklySeries: WEEKLY_VOLUME_SERIES,
  }
}
