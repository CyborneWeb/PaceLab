export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16">
      <header className="pb-8 border-b border-rule">
        <h1 className="font-editorial font-normal text-4xl sm:text-5xl tracking-[-0.03em] leading-[1.02]">
          Privacy Policy
        </h1>
        <p className="mt-3 metric-num text-xs text-faint">Last updated: January 1, 2027</p>
      </header>

      <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-rule border-b border-rule my-10">
        <div className="py-5 sm:pr-6">
          <p className="font-editorial italic text-xl text-accent">I.</p>
          <h2 className="mt-1.5 text-sm font-medium text-ink">Zero data resale</h2>
          <p className="mt-1.5 text-xs text-muted leading-relaxed">
            Activity telemetry, heart rate logs, and GPS traces are never sold or shared with
            advertisers or third-party brokers.
          </p>
        </div>
        <div className="py-5 sm:px-6">
          <p className="font-editorial italic text-xl text-accent">II.</p>
          <h2 className="mt-1.5 text-sm font-medium text-ink">Read-only OAuth</h2>
          <p className="mt-1.5 text-xs text-muted leading-relaxed">
            PaceLab requests read-only Strava activity permissions strictly required for analytics
            and zone calculations.
          </p>
        </div>
        <div className="py-5 sm:pl-6">
          <p className="font-editorial italic text-xl text-accent">III.</p>
          <h2 className="mt-1.5 text-sm font-medium text-ink">Instant revocation</h2>
          <p className="mt-1.5 text-xs text-muted leading-relaxed">
            Disconnecting immediately calls Strava deauthorization and wipes your local session
            tokens.
          </p>
        </div>
      </div>

      <article className="space-y-9 text-[15px] leading-[1.75] text-muted">
        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            1. Overview
          </h2>
          <p>
            PaceLab works in interactive preview mode using sample data until you choose to connect
            your Strava account. When connected, this policy governs how your athlete data is
            accessed, processed, and protected.
          </p>
        </section>

        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            2. Information accessed via the Strava API
          </h2>
          <p>
            When you authorize PaceLab through Strava OAuth 2.0, we request minimal read scopes (
            <code className="font-mono text-xs text-ink">read</code>,{' '}
            <code className="font-mono text-xs text-ink">activity:read_all</code>):
          </p>
          <ul className="list-disc pl-5 mt-3 space-y-2">
            <li>Basic athlete profile identifiers (display name, avatar, measurement preference).</li>
            <li>Activity summaries across your logged sports (distance, time, pace, heart rate, elevation).</li>
            <li>Summary GPS polylines used for visual route previews.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            3. How we use your data
          </h2>
          <p>
            Your Strava data is used exclusively to render your personal dashboards inside PaceLab:
            isolating running performance trends, summing multi-sport heart rate zone load, and
            supporting GPX route planning. Your data is never displayed to other users, never used
            to train AI or machine-learning models, and never aggregated into external datasets.
          </p>
        </section>

        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            4. Storage, security &amp; deletion
          </h2>
          <p>
            OAuth client secrets are stored strictly on server-side token exchange handlers and are
            never exposed to browser clients. You may disconnect PaceLab at any time inside the
            navigation bar or from Strava&apos;s &ldquo;My Apps&rdquo; settings to immediately
            revoke access and clear stored session data.
          </p>
        </section>
      </article>
    </div>
  )
}
