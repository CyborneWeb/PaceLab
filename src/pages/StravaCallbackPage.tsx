import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'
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
        setTimeout(() => navigate('/dashboard', { replace: true }), 900)
      })
      .catch((err) => {
        setStatus('error')
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to complete Strava authentication.',
        )
      })
  }, [searchParams, completeOAuthCallback, navigate])

  return (
    <div className="max-w-lg mx-auto px-4 py-20">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-8 text-center shadow-xl">
        {status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 text-brand-500 animate-spin mx-auto" />
            <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Connecting your Strava account...
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Exchanging authorization token securely and loading your recent runs.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
            <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Connected to Strava
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Redirecting to your live PaceLab performance dashboard...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
            <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Strava Sign-In Incomplete
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {errorMessage}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={connectWithStrava}
                className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-surface-850"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
