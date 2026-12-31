export type WorkoutType = 'Easy' | 'Tempo' | 'Long' | 'Intervals' | 'Race'

export interface ZoneDistribution {
  z1: number // minutes
  z2: number
  z3: number
  z4: number
  z5: number
}

export interface KmSplit {
  km: number
  paceSec: number
  avgHr: number
  elevationDelta: number
}

export interface MockRun {
  id: string
  name: string
  date: string
  location: string
  coordinatesLabel: string
  type: WorkoutType
  distanceKm: number
  movingTimeSec: number
  avgPaceSecPerKm: number
  avgHr: number
  maxHr: number
  elevationGainM: number
  cadenceSpm: number
  aerobicEfficiency: number // speed / HR * 100
  zones: ZoneDistribution
  splits: KmSplit[]
  svgPath: string
  startPoint: [number, number]
  endPoint: [number, number]
  elevationProfile: number[]
}

export interface WeeklyVolumePoint {
  weekLabel: string
  distanceKm: number
  avgPaceSec: number
  runsCount: number
  aerobicSharePct: number
}

export const MOCK_RUNS: MockRun[] = [
  {
    id: 'run-alpine-ridge',
    name: 'Alpine Ridge Long Loop',
    date: '2026-12-28',
    location: 'Ljubljana Foothills, SI',
    coordinatesLabel: '46.0569° N, 14.5058° E',
    type: 'Long',
    distanceKm: 24.6,
    movingTimeSec: 7112,
    avgPaceSecPerKm: 289, // 4:49 /km
    avgHr: 149,
    maxHr: 168,
    elevationGainM: 412,
    cadenceSpm: 174,
    aerobicEfficiency: 1.41,
    zones: { z1: 9, z2: 76, z3: 27, z4: 6, z5: 0 },
    splits: [
      { km: 1, paceSec: 304, avgHr: 136, elevationDelta: 12 },
      { km: 2, paceSec: 296, avgHr: 142, elevationDelta: 24 },
      { km: 3, paceSec: 292, avgHr: 145, elevationDelta: 38 },
      { km: 4, paceSec: 308, avgHr: 152, elevationDelta: 56 },
      { km: 5, paceSec: 284, avgHr: 148, elevationDelta: -18 },
      { km: 6, paceSec: 278, avgHr: 149, elevationDelta: -32 },
      { km: 7, paceSec: 286, avgHr: 151, elevationDelta: 14 },
      { km: 8, paceSec: 281, avgHr: 154, elevationDelta: -8 },
    ],
    svgPath:
      'M 88 262 C 74 236, 70 198, 96 172 C 122 146, 114 106, 146 84 C 178 62, 224 64, 256 88 C 288 112, 326 116, 336 154 C 346 192, 312 228, 282 246 C 252 264, 220 296, 178 298 C 136 300, 102 288, 88 262 Z',
    startPoint: [88, 262],
    endPoint: [94, 256],
    elevationProfile: [295, 312, 345, 388, 442, 495, 518, 476, 420, 380, 342, 305],
  },
  {
    id: 'run-riverfront-half',
    name: 'Riverfront Threshold Half',
    date: '2026-12-24',
    location: 'Sava River Trail',
    coordinatesLabel: '46.0914° N, 14.5342° E',
    type: 'Race',
    distanceKm: 21.1,
    movingTimeSec: 5317,
    avgPaceSecPerKm: 252, // 4:12 /km
    avgHr: 168,
    maxHr: 183,
    elevationGainM: 118,
    cadenceSpm: 182,
    aerobicEfficiency: 1.54,
    zones: { z1: 2, z2: 14, z3: 32, z4: 36, z5: 5 },
    splits: [
      { km: 1, paceSec: 262, avgHr: 152, elevationDelta: 4 },
      { km: 2, paceSec: 256, avgHr: 160, elevationDelta: 6 },
      { km: 3, paceSec: 254, avgHr: 164, elevationDelta: -2 },
      { km: 4, paceSec: 251, avgHr: 167, elevationDelta: 8 },
      { km: 5, paceSec: 249, avgHr: 170, elevationDelta: 3 },
      { km: 6, paceSec: 248, avgHr: 172, elevationDelta: -5 },
      { km: 7, paceSec: 246, avgHr: 175, elevationDelta: 2 },
      { km: 8, paceSec: 242, avgHr: 179, elevationDelta: -4 },
    ],
    svgPath:
      'M 64 252 C 92 224, 126 238, 154 206 C 182 174, 180 124, 218 106 C 256 88, 294 114, 326 92 C 348 78, 356 118, 336 144 C 316 170, 268 168, 242 198 C 216 228, 198 268, 152 276 C 106 284, 82 268, 64 252',
    startPoint: [64, 252],
    endPoint: [326, 92],
    elevationProfile: [280, 284, 291, 288, 296, 304, 302, 298, 292, 289, 285, 282],
  },
  {
    id: 'run-bridges-tempo',
    name: 'City Bridges Cruise Tempo',
    date: '2026-12-21',
    location: 'Downtown Embankment',
    coordinatesLabel: '46.0511° N, 14.5060° E',
    type: 'Tempo',
    distanceKm: 12.4,
    movingTimeSec: 3249,
    avgPaceSecPerKm: 262, // 4:22 /km
    avgHr: 162,
    maxHr: 176,
    elevationGainM: 84,
    cadenceSpm: 179,
    aerobicEfficiency: 1.5,
    zones: { z1: 4, z2: 14, z3: 17, z4: 19, z5: 0 },
    splits: [
      { km: 1, paceSec: 292, avgHr: 139, elevationDelta: 2 },
      { km: 2, paceSec: 280, avgHr: 148, elevationDelta: 4 },
      { km: 3, paceSec: 254, avgHr: 162, elevationDelta: 10 },
      { km: 4, paceSec: 251, avgHr: 166, elevationDelta: -6 },
      { km: 5, paceSec: 250, avgHr: 168, elevationDelta: 5 },
      { km: 6, paceSec: 249, avgHr: 171, elevationDelta: -4 },
      { km: 7, paceSec: 252, avgHr: 172, elevationDelta: 8 },
      { km: 8, paceSec: 274, avgHr: 158, elevationDelta: -9 },
    ],
    svgPath:
      'M 82 220 L 138 220 C 156 220, 166 206, 174 188 L 198 134 C 208 112, 236 106, 256 122 L 306 160 C 328 178, 326 212, 302 228 L 248 264 C 224 280, 188 282, 164 264 L 116 232 C 98 220, 90 220, 82 220 Z',
    startPoint: [82, 220],
    endPoint: [88, 224],
    elevationProfile: [298, 301, 306, 314, 309, 316, 322, 315, 310, 304, 300, 298],
  },
  {
    id: 'run-track-vo2',
    name: '6 × 1000m Track Intervals',
    date: '2026-12-18',
    location: 'Stadium Oval',
    coordinatesLabel: '46.0682° N, 14.4991° E',
    type: 'Intervals',
    distanceKm: 10.8,
    movingTimeSec: 2722,
    avgPaceSecPerKm: 252, // 4:12 /km
    avgHr: 164,
    maxHr: 187,
    elevationGainM: 16,
    cadenceSpm: 186,
    aerobicEfficiency: 1.51,
    zones: { z1: 8, z2: 12, z3: 7, z4: 10, z5: 8 },
    splits: [
      { km: 1, paceSec: 300, avgHr: 138, elevationDelta: 0 },
      { km: 2, paceSec: 228, avgHr: 174, elevationDelta: 0 },
      { km: 3, paceSec: 282, avgHr: 152, elevationDelta: 0 },
      { km: 4, paceSec: 226, avgHr: 179, elevationDelta: 0 },
      { km: 5, paceSec: 285, avgHr: 154, elevationDelta: 0 },
      { km: 6, paceSec: 224, avgHr: 183, elevationDelta: 0 },
      { km: 7, paceSec: 288, avgHr: 156, elevationDelta: 0 },
      { km: 8, paceSec: 223, avgHr: 186, elevationDelta: 0 },
    ],
    svgPath:
      'M 132 128 L 268 128 A 56 56 0 0 1 268 240 L 132 240 A 56 56 0 0 1 132 128 Z M 136 138 L 264 138 A 46 46 0 0 1 264 230 L 136 230 A 46 46 0 0 1 136 138 Z',
    startPoint: [132, 128],
    endPoint: [268, 240],
    elevationProfile: [300, 300, 301, 300, 300, 301, 300, 300, 301, 300, 300, 300],
  },
  {
    id: 'run-park-aerobic',
    name: 'Morning Park Aerobic Base',
    date: '2026-12-16',
    location: 'Tivoli Park Loop',
    coordinatesLabel: '46.0545° N, 14.4946° E',
    type: 'Easy',
    distanceKm: 9.6,
    movingTimeSec: 2947,
    avgPaceSecPerKm: 307, // 5:07 /km
    avgHr: 141,
    maxHr: 152,
    elevationGainM: 92,
    cadenceSpm: 172,
    aerobicEfficiency: 1.38,
    zones: { z1: 7, z2: 39, z3: 3, z4: 0, z5: 0 },
    splits: [
      { km: 1, paceSec: 318, avgHr: 132, elevationDelta: 6 },
      { km: 2, paceSec: 310, avgHr: 138, elevationDelta: 14 },
      { km: 3, paceSec: 308, avgHr: 141, elevationDelta: 12 },
      { km: 4, paceSec: 304, avgHr: 142, elevationDelta: -8 },
      { km: 5, paceSec: 302, avgHr: 143, elevationDelta: -10 },
      { km: 6, paceSec: 305, avgHr: 144, elevationDelta: 8 },
      { km: 7, paceSec: 301, avgHr: 144, elevationDelta: -6 },
      { km: 8, paceSec: 298, avgHr: 145, elevationDelta: -4 },
    ],
    svgPath:
      'M 110 264 C 84 238, 92 184, 128 164 C 164 144, 160 98, 206 94 C 252 90, 294 128, 286 176 C 278 224, 234 218, 212 246 C 190 274, 136 290, 110 264 Z',
    startPoint: [110, 264],
    endPoint: [116, 260],
    elevationProfile: [302, 310, 326, 338, 332, 322, 328, 334, 324, 314, 308, 302],
  },
  {
    id: 'run-harbor-shakeout',
    name: 'Dawn Recovery Shakeout',
    date: '2026-12-14',
    location: 'Canal Promenade',
    coordinatesLabel: '46.0462° N, 14.5108° E',
    type: 'Easy',
    distanceKm: 6.4,
    movingTimeSec: 2048,
    avgPaceSecPerKm: 320, // 5:20 /km
    avgHr: 134,
    maxHr: 144,
    elevationGainM: 34,
    cadenceSpm: 170,
    aerobicEfficiency: 1.39,
    zones: { z1: 14, z2: 20, z3: 0, z4: 0, z5: 0 },
    splits: [
      { km: 1, paceSec: 332, avgHr: 126, elevationDelta: 2 },
      { km: 2, paceSec: 324, avgHr: 132, elevationDelta: 4 },
      { km: 3, paceSec: 318, avgHr: 135, elevationDelta: 6 },
      { km: 4, paceSec: 316, avgHr: 136, elevationDelta: -4 },
      { km: 5, paceSec: 314, avgHr: 137, elevationDelta: -6 },
      { km: 6, paceSec: 312, avgHr: 138, elevationDelta: -2 },
    ],
    svgPath:
      'M 80 246 Q 145 190, 200 184 T 320 124 Q 332 152, 294 180 T 174 236 Q 124 258, 80 246',
    startPoint: [80, 246],
    endPoint: [86, 242],
    elevationProfile: [294, 296, 300, 304, 302, 298, 296, 295, 294, 294, 294, 294],
  },
]

export const WEEKLY_VOLUME_SERIES: WeeklyVolumePoint[] = [
  { weekLabel: 'W1', distanceKm: 48.2, avgPaceSec: 296, runsCount: 4, aerobicSharePct: 78 },
  { weekLabel: 'W2', distanceKm: 54.6, avgPaceSec: 291, runsCount: 5, aerobicSharePct: 81 },
  { weekLabel: 'W3', distanceKm: 61.4, avgPaceSec: 287, runsCount: 5, aerobicSharePct: 80 },
  { weekLabel: 'W4', distanceKm: 44.0, avgPaceSec: 298, runsCount: 4, aerobicSharePct: 86 },
  { weekLabel: 'W5', distanceKm: 64.8, avgPaceSec: 282, runsCount: 5, aerobicSharePct: 79 },
  { weekLabel: 'W6', distanceKm: 71.2, avgPaceSec: 279, runsCount: 6, aerobicSharePct: 82 },
  { weekLabel: 'W7', distanceKm: 68.5, avgPaceSec: 275, runsCount: 5, aerobicSharePct: 80 },
  { weekLabel: 'W8', distanceKm: 84.9, avgPaceSec: 271, runsCount: 6, aerobicSharePct: 77 },
]

export function formatPace(secPerKm: number): string {
  const mins = Math.floor(secPerKm / 60)
  const secs = Math.round(secPerKm % 60)
  if (secs === 60) {
    return `${mins + 1}:00`
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function formatDuration(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = Math.round(totalSec % 60)
  if (hrs > 0) {
    return `${hrs}h ${mins.toString().padStart(2, '0')}m`
  }
  return `${mins}m ${secs.toString().padStart(2, '0')}s`
}
