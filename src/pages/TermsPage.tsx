import { PageShell } from '../components/MotionPrimitives'
import { useLanguage } from '../context/LanguageContext'

export function TermsPage() {
  const { bi } = useLanguage()

  return (
    <PageShell className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2">
        <p className="metric-num text-xs text-accent font-medium">
          {bi('Legal & Compliance', 'Pravna določila')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
          {bi('Terms of Service', 'Pogoji uporabe')}
        </h1>
        <p className="metric-num text-xs text-faint">
          {bi('Last updated: January 1, 2027', 'Zadnja posodobitev: 1. januar 2027')}
        </p>
      </header>

      <article className="app-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-muted">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('1. Acceptance of Terms', '1. Sprejem pogojev')}
          </h2>
          <p>
            {bi(
              'By accessing or using PaceLab, you agree to these Terms of Service. PaceLab is provided as a personal running analytics, multi-sport zone training, and GPS route art tool.',
              'Z dostopom ali uporabo aplikacije PaceLab se strinjate s temi pogoji uporabe. PaceLab je namenjen osebni tekaški analitiki, večšportnim conam treninga in ustvarjanju GPS poti.',
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('2. Strava & Third-Party Services', '2. Strava in storitve tretjih oseb')}
          </h2>
          <p>
            {bi(
              'PaceLab is an independent application and is not affiliated with, sponsored by, or endorsed by Strava, Inc. Imported data remains subject to Strava’s Terms of Service. Map tiles and foot routing in Route Art Studio are powered by OpenStreetMap contributors.',
              'PaceLab je neodvisna aplikacija in ni povezana, sponzorirana ali potrjena s strani Strava, Inc. Za uvožene podatke še naprej veljajo pogoji uporabe Strave. Zemljevide in peš poti v studiu za risanje poti zagotavljajo sodelavci OpenStreetMap.',
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('3. Athletic & Route Safety', '3. Športna in prometna varnost')}
          </h2>
          <p>
            {bi(
              'Heart-rate zones, pace targets, and aerobic metrics are informational and do not constitute medical advice. Always verify generated GPX routes for traffic rules, lighting, and terrain safety before running them.',
              'Cone srčnega utripa, ciljni tempi in aerobni kazalniki so informativne narave in ne predstavljajo zdravniškega nasveta. Pred tekom po ustvarjenih GPX poteh vedno preverite prometne predpise, osvetlitev in varnost terena.',
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('4. Ownership & Availability', '4. Lastništvo in razpoložljivost')}
          </h2>
          <p>
            {bi(
              'You retain full ownership of your activity data, exported GPX files, PNG graphics, and videos. PaceLab is provided “as is” without warranties of uninterrupted availability.',
              'Ohranite popolno lastništvo nad svojimi podatki o aktivnostih, izvoženimi GPX datotekami, PNG grafikami in videoposnetki. PaceLab je na voljo »takšen, kot je«, brez jamstev o neprekinjeni razpoložljivosti.',
            )}
          </p>
        </section>
      </article>
    </PageShell>
  )
}
