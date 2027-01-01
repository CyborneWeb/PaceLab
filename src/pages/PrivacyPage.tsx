import { PageShell } from '../components/MotionPrimitives'

export function PrivacyPage() {
  return (
    <PageShell className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2">
        <p className="metric-num text-xs text-accent font-medium">Privacy &amp; Data Standards</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">Privacy Policy</h1>
        <p className="metric-num text-xs text-faint">Last updated: January 1, 2027</p>
      </header>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="app-card p-5 space-y-1.5">
          <p className="metric-num text-[11px] text-accent font-semibold">01</p>
          <h2 className="text-sm font-bold">Zero Data Resale</h2>
          <p className="text-xs text-muted leading-relaxed">
            Activity telemetry, heart-rate logs, and GPS traces are never sold or shared with
            advertisers or brokers.
          </p>
        </div>
        <div className="app-card p-5 space-y-1.5">
          <p className="metric-num text-[11px] text-accent font-semibold">02</p>
          <h2 className="text-sm font-bold">Read-Only OAuth</h2>
          <p className="text-xs text-muted leading-relaxed">
            PaceLab requests minimal read-only Strava activity permissions strictly required for
            analytics and zones.
          </p>
        </div>
        <div className="app-card p-5 space-y-1.5">
          <p className="metric-num text-[11px] text-accent font-semibold">03</p>
          <h2 className="text-sm font-bold">Instant Revocation</h2>
          <p className="text-xs text-muted leading-relaxed">
            Disconnecting immediately invokes Strava deauthorization and wipes stored session
            tokens.
          </p>
        </div>
      </div>

      <article className="app-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-muted">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">1. Overview</h2>
          <p>
            PaceLab operates in interactive sample mode until you connect your Strava account. When
            connected, this policy governs how your athlete data is accessed, processed, and
            protected.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">2. Information Accessed via Strava API</h2>
          <p>
            When you authorize PaceLab through Strava OAuth 2.0, we request minimal read scopes (
            <code className="metric-num text-xs text-ink">read</code>,{' '}
            <code className="metric-num text-xs text-ink">activity:read_all</code>):
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Basic athlete profile identifiers (display name, avatar, measurement preference).</li>
            <li>Activity summaries across your sports (distance, time, pace, heart rate, elevation).</li>
            <li>Summary GPS polylines and splits used for maps, analytics, and local share cards.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">3. Local-First Processing &amp; Photos</h2>
          <p>
            Photos uploaded inside the Share Studio stay strictly in your browser&apos;s memory and
            are never uploaded to any external server. Your Strava data is never shown to other
            users or used to train AI/ML models.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">4. Security &amp; Revocation</h2>
          <p>
            OAuth client secrets remain strictly server-side. You can revoke PaceLab at any time
            from the top navigation bar or Strava&apos;s &ldquo;My Apps&rdquo; settings.
          </p>
        </section>
      </article>
    </PageShell>
  )
}
