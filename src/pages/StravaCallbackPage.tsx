import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { PageShell } from '../components/MotionPrimitives'

export function StravaCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { completeOAuthCallback, connectWithStrava } = useAuth()
  const { bi } = useLanguage()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    const errorParam = searchParams.get('error')
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    if (errorParam) {
      setStatus('error')
      setErrorMessage(
        errorParam === 'access_denied'
          ? 'Strava authorization was canceled. No account data was accessed.'
          : `Strava returned an authorization error: ${errorParam}`,
      )
      return
    }

    if (!code) {
      setStatus('error')
      setErrorMessage('Missing authorization code in callback URL.')
      return
    }

    completeOAuthCallback(code, state)
      .then(() => {
        setStatus('success')
        setTimeout(() => navigate('/dashboard', { replace: true }), 800)
      })
      .catch((err) => {
        setStatus('error')
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to complete Strava authentication.',
        )
      })
  }, [searchParams, completeOAuthCallback, navigate])

  return (
    <PageShell className="max-w-lg mx-auto px-4 py-20">
      <div className="app-card p-8 space-y-4 text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="h-8 w-8 text-accent animate-spin mx-auto" />
            <h1 className="text-xl font-bold tracking-[-0.02em]">
              {bi('Connecting Strava Account', 'Povezovanje računa Strava')}
            </h1>
            <p className="text-sm text-muted">
              {bi(
                'Exchanging authorization token server-side and loading up to 1 year of activities.',
                'Izmenjava avtorizacijskega žetona in nalaganje aktivnosti za zadnje leto.',
              )}
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-bold tracking-[-0.02em]">
              {bi('Connected to Strava', 'Povezano s Stravo')}
            </h1>
            <p className="text-sm text-muted">
              {bi('Redirecting to your PaceLab dashboard...', 'Preusmerjam v PaceLab analitiko...')}
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertTriangle className="h-8 w-8 text-accent mx-auto" />
            <h1 className="text-xl font-bold tracking-[-0.02em]">
              {bi('Authorization Incomplete', 'Avtorizacija ni zaključena')}
            </h1>
            <p className="text-sm text-muted leading-relaxed">{errorMessage}</p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={connectWithStrava}
                className="px-4 py-2 rounded-[9px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
              >
                {bi('Retry Login', 'Poskusi znova')}
              </button>
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-[9px] border border-rule bg-subtle text-xs font-semibold text-ink hover:border-ink"
              >
                {bi('Back to Dashboard', 'Nazaj na analitiko')}
              </Link>
            </div>
          </>
        )}
      </div>
    </PageShell>
  )
}
