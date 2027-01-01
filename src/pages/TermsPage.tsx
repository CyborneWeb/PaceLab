import { PageShell } from '../components/MotionPrimitives'

export function TermsPage() {
  return (
    <PageShell className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2">
        <p className="metric-num text-xs text-accent font-medium">Legal &amp; Compliance</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">Terms of Service</h1>
        <p className="metric-num text-xs text-faint">Last updated: January 1, 2027</p>
      </header>

      <article className="app-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-muted">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">1. Acceptance of Terms</h2>
          <p>
            By accessing or using PaceLab, you agree to these Terms of Service. PaceLab is provided
            as a personal running analytics, multi-sport zone training, and GPS route art tool.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">2. Strava &amp; Third-Party Services</h2>
          <p>
            PaceLab is an independent application and is not affiliated with, sponsored by, or
            endorsed by Strava, Inc. Imported data remains subject to Strava&apos;s Terms of
            Service. Map tiles and foot routing in Route Art Studio are powered by OpenStreetMap
            contributors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">3. Athletic &amp; Route Safety</h2>
          <p>
            Heart-rate zones, pace targets, and aerobic metrics are informational and do not
            constitute medical advice. Always verify generated GPX routes for traffic rules,
            lighting, and terrain safety before running them.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">4. Ownership &amp; Availability</h2>
          <p>
            You retain full ownership of your activity data, exported GPX files, PNG graphics, and
            videos. PaceLab is provided &ldquo;as is&rdquo; without warranties of uninterrupted
            availability.
          </p>
        </section>
      </article>
    </PageShell>
  )
}
