import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function StravaCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { completeOAuthCallback, connectWithStrava } = useAuth()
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
    <div className="max-w-lg mx-auto px-5 py-24">
      <div className="border border-rule p-8 space-y-5">
        {status === 'loading' && (
          <>
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 text-accent animate-spin" />
              <h1 className="font-editorial text-2xl tracking-[-0.02em]">
                Connecting Strava account
              </h1>
            </div>
            <p className="text-sm text-muted leading-relaxed">
              Exchanging authorization token server-side and loading up to one year of activities.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <h1 className="font-editorial text-2xl tracking-[-0.02em] text-ink">
              Connected to Strava
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              Redirecting to your PaceLab performance ledger...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 className="font-editorial text-2xl tracking-[-0.02em] text-accent">
              Authorization incomplete
            </h1>
            <p className="text-sm text-muted leading-relaxed">{errorMessage}</p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={connectWithStrava}
                className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-surface text-xs font-medium transition-colors duration-150 cursor-pointer"
              >
                Retry login
              </button>
              <Link
                to="/dashboard"
                className="px-4 py-2.5 border border-rule text-xs font-medium hover:border-ink transition-colors duration-150"
              >
                Back to dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
