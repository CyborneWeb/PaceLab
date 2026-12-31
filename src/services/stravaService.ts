import { MOCK_RUNS, type MockRun } from '../data/mockRuns'

/**
 * Strava API v3 integration stub for StrideLab.
 *
 * Security model:
 * - Client-side code ONLY reads VITE_STRAVA_CLIENT_ID and VITE_STRAVA_REDIRECT_URI.
 * - STRAVA_CLIENT_SECRET MUST live strictly in backend / Firebase Cloud Functions
 *   and NEVER be bundled into client-side Vite assets.
 */

export interface StravaAuthConfig {
  clientId: string
  redirectUri: string
  scopes: string[]
}

export interface StravaAthlete {
  id: number
  firstname: string
  lastname: string
  profileMedium?: string
  measurementPreference?: 'meters' | 'feet'
}

export interface StravaTokenResponse {
  tokenType: 'Bearer'
  expiresAt: number
  expiresIn: number
  refreshToken: string
  accessToken: string
  athlete: StravaAthlete
}

export interface StravaActivitySummary {
  id: number
  name: string
  type: string
  sportType: string
  startDateLocal: string
  distanceMeters: number
  movingTimeSec: number
  elapsedTimeSec: number
  totalElevationGainM: number
  averageSpeedMps: number
  averageHeartrate?: number
  maxHeartrate?: number
  averageCadence?: number
  summaryPolyline?: string
}

export interface StravaActivityStreams {
  latlng?: Array<[number, number]>
  time?: number[]
  distance?: number[]
  altitude?: number[]
  heartrate?: number[]
  velocitySmooth?: number[]
}

export interface StravaSyncStatus {
  connected: boolean
  mode: 'preview-mock' | 'live-strava'
  athleteName?: string
  lastSyncedAt?: string
}

const STRAVA_OAUTH_AUTHORIZE_URL = 'https://www.strava.com/oauth/authorize'
const DEFAULT_SCOPES = ['read', 'activity:read_all']

export function getStravaAuthConfig(): StravaAuthConfig {
  return {
    clientId: import.meta.env.VITE_STRAVA_CLIENT_ID ?? '',
    redirectUri:
      import.meta.env.VITE_STRAVA_REDIRECT_URI ??
      (typeof window !== 'undefined' ? `${window.location.origin}/auth/strava/callback` : ''),
    scopes: DEFAULT_SCOPES,
  }
}

export function isStravaConfigured(): boolean {
  const { clientId, redirectUri } = getStravaAuthConfig()
  return Boolean(clientId.trim() && redirectUri.trim())
}

/**
 * Builds the Strava OAuth 2.0 authorization redirect URL.
 * TODO: Generate and verify a cryptographically random `state` parameter
 * stored in sessionStorage to protect against CSRF attacks.
 */
export function buildStravaAuthorizeUrl(state = 'preview-state'): string | null {
  const { clientId, redirectUri, scopes } = getStravaAuthConfig()
  if (!clientId || !redirectUri) {
    return null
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

/**
 * Exchanges the OAuth authorization code for access + refresh tokens.
 *
 * TODO (Backend / Firebase Cloud Function):
 * 1. Create an HTTPS Cloud Function endpoint, e.g. POST /api/strava/token.
 * 2. In that backend function, read STRAVA_CLIENT_SECRET from Firebase Secret Manager.
 * 3. POST to https://www.strava.com/oauth/token with grant_type=authorization_code.
 * 4. Persist refresh_token server-side (encrypted / Firestore secured) and return a
 *    short-lived session or scoped token to the client.
 */
export async function exchangeAuthorizationCode(
  _authorizationCode: string,
): Promise<StravaTokenResponse> {
  throw new Error(
    'Strava OAuth token exchange is not enabled yet. Implement backend /api/strava/token with STRAVA_CLIENT_SECRET.',
  )
}

/**
 * Refreshes an expired Strava access token via the backend token service.
 * TODO: Call POST /api/strava/refresh so STRAVA_CLIENT_SECRET stays server-side.
 */
export async function refreshAccessToken(_athleteId: number): Promise<void> {
  throw new Error('Strava token refresh endpoint is not yet connected.')
}

/**
 * Fetches recent running activities.
 * Returns realistic mock data while in preview mode; will call
 * GET https://www.strava.com/api/v3/athlete/activities (via backend proxy)
 * once OAuth is active.
 */
export async function fetchRecentRuns(): Promise<{
  source: 'mock' | 'strava'
  runs: MockRun[]
}> {
  // TODO: When authenticated with Strava, fetch GET /api/strava/activities?per_page=30
  // and map StravaActivitySummary[] + streams into StrideLab run telemetry models.
  return {
    source: 'mock',
    runs: MOCK_RUNS,
  }
}

/**
 * Fetches high-resolution GPS, heart rate, and elevation streams for an activity.
 * TODO: Call GET /api/strava/activities/:id/streams?keys=latlng,heartrate,altitude,time,velocity_smooth
 */
export async function fetchActivityStreams(
  _activityId: string,
): Promise<StravaActivityStreams | null> {
  return null
}

export function getSyncStatus(): StravaSyncStatus {
  return {
    connected: false,
    mode: 'preview-mock',
  }
}
