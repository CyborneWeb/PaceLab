import { FileText } from 'lucide-react'

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
          <FileText className="h-4 w-4" />
          Terms &amp; Conditions
        </span>
        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 31, 2026 &middot; Preview Release
        </p>
      </div>

      <article className="space-y-8 text-sm leading-7 text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using StrideLab, you agree to these Terms of Service. If you do not
            agree, please do not use the application. StrideLab is provided as a personal running
            analytics, zone training, and GPS map visualization tool.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            2. Strava Integration &amp; Third-Party Services
          </h2>
          <p>
            StrideLab is an independent application and is not affiliated with, sponsored by, or
            endorsed by Strava, Inc. When Strava OAuth connectivity is enabled, your use of data
            imported from Strava remains subject to Strava&apos;s Terms of Service and Privacy
            Policy. StrideLab complies with all Strava API Brand Guidelines and Developer Agreement
            requirements.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            3. Athletic &amp; Health Disclaimer
          </h2>
          <p>
            Training zones, aerobic efficiency metrics, and workload indicators shown in StrideLab
            are for informational and educational purposes only and do not constitute medical advice
            or professional coaching. Consult a qualified physician before beginning or intensifying
            any endurance training program.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            4. Intellectual Property &amp; Exported Map Art
          </h2>
          <p>
            You retain full ownership of your personal activity data. Custom GPS map art graphics
            generated from your own recorded routes may be downloaded and used for personal,
            non-commercial purposes. The StrideLab interface, source code, and visual identity
            remain the property of StrideLab.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            5. Availability &amp; Changes
          </h2>
          <p>
            StrideLab is provided &ldquo;as is&rdquo; without warranties of uninterrupted
            availability. Features, API rate-limit handling, and these terms may be updated as the
            application evolves from preview to general availability.
          </p>
        </section>
      </article>
    </div>
  )
}
