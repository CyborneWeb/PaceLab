import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { MOCK_RUNS, WEEKLY_VOLUME_SERIES, type MockRun, type WeeklyVolumePoint } from '../data/mockRuns'
import {
  buildStravaAuthorizeUrl,
  buildWeeklyVolumeSeries,
  consumeAndVerifyOAuthState,
  deauthorizeStrava,
  exchangeAuthorizationCode,
  fetchStravaRuns,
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
  runs: MockRun[]
  weeklySeries: WeeklyVolumePoint[]
  isLoadingRuns: boolean
  syncError: string | null
  connectWithStrava: () => void
  completeOAuthCallback: (code: string, state: string | null) => Promise<void>
  refreshRuns: () => Promise<void>
  disconnectStrava: () => Promise<void>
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
  const [stravaRuns, setStravaRuns] = useState<MockRun[] | null>(null)
  const [isLoadingRuns, setIsLoadingRuns] = useState(false)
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

  const loadRunsForSession = useCallback(
    async (activeSession: StravaSession) => {
      setIsLoadingRuns(true)
      setSyncError(null)
      try {
        const valid = await ensureValidSession(activeSession)
        const liveRuns = await fetchStravaRuns(valid.accessToken)
        setStravaRuns(liveRuns)
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to sync Strava activities.')
      } finally {
        setIsLoadingRuns(false)
      }
    },
    [ensureValidSession],
  )

  useEffect(() => {
    if (session && stravaRuns === null) {
      void loadRunsForSession(session)
    }
  }, [session, stravaRuns, loadRunsForSession])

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
      await loadRunsForSession(newSession)
    },
    [loadRunsForSession],
  )

  const refreshRuns = useCallback(async () => {
    if (!session) return
    await loadRunsForSession(session)
  }, [session, loadRunsForSession])

  const disconnectStrava = useCallback(async () => {
    if (session) {
      await deauthorizeStrava(session.accessToken)
    }
    setSession(null)
    setStravaRuns(null)
    setSyncError(null)
    saveSession(null)
  }, [session])

  const isConnected = Boolean(session)
  const hasLiveRuns = isConnected && stravaRuns !== null && stravaRuns.length > 0
  const runs = hasLiveRuns ? stravaRuns : MOCK_RUNS
  const weeklySeries = useMemo(
    () => (hasLiveRuns ? buildWeeklyVolumeSeries(stravaRuns) : WEEKLY_VOLUME_SERIES),
    [hasLiveRuns, stravaRuns],
  )

  const value: AuthContextValue = {
    isConfigured: configured,
    isConnected,
    athlete: session?.athlete ?? null,
    dataSource: isConnected ? 'strava' : 'mock',
    runs,
    weeklySeries,
    isLoadingRuns,
    syncError,
    connectWithStrava,
    completeOAuthCallback,
    refreshRuns,
    disconnectStrava,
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
