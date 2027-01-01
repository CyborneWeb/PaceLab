import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  MOCK_ACTIVITIES,
  WEEKLY_VOLUME_SERIES,
  type ActivityItem,
  type WeeklyVolumePoint,
} from '../data/mockRuns'
import {
  applyCachedDetailsToActivities,
  buildStravaAuthorizeUrl,
  buildWeeklyVolumeSeries,
  consumeAndVerifyOAuthState,
  deauthorizeStrava,
  exchangeAuthorizationCode,
  fetchStravaActivities,
  fetchStravaActivityDetail,
  isStravaConfigured,
  refreshStravaSession,
  type StravaAthlete,
  type StravaSession,
} from '../services/stravaService'

const SESSION_STORAGE_KEY = 'pacelab-strava-session'

interface AuthContextValue {
  isConfigured: boolean
  isConnected: boolean
  athlete: StravaAthlete | null
  dataSource: 'mock' | 'strava'
  /** All synced activities across every sport (Run, Ride, Swim, Hike, Strength, etc.) */
  activities: ActivityItem[]
  /** Strictly running activities (`Run`, `TrailRun`, `VirtualRun`) for run-only performance tracking */
  runs: ActivityItem[]
  /** 8-week running-only mileage & pace trend */
  weeklySeries: WeeklyVolumePoint[]
  isLoadingRuns: boolean
  isScanningEfforts: boolean
  scanProgress: { completed: number; total: number } | null
  syncError: string | null
  connectWithStrava: () => void
  completeOAuthCallback: (code: string, state: string | null) => Promise<void>
  refreshRuns: () => Promise<void>
  disconnectStrava: () => Promise<void>
  loadActivityDetail: (activityId: string) => Promise<ActivityItem | null>
  scanStravaBestEfforts: (candidateIds: string[]) => Promise<{ scanned: number; stoppedByRateLimit: boolean }>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function loadStoredSession(): StravaSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StravaSession
    if (!parsed?.accessToken || !parsed?.refreshToken) return null
    return parsed
  } catch {
    return null
  }
}

function saveSession(session: StravaSession | null) {
  if (typeof window === 'undefined') return
  if (!session) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  } else {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StravaSession | null>(() => loadStoredSession())
  const [stravaActivities, setStravaActivities] = useState<ActivityItem[] | null>(null)
  const [isLoadingRuns, setIsLoadingRuns] = useState(false)
  const [isScanningEfforts, setIsScanningEfforts] = useState(false)
  const [scanProgress, setScanProgress] = useState<{ completed: number; total: number } | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)

  const configured = isStravaConfigured()

  const ensureValidSession = useCallback(async (current: StravaSession): Promise<StravaSession> => {
    const nowSec = Math.floor(Date.now() / 1000)
    if (current.expiresAt > nowSec + 300) {
      return current
    }
    const refreshed = await refreshStravaSession(current)
    setSession(refreshed)
    saveSession(refreshed)
    return refreshed
  }, [])

  const loadActivitiesForSession = useCallback(
    async (activeSession: StravaSession) => {
      setIsLoadingRuns(true)
      setSyncError(null)
      try {
        const valid = await ensureValidSession(activeSession)
        const liveActivities = await fetchStravaActivities(valid.accessToken)
        setStravaActivities(applyCachedDetailsToActivities(liveActivities))
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to sync Strava activities.')
      } finally {
        setIsLoadingRuns(false)
      }
    },
    [ensureValidSession],
  )

  useEffect(() => {
    if (session && stravaActivities === null) {
      void loadActivitiesForSession(session)
    }
  }, [session, stravaActivities, loadActivitiesForSession])

  const connectWithStrava = useCallback(() => {
    const authUrl = buildStravaAuthorizeUrl()
    if (!authUrl) {
      setSyncError('Missing VITE_STRAVA_CLIENT_ID. Configure .env.local to connect Strava.')
      return
    }
    window.location.assign(authUrl)
  }, [])

  const completeOAuthCallback = useCallback(
    async (code: string, state: string | null) => {
      const validState = consumeAndVerifyOAuthState(state)
      if (!validState) {
        throw new Error('OAuth state verification failed. Please start the Strava login again.')
      }

      const newSession = await exchangeAuthorizationCode(code)
      setSession(newSession)
      saveSession(newSession)
      await loadActivitiesForSession(newSession)
    },
    [loadActivitiesForSession],
  )

  const refreshRuns = useCallback(async () => {
    if (!session) return
    await loadActivitiesForSession(session)
  }, [session, loadActivitiesForSession])

  const disconnectStrava = useCallback(async () => {
    if (session) {
      await deauthorizeStrava(session.accessToken)
    }
    setSession(null)
    setStravaActivities(null)
    setSyncError(null)
    saveSession(null)
  }, [session])

  const loadActivityDetail = useCallback(
    async (activityId: string): Promise<ActivityItem | null> => {
      if (!session || !stravaActivities) return null
      const existing = stravaActivities.find((a) => a.id === activityId)
      if (!existing || !existing.stravaId) return existing ?? null
      if (existing.hasDetailLoaded) return existing

      const valid = await ensureValidSession(session)
      const enriched = await fetchStravaActivityDetail(
        valid.accessToken,
        existing.stravaId,
        existing,
      )
      setStravaActivities((prev) =>
        prev ? prev.map((item) => (item.id === activityId ? enriched : item)) : prev,
      )
      return enriched
    },
    [session, stravaActivities, ensureValidSession],
  )

  const scanStravaBestEfforts = useCallback(
    async (
      candidateIds: string[],
    ): Promise<{ scanned: number; stoppedByRateLimit: boolean }> => {
      if (!session || !stravaActivities || isScanningEfforts) {
        return { scanned: 0, stoppedByRateLimit: false }
      }

      const targets = candidateIds
        .map((id) => stravaActivities.find((a) => a.id === id))
        .filter((a): a is ActivityItem => Boolean(a && a.stravaId && !a.hasDetailLoaded))
        .slice(0, 25)

      if (targets.length === 0) {
        return { scanned: 0, stoppedByRateLimit: false }
      }

      setIsScanningEfforts(true)
      setScanProgress({ completed: 0, total: targets.length })
      let scanned = 0
      let stoppedByRateLimit = false

      try {
        const valid = await ensureValidSession(session)
        const enrichedById = new Map<string, ActivityItem>()

        for (const target of targets) {
          try {
            const enriched = await fetchStravaActivityDetail(
              valid.accessToken,
              target.stravaId!,
              target,
            )
            enrichedById.set(target.id, enriched)
            scanned += 1
            setScanProgress({ completed: scanned, total: targets.length })
            setStravaActivities((prev) =>
              prev ? prev.map((item) => enrichedById.get(item.id) ?? item) : prev,
            )
          } catch (err) {
            const msg = err instanceof Error ? err.message : ''
            if (msg.includes('429')) {
              stoppedByRateLimit = true
              break
            }
          }
        }
      } finally {
        setIsScanningEfforts(false)
        setScanProgress(null)
      }

      return { scanned, stoppedByRateLimit }
    },
    [session, stravaActivities, isScanningEfforts, ensureValidSession],
  )

  const isConnected = Boolean(session)
  const hasLiveActivities = isConnected && stravaActivities !== null && stravaActivities.length > 0
  const activities = hasLiveActivities ? stravaActivities : MOCK_ACTIVITIES
  const runs = useMemo(() => activities.filter((a) => a.isRun), [activities])
  const weeklySeries = useMemo(
    () => (hasLiveActivities ? buildWeeklyVolumeSeries(runs) : WEEKLY_VOLUME_SERIES),
    [hasLiveActivities, runs],
  )

  const value: AuthContextValue = {
    isConfigured: configured,
    isConnected,
    athlete: session?.athlete ?? null,
    dataSource: isConnected ? 'strava' : 'mock',
    activities,
    runs,
    weeklySeries,
    isLoadingRuns,
    isScanningEfforts,
    scanProgress,
    syncError,
    connectWithStrava,
    completeOAuthCallback,
    refreshRuns,
    disconnectStrava,
    loadActivityDetail,
    scanStravaBestEfforts,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
