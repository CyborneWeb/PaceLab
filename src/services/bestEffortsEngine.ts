import type { ActivityItem } from '../data/mockRuns'

export type EffortCategory = 'Speed' | 'Road' | 'Endurance'

export type EffortSource = 'strava-pr' | 'splits' | 'run-avg'

export type EffortTimeframeId = 'ALL' | '1Y' | '90D' | '30D'

export interface EffortDistanceSpec {
  id: string
  label: string
  shortLabel: string
  distanceM: number
  category: EffortCategory
  stravaAliases: string[]
}

export const BEST_EFFORT_DISTANCES: EffortDistanceSpec[] = [
  {
    id: '400m',
    label: '400m',
    shortLabel: '400m',
    distanceM: 400,
    category: 'Speed',
    stravaAliases: ['400m'],
  },
  {
    id: 'half-mile',
    label: '1/2 Mile',
    shortLabel: '0.5 mi',
    distanceM: 804.67,
    category: 'Speed',
    stravaAliases: ['1/2 mile', 'half mile', 'half-mile', '800m'],
  },
  {
    id: '1k',
    label: '1K',
    shortLabel: '1K',
    distanceM: 1000,
    category: 'Speed',
    stravaAliases: ['1k', '1km'],
  },
  {
    id: '1-mile',
    label: '1 Mile',
    shortLabel: '1 mi',
    distanceM: 1609.34,
    category: 'Speed',
    stravaAliases: ['1 mile', 'mile'],
  },
  {
    id: '2-mile',
    label: '2 Mile',
    shortLabel: '2 mi',
    distanceM: 3218.69,
    category: 'Speed',
    stravaAliases: ['2 mile', '2 miles'],
  },
  {
    id: '5k',
    label: '5K',
    shortLabel: '5K',
    distanceM: 5000,
    category: 'Road',
    stravaAliases: ['5k', '5km'],
  },
  {
    id: '10k',
    label: '10K',
    shortLabel: '10K',
    distanceM: 10000,
    category: 'Road',
    stravaAliases: ['10k', '10km'],
  },
  {
    id: '15k',
    label: '15K',
    shortLabel: '15K',
    distanceM: 15000,
    category: 'Road',
    stravaAliases: ['15k', '15km'],
  },
  {
    id: '10-mile',
    label: '10 Mile',
    shortLabel: '10 mi',
    distanceM: 16093.4,
    category: 'Road',
    stravaAliases: ['10 mile', '10 miles'],
  },
  {
    id: '20k',
    label: '20K',
    shortLabel: '20K',
    distanceM: 20000,
    category: 'Endurance',
    stravaAliases: ['20k', '20km'],
  },
  {
    id: 'half-marathon',
    label: 'Half Marathon',
    shortLabel: 'HM',
    distanceM: 21097.5,
    category: 'Endurance',
    stravaAliases: ['half-marathon', 'half marathon'],
  },
  {
    id: '30k',
    label: '30K',
    shortLabel: '30K',
    distanceM: 30000,
    category: 'Endurance',
    stravaAliases: ['30k', '30km'],
  },
  {
    id: '40k',
    label: '40K',
    shortLabel: '40K',
    distanceM: 40000,
    category: 'Endurance',
    stravaAliases: ['40k', '40km'],
  },
  {
    id: 'marathon',
    label: 'Marathon',
    shortLabel: 'Full',
    distanceM: 42195,
    category: 'Endurance',
    stravaAliases: ['marathon'],
  },
]

export const EFFORT_TIMEFRAMES: Array<{
  id: EffortTimeframeId
  label: string
  days: number | null
}> = [
  { id: 'ALL', label: 'All Synced', days: null },
  { id: '1Y', label: 'Past Year', days: 365 },
  { id: '90D', label: '90 Days', days: 90 },
  { id: '30D', label: '30 Days', days: 30 },
]

export interface EffortMatch {
  activity: ActivityItem
  distanceId: string
  timeSec: number
  paceSecPerKm: number
  paceSecPerMile: number
  source: EffortSource
  stravaPrRank?: number | null
  splitRangeLabel?: string
}

export interface DistanceBestResult {
  spec: EffortDistanceSpec
  best: EffortMatch | null
  topAttempts: EffortMatch[]
  qualifyingRunCount: number
  predictedTimeSec: number | null
  predictedPaceSecPerKm: number | null
}

export interface BestEffortsReport {
  analyzedRunCount: number
  scannedOfficialCount: number
  unscannedStravaCount: number
  unlockedCount: number
  totalDistanceCount: number
  longestRunKm: number
  fastestPaceSecPerKm: number
  anchorSpecLabel: string | null
  results: DistanceBestResult[]
}

function normalizeLabel(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

/**
 * Finds the fastest contiguous window of length `targetKm` over 1-km splits,
 * supporting fractional boundary interpolation (e.g., 1.609 km or 21.0975 km).
 */
function findFastestSplitWindow(
  splits: ActivityItem['splits'],
  targetM: number,
): { timeSec: number; startKm: number; endKm: number } | null {
  const valid = splits.filter((s) => Number.isFinite(s.paceSec) && s.paceSec >= 120)
  if (valid.length === 0) return null

  const targetKm = targetM / 1000

  // Short distances (<= 1 km): derive from fastest single km split
  if (targetKm <= 1) {
    let bestSplit = valid[0]
    for (const sp of valid) {
      if (sp.paceSec < bestSplit.paceSec) bestSplit = sp
    }
    return {
      timeSec: bestSplit.paceSec * targetKm,
      startKm: bestSplit.km,
      endKm: bestSplit.km,
    }
  }

  const fullKms = Math.floor(targetKm)
  const remainder = targetKm - fullKms
  const neededSplits = remainder > 0.005 ? fullKms + 1 : fullKms

  if (valid.length < neededSplits) return null

  let bestTime = Infinity
  let bestStart = 0
  let bestEnd = 0

  for (let i = 0; i <= valid.length - neededSplits; i++) {
    if (remainder <= 0.005) {
      let sum = 0
      for (let j = 0; j < fullKms; j++) {
        sum += valid[i + j].paceSec
      }
      if (sum < bestTime) {
        bestTime = sum
        bestStart = valid[i].km
        bestEnd = valid[i + fullKms - 1].km
      }
    } else {
      // Option A: full splits [i .. i+fullKms-1] + fractional tail on split [i+fullKms]
      let sumRight = 0
      for (let j = 0; j < fullKms; j++) {
        sumRight += valid[i + j].paceSec
      }
      sumRight += valid[i + fullKms].paceSec * remainder

      if (sumRight < bestTime) {
        bestTime = sumRight
        bestStart = valid[i].km
        bestEnd = valid[i + fullKms].km
      }

      // Option B: fractional head on split [i] + full splits [i+1 .. i+fullKms]
      let sumLeft = valid[i].paceSec * remainder
      for (let j = 1; j <= fullKms; j++) {
        sumLeft += valid[i + j].paceSec
      }
      if (sumLeft < bestTime) {
        bestTime = sumLeft
        bestStart = valid[i].km
        bestEnd = valid[i + fullKms].km
      }
    }
  }

  if (!Number.isFinite(bestTime) || bestTime <= 0) return null
  return { timeSec: bestTime, startKm: bestStart, endKm: bestEnd }
}

function evaluateRunForDistance(
  run: ActivityItem,
  spec: EffortDistanceSpec,
): EffortMatch | null {
  const runDistanceM = run.distanceKm * 1000
  if (runDistanceM <= 0 || run.movingTimeSec <= 0) return null

  // 1. Official Strava GPS best_efforts (highest precision)
  if (run.bestEfforts && run.bestEfforts.length > 0) {
    const official = run.bestEfforts.find((be) => {
      const norm = normalizeLabel(be.name)
      if (spec.stravaAliases.includes(norm)) return true
      const deltaPct = Math.abs(be.distanceM - spec.distanceM) / spec.distanceM
      return deltaPct <= 0.015
    })

    if (official) {
      const timeSec = official.elapsedTimeSec > 0 ? official.elapsedTimeSec : official.movingTimeSec
      if (timeSec > 0) {
        const paceSecPerKm = timeSec / (spec.distanceM / 1000)
        return {
          activity: run,
          distanceId: spec.id,
          timeSec,
          paceSecPerKm,
          paceSecPerMile: paceSecPerKm * 1.60934,
          source: 'strava-pr',
          stravaPrRank: official.prRank,
        }
      }
    }
  }

  // Must actually cover the target distance (0.8% tolerance for GPS watch short-measurement)
  if (runDistanceM < spec.distanceM * 0.992) return null

  // 2. Contiguous km-split sliding window (official Strava splits or rich sample splits)
  const hasTrustworthySplits =
    run.splits.length > 0 && (Boolean(run.hasOfficialSplits) || !run.stravaId)

  if (hasTrustworthySplits) {
    const splitMatch = findFastestSplitWindow(run.splits, spec.distanceM)
    if (splitMatch) {
      const paceSecPerKm = splitMatch.timeSec / (spec.distanceM / 1000)
      return {
        activity: run,
        distanceId: spec.id,
        timeSec: Math.round(splitMatch.timeSec),
        paceSecPerKm,
        paceSecPerMile: paceSecPerKm * 1.60934,
        source: 'splits',
        splitRangeLabel:
          splitMatch.startKm === splitMatch.endKm
            ? `km ${splitMatch.startKm}`
            : `km ${splitMatch.startKm}–${splitMatch.endKm}`,
      }
    }
  }

  // 3. Qualifying full-run pace average fallback
  const avgSecPerM = run.movingTimeSec / runDistanceM
  const timeSec = Math.round(avgSecPerM * spec.distanceM)
  if (timeSec <= 0) return null
  const paceSecPerKm = timeSec / (spec.distanceM / 1000)

  return {
    activity: run,
    distanceId: spec.id,
    timeSec,
    paceSecPerKm,
    paceSecPerMile: paceSecPerKm * 1.60934,
    source: 'run-avg',
  }
}

/**
 * Peter Riegel endurance formula: T2 = T1 * (D2 / D1)^1.06
 */
export function predictRiegelTimeSec(
  anchorTimeSec: number,
  anchorDistanceM: number,
  targetDistanceM: number,
): number {
  if (anchorTimeSec <= 0 || anchorDistanceM <= 0 || targetDistanceM <= 0) return 0
  return Math.round(anchorTimeSec * Math.pow(targetDistanceM / anchorDistanceM, 1.06))
}

export function analyzeBestEfforts(
  runsOnly: ActivityItem[],
  timeframeId: EffortTimeframeId,
): BestEffortsReport {
  const tf = EFFORT_TIMEFRAMES.find((t) => t.id === timeframeId) ?? EFFORT_TIMEFRAMES[0]
  const cutoff = tf.days ? Date.now() - tf.days * 24 * 60 * 60 * 1000 : null

  const runs = runsOnly.filter((a) => {
    if (!a.isRun || a.distanceKm <= 0 || a.movingTimeSec <= 0) return false
    if (!cutoff) return true
    return new Date(`${a.date}T12:00:00`).getTime() >= cutoff
  })

  const rawResults = BEST_EFFORT_DISTANCES.map((spec) => {
    const matches: EffortMatch[] = []
    for (const run of runs) {
      const m = evaluateRunForDistance(run, spec)
      if (m) matches.push(m)
    }
    matches.sort((a, b) => a.timeSec - b.timeSec)
    return {
      spec,
      best: matches[0] ?? null,
      topAttempts: matches.slice(0, 5),
      qualifyingRunCount: matches.length,
    }
  })

  // Select best endurance anchor for Riegel projections (prefer 10K -> HM -> 5K -> 15K -> 1 Mile -> 1K)
  const anchorPriority = ['10k', 'half-marathon', '5k', '15k', '20k', '1-mile', '1k']
  let anchor: { label: string; distanceM: number; timeSec: number } | null = null
  for (const id of anchorPriority) {
    const found = rawResults.find((r) => r.spec.id === id && r.best)
    if (found?.best) {
      anchor = {
        label: found.spec.label,
        distanceM: found.spec.distanceM,
        timeSec: found.best.timeSec,
      }
      break
    }
  }

  const results: DistanceBestResult[] = rawResults.map((row) => {
    const predictedTimeSec = anchor
      ? predictRiegelTimeSec(anchor.timeSec, anchor.distanceM, row.spec.distanceM)
      : null
    const predictedPaceSecPerKm =
      predictedTimeSec && predictedTimeSec > 0
        ? predictedTimeSec / (row.spec.distanceM / 1000)
        : null
    return {
      ...row,
      predictedTimeSec,
      predictedPaceSecPerKm,
    }
  })

  const scannedOfficialCount = runs.filter((r) => Boolean(r.hasDetailLoaded)).length
  const unscannedStravaCount = runs.filter((r) => Boolean(r.stravaId && !r.hasDetailLoaded)).length
  const unlockedCount = results.filter((r) => Boolean(r.best)).length
  const longestRunKm =
    runs.length > 0 ? Number(Math.max(...runs.map((r) => r.distanceKm)).toFixed(1)) : 0
  const fastestPaceSecPerKm =
    runs.length > 0
      ? Math.min(...runs.filter((r) => r.avgPaceSecPerKm > 0).map((r) => r.avgPaceSecPerKm))
      : 0

  return {
    analyzedRunCount: runs.length,
    scannedOfficialCount,
    unscannedStravaCount,
    unlockedCount,
    totalDistanceCount: BEST_EFFORT_DISTANCES.length,
    longestRunKm,
    fastestPaceSecPerKm: Number.isFinite(fastestPaceSecPerKm) ? fastestPaceSecPerKm : 0,
    anchorSpecLabel: anchor?.label ?? null,
    results,
  }
}

/**
 * Selects the highest-probability unscanned Strava runs for official PR deep-scanning:
 * races, fastest runs per distance bracket, and longest endurance runs (capped to 25).
 */
export function selectBestScanCandidates(runsOnly: ActivityItem[], limit = 25): string[] {
  const unscanned = runsOnly.filter(
    (r) => r.isRun && Boolean(r.stravaId) && !r.hasDetailLoaded && r.distanceKm >= 0.4,
  )
  if (unscanned.length === 0) return []

  const picked = new Set<string>()
  const addTop = (list: ActivityItem[], count: number) => {
    for (const item of list.slice(0, count)) {
      if (picked.size >= limit) break
      picked.add(item.id)
    }
  }

  // 1. All races first
  addTop(
    unscanned.filter((r) => r.type === 'Race').sort((a, b) => a.avgPaceSecPerKm - b.avgPaceSecPerKm),
    8,
  )

  // 2. Fastest runs across key distance tiers
  const byFastest = (minKm: number, maxKm: number) =>
    unscanned
      .filter((r) => r.distanceKm >= minKm && r.distanceKm < maxKm && r.avgPaceSecPerKm > 0)
      .sort((a, b) => a.avgPaceSecPerKm - b.avgPaceSecPerKm)

  addTop(byFastest(0.4, 6), 5) // 400m, 1/2 mi, 1k, 1 mi, 5k
  addTop(byFastest(5, 12), 5) // 5k, 10k
  addTop(byFastest(10, 22), 5) // 10k, 15k, 10mi, 20k, HM
  addTop(byFastest(20, 100), 6) // HM, 30k, 40k, Marathon

  // 3. Longest endurance runs (for 30k / 40k / Marathon)
  addTop([...unscanned].sort((a, b) => b.distanceKm - a.distanceKm), 6)

  // 4. Fill remaining slots with fastest overall remaining runs
  addTop(
    [...unscanned]
      .filter((r) => r.avgPaceSecPerKm > 0)
      .sort((a, b) => a.avgPaceSecPerKm - b.avgPaceSecPerKm),
    limit,
  )

  return Array.from(picked).slice(0, limit)
}
