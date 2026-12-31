import {
  MOCK_RUNS,
  WEEKLY_VOLUME_SERIES,
  type MockRun,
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
  average_cadence?: number // Strava reports half-cadence for runs
  workout_type?: number | null
  location_city?: string | null
  location_country?: string | null
  start_latlng?: [number, number] | null
  map?: {
    summary_polyline?: string | null
  }
}

const STRAVA_OAUTH_AUTHORIZE_URL = 'https://www.strava.com/oauth/authorize'
const STRAVA_API_BASE = 'https://www.strava.com/api/v3'
const STRAVA_DEAUTHORIZE_URL = 'https://www.strava.com/oauth/deauthorize'
const DEFAULT_SCOPES = ['read', 'activity:read_all']
const OAUTH_STATE_KEY = 'pacelab-strava-oauth-state'

const FALLBACK_SVG_PATH =
  'M 80 246 Q 145 190, 200 184 T 320 124 Q 332 152, 294 180 T 174 236 Q 124 258, 80 246'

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

/**
 * Generates a CSRF state token, stores it in sessionStorage, and returns the
 * official Strava OAuth 2.0 authorization URL.
 */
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

/**
 * Exchanges an OAuth authorization code via the backend `/api/strava/token` endpoint.
 */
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

/**
 * Refreshes an expired Strava access token via the backend `/api/strava/refresh` endpoint.
 */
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

/**
 * Revokes PaceLab's access token on Strava when the athlete disconnects.
 */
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

/**
 * Decodes a Google Encoded Polyline string into `[lat, lng]` coordinate pairs.
 */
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

/**
 * Projects `[lat, lng]` coordinates into a padded `400x320` SVG path for Map Art Studio.
 */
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

  // Cosine latitude scaling keeps real-world proportions accurate.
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

function inferWorkoutType(act: RawStravaActivity, distanceKm: number, avgPaceSec: number): WorkoutType {
  if (act.workout_type === 1) return 'Race'
  if (act.workout_type === 2 || distanceKm >= 16) return 'Long'
  if (act.workout_type === 3) return 'Intervals'
  const lower = act.name.toLowerCase()
  if (lower.includes('race') || lower.includes('marathon') || lower.includes('5k') || lower.includes('10k')) {
    return 'Race'
  }
  if (lower.includes('interval') || lower.includes('track') || lower.includes('repeat')) {
    return 'Intervals'
  }
  if (lower.includes('tempo') || lower.includes('threshold') || avgPaceSec < 275) {
    return 'Tempo'
  }
  return 'Easy'
}

function estimateZonesFromSummary(durationMin: number, avgHr: number): ZoneDistribution {
  const total = Math.max(Math.round(durationMin), 1)
  if (avgHr < 138) {
    return { z1: Math.round(total * 0.4), z2: Math.round(total * 0.55), z3: Math.round(total * 0.05), z4: 0, z5: 0 }
  }
  if (avgHr < 152) {
    return { z1: Math.round(total * 0.1), z2: Math.round(total * 0.68), z3: Math.round(total * 0.18), z4: Math.round(total * 0.04), z5: 0 }
  }
  if (avgHr < 164) {
    return { z1: Math.round(total * 0.08), z2: Math.round(total * 0.28), z3: Math.round(total * 0.42), z4: Math.round(total * 0.2), z5: Math.round(total * 0.02) }
  }
  return { z1: Math.round(total * 0.05), z2: Math.round(total * 0.15), z3: Math.round(total * 0.28), z4: Math.round(total * 0.4), z5: Math.round(total * 0.12) }
}

function formatCoordsLabel(latlng?: [number, number] | null): string {
  if (!latlng || latlng.length < 2) return 'GPS Telemetry'
  const [lat, lng] = latlng
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lng >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`
}

function mapStravaActivityToRun(act: RawStravaActivity): MockRun {
  const distanceKm = Number((act.distance / 1000).toFixed(2))
  const avgPaceSecPerKm =
    distanceKm > 0.05 ? Math.round(act.moving_time / distanceKm) : 300
  const avgHr = Math.round(act.average_heartrate ?? 148)
  const maxHr = Math.round(act.max_heartrate ?? avgHr + 18)
  const cadenceSpm = act.average_cadence ? Math.round(act.average_cadence * 2) : 174
  const speedMps = act.average_speed > 0 ? act.average_speed : 1000 / avgPaceSecPerKm
  const aerobicEfficiency = Number(((speedMps / Math.max(avgHr, 1)) * 60).toFixed(2))
  const { svgPath, startPoint, endPoint } = polylineToSvg(act.map?.summary_polyline)
  const type = inferWorkoutType(act, distanceKm, avgPaceSecPerKm)

  const splitCount = Math.min(Math.max(Math.floor(distanceKm), 1), 8)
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
  const location = locationParts.length > 0 ? locationParts.join(', ') : 'Strava GPS Activity'

  return {
    id: `strava-${act.id}`,
    name: act.name,
    date: act.start_date_local.slice(0, 10),
    location,
    coordinatesLabel: formatCoordsLabel(act.start_latlng),
    type,
    distanceKm,
    movingTimeSec: act.moving_time,
    avgPaceSecPerKm,
    avgHr,
    maxHr,
    elevationGainM: Math.round(act.total_elevation_gain),
    cadenceSpm,
    aerobicEfficiency,
    zones: estimateZonesFromSummary(act.moving_time / 60, avgHr),
    splits,
    svgPath,
    startPoint,
    endPoint,
    elevationProfile,
  }
}

export function buildWeeklyVolumeSeries(runs: MockRun[]): WeeklyVolumePoint[] {
  if (runs.length === 0) return WEEKLY_VOLUME_SERIES

  const now = new Date()
  const weeks: WeeklyVolumePoint[] = []

  for (let i = 7; i >= 0; i--) {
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
      weekLabel: `W${8 - i}`,
      distanceKm,
      avgPaceSec,
      runsCount: weekRuns.length,
      aerobicSharePct: allMin > 0 ? Math.round((easyMin / allMin) * 100) : 0,
    })
  }

  return weeks
}

/**
 * Fetches recent running activities directly from Strava API v3 using the user's Bearer token.
 */
export async function fetchStravaRuns(accessToken: string, perPage = 40): Promise<MockRun[]> {
  const res = await fetch(`${STRAVA_API_BASE}/athlete/activities?per_page=${perPage}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!res.ok) {
    throw new Error(`Failed to load Strava activities (${res.status}).`)
  }

  const raw = (await res.json()) as RawStravaActivity[]
  const runningTypes = new Set(['Run', 'TrailRun', 'VirtualRun'])

  return raw
    .filter((act) => runningTypes.has(act.sport_type ?? act.type) || act.type === 'Run')
    .map(mapStravaActivityToRun)
}

export function getPreviewFallbackData(): {
  runs: MockRun[]
  weeklySeries: WeeklyVolumePoint[]
} {
  return {
    runs: MOCK_RUNS,
    weeklySeries: WEEKLY_VOLUME_SERIES,
  }
}
