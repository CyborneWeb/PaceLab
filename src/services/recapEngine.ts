import {
  formatDuration,
  formatPace,
  type ActivityItem,
  type SportCategory,
  type ZoneDistribution,
} from '../data/mockRuns'
import { translateDayLabel, type Language } from '../context/LanguageContext'

export type RecapPeriodId = '7D' | '30D' | '90D' | '1Y' | 'ALL'

export interface RecapPeriodOption {
  id: RecapPeriodId
  label: string
  labelSl: string
  headline: string
  headlineSl: string
  days: number | null
}

export const RECAP_PERIODS: RecapPeriodOption[] = [
  { id: '7D', label: '7 Days', labelSl: '7 dni', headline: 'Weekly Recap', headlineSl: 'Tedenski pregled', days: 7 },
  { id: '30D', label: '30 Days', labelSl: '30 dni', headline: 'Monthly Recap', headlineSl: 'Mesečni pregled', days: 30 },
  { id: '90D', label: '90 Days', labelSl: '90 dni', headline: 'Training Block', headlineSl: 'Cikel treninga', days: 90 },
  { id: '1Y', label: 'Past Year', labelSl: 'Zadnje leto', headline: 'Year in Motion', headlineSl: 'Leto v gibanju', days: 365 },
  { id: 'ALL', label: 'All Synced', labelSl: 'Vsi podatki', headline: 'All-Time Recap', headlineSl: 'Celotni pregled', days: null },
]

export interface SportRecapRow {
  category: SportCategory
  sessions: number
  minutes: number
  distanceKm: number
  pctTime: number
}

export interface DayOfWeekStat {
  dayIndex: number // 0 = Mon .. 6 = Sun
  label: string
  sessions: number
  minutes: number
}

export interface AthleteArchetype {
  title: string
  subtitle: string
  reason: string
}

export interface RecapSummary {
  period: RecapPeriodOption
  dateRangeLabel: string
  totalSessions: number
  runSessions: number
  crossSessions: number
  totalMovingSec: number
  totalDistanceKm: number
  runDistanceKm: number
  runMovingSec: number
  weightedRunPaceSec: number
  totalElevationM: number
  runElevationM: number
  marathonEquivalents: number
  everestRatio: number
  avgHrAll: number
  peakHrAll: number
  zones: ZoneDistribution
  totalZoneMins: number
  aerobicPct: number
  highIntensityPct: number
  sportBreakdown: SportRecapRow[]
  topSport: SportRecapRow | null
  dayOfWeekStats: DayOfWeekStat[]
  mostActiveDay: DayOfWeekStat | null
  longestStreakWeeks: number
  peakWeekKm: number
  longestRun: ActivityItem | null
  fastestRun: ActivityItem | null
  biggestClimb: ActivityItem | null
  signatureActivity: ActivityItem | null
  archetype: AthleteArchetype
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getIsoWeekKey(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`)
  const day = (d.getDay() + 6) % 7 // Mon = 0
  const thursday = new Date(d)
  thursday.setDate(d.getDate() - day + 3)
  const firstJan = new Date(thursday.getFullYear(), 0, 1)
  const weekNo = Math.ceil(((thursday.getTime() - firstJan.getTime()) / 86400000 + 1) / 7)
  return `${thursday.getFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

function deriveArchetype(params: {
  aerobicPct: number
  highIntensityPct: number
  sportCount: number
  crossSharePct: number
  runElevationPerKm: number
  weightedRunPaceSec: number
  longestStreakWeeks: number
  lang: Language
}): AthleteArchetype {
  const {
    aerobicPct,
    highIntensityPct,
    sportCount,
    crossSharePct,
    runElevationPerKm,
    weightedRunPaceSec,
    longestStreakWeeks,
    lang,
  } = params
  const sl = lang === 'sl'

  if (sportCount >= 3 && crossSharePct >= 28) {
    return {
      title: sl ? 'Hibridni vzdržljivostnik' : 'Hybrid Endurance',
      subtitle: sl ? 'Graditelj večšportne kondicije' : 'Multi-discipline engine builder',
      reason: sl
        ? `${crossSharePct} % vašega časa treninga je predstavljala vadba v ${sportCount} različnih športih.`
        : `${crossSharePct}% of your training time came from cross-training across ${sportCount} sports.`,
    }
  }
  if (runElevationPerKm >= 16) {
    return {
      title: sl ? 'Gorski plezalec' : 'Vertical Climber',
      subtitle: sl ? 'Trail tekač, ki kljubuje gravitaciji' : 'Gravity-defying trail runner',
      reason: sl
        ? `V povprečju ste premagali ${Math.round(runElevationPerKm)} m vzpona na vsak kilometer teka.`
        : `Averaged ${Math.round(runElevationPerKm)} m of climbing per kilometer of running.`,
    }
  }
  if (aerobicPct >= 76) {
    return {
      title: sl ? 'Aerobni stroj' : 'Aerobic Machine',
      subtitle: sl ? 'Discipliniran graditelj cone 1–2' : 'Disciplined Zone 1–2 base builder',
      reason: sl
        ? `${aerobicPct} % vseh minut srčnega utripa ste preživeli v aerobni bazi Z1–Z2.`
        : `${aerobicPct}% of your heart-rate minutes stayed in the aerobic base zones.`,
    }
  }
  if (weightedRunPaceSec > 0 && weightedRunPaceSec <= 270) {
    return {
      title: sl ? 'Lovec na tempo' : 'Threshold Chaser',
      subtitle: sl ? 'Hiter cestni tekač' : 'High-tempo road performer',
      reason: sl
        ? `Ohranili ste oster povprečni tekaški tempo ${formatPace(weightedRunPaceSec)} /km.`
        : `Held a sharp ${formatPace(weightedRunPaceSec)} /km weighted running pace across the block.`,
    }
  }
  if (highIntensityPct >= 38) {
    return {
      title: sl ? 'Lovec na intenzivnost' : 'Intensity Hunter',
      subtitle: sl ? 'Specialist za prag in VO2 max' : 'Threshold & VO2 specialist',
      reason: sl
        ? `${highIntensityPct} % celotne obremenitve srčnega utripa je bilo v conah Z3–Z5.`
        : `${highIntensityPct}% of total heart-rate load was spent in Zones 3–5.`,
    }
  }
  return {
    title: sl ? 'Zanesljivi metronom' : 'Steady Metronome',
    subtitle: sl ? 'Dosleden napredek iz tedna v teden' : 'Consistent week-over-week performer',
    reason: sl
      ? `Ohranili ste ritem z ${Math.max(longestStreakWeeks, 1)} aktivnimi tedni treninga.`
      : `Built momentum with ${Math.max(longestStreakWeeks, 1)} active training week${longestStreakWeeks === 1 ? '' : 's'} logged.`,
  }
}

export function generateRecapSummary(
  allActivities: ActivityItem[],
  periodId: RecapPeriodId,
  lang: Language = 'en',
): RecapSummary {
  const period = RECAP_PERIODS.find((p) => p.id === periodId) ?? RECAP_PERIODS[3]

  const filtered = (() => {
    if (!period.days) return allActivities
    const cutoff = Date.now() - period.days * 24 * 60 * 60 * 1000
    const inWindow = allActivities.filter(
      (a) => new Date(`${a.date}T12:00:00`).getTime() >= cutoff,
    )
    // If a short window has 0 activities in sample mode, keep empty honestly
    return inWindow
  })()

  const runs = filtered.filter((a) => a.isRun)
  const cross = filtered.filter((a) => !a.isRun)

  const sortedDates = [...filtered].map((a) => a.date).sort()
  const dateRangeLabel =
    sortedDates.length >= 2
      ? `${sortedDates[0]} → ${sortedDates[sortedDates.length - 1]}`
      : sortedDates[0] ?? 'No activities in period'

  const totalMovingSec = filtered.reduce((s, a) => s + a.movingTimeSec, 0)
  const totalDistanceKm = Number(filtered.reduce((s, a) => s + a.distanceKm, 0).toFixed(1))
  const runDistanceKm = Number(runs.reduce((s, a) => s + a.distanceKm, 0).toFixed(1))
  const runMovingSec = runs.reduce((s, a) => s + a.movingTimeSec, 0)
  const weightedRunPaceSec = runDistanceKm > 0 ? Math.round(runMovingSec / runDistanceKm) : 0
  const totalElevationM = Math.round(filtered.reduce((s, a) => s + a.elevationGainM, 0))
  const runElevationM = Math.round(runs.reduce((s, a) => s + a.elevationGainM, 0))

  const marathonEquivalents = Number((runDistanceKm / 42.195).toFixed(1))
  const everestRatio = Number((totalElevationM / 8849).toFixed(2))

  const avgHrAll =
    filtered.length > 0
      ? Math.round(filtered.reduce((s, a) => s + a.avgHr, 0) / filtered.length)
      : 0
  const peakHrAll = filtered.length > 0 ? Math.max(...filtered.map((a) => a.maxHr)) : 0

  const zones: ZoneDistribution = { z1: 0, z2: 0, z3: 0, z4: 0, z5: 0 }
  for (const act of filtered) {
    zones.z1 += act.zones.z1
    zones.z2 += act.zones.z2
    zones.z3 += act.zones.z3
    zones.z4 += act.zones.z4
    zones.z5 += act.zones.z5
  }
  const totalZoneMins = zones.z1 + zones.z2 + zones.z3 + zones.z4 + zones.z5
  const aerobicPct = Math.round(((zones.z1 + zones.z2) / Math.max(totalZoneMins, 1)) * 100)
  const highIntensityPct = totalZoneMins > 0 ? 100 - aerobicPct : 0

  // Sport breakdown
  const sportMap = new Map<SportCategory, { sessions: number; sec: number; km: number }>()
  for (const act of filtered) {
    const curr = sportMap.get(act.sportCategory) ?? { sessions: 0, sec: 0, km: 0 }
    curr.sessions += 1
    curr.sec += act.movingTimeSec
    curr.km += act.distanceKm
    sportMap.set(act.sportCategory, curr)
  }

  const sportBreakdown: SportRecapRow[] = Array.from(sportMap.entries())
    .map(([category, val]) => ({
      category,
      sessions: val.sessions,
      minutes: Math.round(val.sec / 60),
      distanceKm: Number(val.km.toFixed(1)),
      pctTime: Math.round((val.sec / Math.max(totalMovingSec, 1)) * 100),
    }))
    .sort((a, b) => b.minutes - a.minutes)

  // Day-of-week rhythm
  const dayBuckets: DayOfWeekStat[] = DAY_LABELS.map((_, idx) => ({
    dayIndex: idx,
    label: translateDayLabel(idx, lang),
    sessions: 0,
    minutes: 0,
  }))
  for (const act of filtered) {
    const d = new Date(`${act.date}T12:00:00`)
    const monFirst = (d.getDay() + 6) % 7
    dayBuckets[monFirst].sessions += 1
    dayBuckets[monFirst].minutes += Math.round(act.movingTimeSec / 60)
  }
  const mostActiveDay =
    filtered.length > 0
      ? [...dayBuckets].sort((a, b) => b.minutes - a.minutes || b.sessions - a.sessions)[0]
      : null

  // Weekly peak & active weeks
  const runKmByWeek = new Map<string, number>()
  const activeWeeks = new Set<string>()
  for (const act of filtered) {
    const wk = getIsoWeekKey(act.date)
    activeWeeks.add(wk)
    if (act.isRun) {
      runKmByWeek.set(wk, (runKmByWeek.get(wk) ?? 0) + act.distanceKm)
    }
  }
  const peakWeekKm = Number(Math.max(0, ...Array.from(runKmByWeek.values())).toFixed(1))
  const longestStreakWeeks = activeWeeks.size

  // Standout sessions
  const longestRun =
    runs.length > 0 ? [...runs].sort((a, b) => b.distanceKm - a.distanceKm)[0] : null
  const qualifiedFastRuns = runs.filter((r) => r.distanceKm >= 3 && r.avgPaceSecPerKm > 0)
  const fastestRun =
    qualifiedFastRuns.length > 0
      ? [...qualifiedFastRuns].sort((a, b) => a.avgPaceSecPerKm - b.avgPaceSecPerKm)[0]
      : runs.length > 0
        ? [...runs].sort((a, b) => a.avgPaceSecPerKm - b.avgPaceSecPerKm)[0]
        : null
  const biggestClimb =
    filtered.length > 0
      ? [...filtered].sort((a, b) => b.elevationGainM - a.elevationGainM)[0]
      : null

  const signatureActivity =
    longestRun ??
    filtered.find((a) => a.distanceKm > 0 && (Boolean(a.gpsPath?.length) || Boolean(a.svgPath))) ??
    filtered[0] ??
    null

  const crossMovingSec = cross.reduce((s, a) => s + a.movingTimeSec, 0)
  const crossSharePct = Math.round((crossMovingSec / Math.max(totalMovingSec, 1)) * 100)
  const runElevationPerKm = runDistanceKm > 0 ? runElevationM / runDistanceKm : 0

  const archetype = deriveArchetype({
    aerobicPct,
    highIntensityPct,
    sportCount: sportBreakdown.length,
    crossSharePct,
    runElevationPerKm,
    weightedRunPaceSec,
    longestStreakWeeks,
    lang,
  })

  return {
    period,
    dateRangeLabel,
    totalSessions: filtered.length,
    runSessions: runs.length,
    crossSessions: cross.length,
    totalMovingSec,
    totalDistanceKm,
    runDistanceKm,
    runMovingSec,
    weightedRunPaceSec,
    totalElevationM,
    runElevationM,
    marathonEquivalents,
    everestRatio,
    avgHrAll,
    peakHrAll,
    zones,
    totalZoneMins,
    aerobicPct,
    highIntensityPct,
    sportBreakdown,
    topSport: sportBreakdown[0] ?? null,
    dayOfWeekStats: dayBuckets,
    mostActiveDay,
    longestStreakWeeks,
    peakWeekKm,
    longestRun,
    fastestRun,
    biggestClimb,
    signatureActivity,
    archetype,
  }
}

export function buildRecapShareText(
  recap: RecapSummary,
  athleteName: string,
  lang: Language = 'en',
): string {
  if (lang === 'sl') {
    const lines = [
      `PaceLab ${recap.period.headlineSl} — ${athleteName}`,
      `Obdobje: ${recap.dateRangeLabel}`,
      `• ${recap.totalSessions} treningov skupaj (${formatDuration(recap.totalMovingSec)})`,
      `• Skupna razdalja (vsi športi): ${recap.totalDistanceKm.toFixed(1)} km`,
      ...(recap.runDistanceKm > 0
        ? [
            `• Tek: ${recap.runDistanceKm.toFixed(1)} km v ${recap.runSessions} tekih (povp. ${formatPace(recap.weightedRunPaceSec)} /km)`,
          ]
        : []),
      `• Premagani vzpon: +${recap.totalElevationM.toLocaleString()} m`,
      `• Ravnovesje con (vsi športi): ${recap.aerobicPct} % aerobno Z1–Z2 · ${recap.highIntensityPct} % Z3–Z5`,
      `• Profil športnika: ${recap.archetype.title} — ${recap.archetype.subtitle}`,
      ...(recap.longestRun
        ? [`• Najdaljši tek: ${recap.longestRun.name} (${recap.longestRun.distanceKm} km)`]
        : []),
    ]
    return lines.join('\n')
  }

  const lines = [
    `PaceLab ${recap.period.headline} — ${athleteName}`,
    `Period: ${recap.dateRangeLabel}`,
    `• ${recap.totalSessions} total sessions (${formatDuration(recap.totalMovingSec)})`,
    `• Total distance (all activities): ${recap.totalDistanceKm.toFixed(1)} km`,
    ...(recap.runDistanceKm > 0
      ? [
          `• Running: ${recap.runDistanceKm.toFixed(1)} km across ${recap.runSessions} runs (${formatPace(recap.weightedRunPaceSec)} /km avg)`,
        ]
      : []),
    `• Elevation gained: +${recap.totalElevationM.toLocaleString()} m`,
    `• Zone balance (all sports): ${recap.aerobicPct}% Aerobic Z1–Z2 · ${recap.highIntensityPct}% Mod–High Z3–Z5`,
    `• Athlete profile: ${recap.archetype.title} — ${recap.archetype.subtitle}`,
    ...(recap.longestRun
      ? [`• Longest run: ${recap.longestRun.name} (${recap.longestRun.distanceKm} km)`]
      : []),
  ]
  return lines.join('\n')
}
