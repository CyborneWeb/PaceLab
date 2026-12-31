export type LatLngTuple = [number, number] // [lat, lng]

export interface ShapePreset {
  id: string
  name: string
  closed: boolean
  /** Normalized coordinates in [-1, 1] where +x is East and +y is North */
  points: Array<[number, number]>
}

export interface CityPreset {
  id: string
  name: string
  country: string
  center: LatLngTuple
  zoom: number
}

export interface MatchedRouteResult {
  snappedPath: LatLngTuple[]
  targetPath: LatLngTuple[]
  distanceKm: number
  estimatedMinutes: number
  matchScorePct: number
  waypointCount: number
  routerUsed: string
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'ljubljana', name: 'Ljubljana', country: 'SI', center: [46.0569, 14.5058], zoom: 14 },
  { id: 'barcelona', name: 'Barcelona (Grid)', country: 'ES', center: [41.3917, 2.1649], zoom: 14 },
  { id: 'nyc', name: 'Manhattan', country: 'US', center: [40.758, -73.9855], zoom: 14 },
  { id: 'london', name: 'London', country: 'UK', center: [51.5115, -0.116], zoom: 14 },
  { id: 'berlin', name: 'Berlin', country: 'DE', center: [52.52, 13.405], zoom: 14 },
  { id: 'tokyo', name: 'Tokyo', country: 'JP', center: [35.6762, 139.6503], zoom: 14 },
]

function buildHeartPoints(samples = 24): Array<[number, number]> {
  const pts: Array<[number, number]> = []
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2
    const x = 16 * Math.pow(Math.sin(t), 3)
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    pts.push([x / 17, y / 17])
  }
  return pts
}

function buildStarPoints(outerR = 1, innerR = 0.44, spikes = 5): Array<[number, number]> {
  const pts: Array<[number, number]> = []
  const total = spikes * 2
  for (let i = 0; i < total; i++) {
    const angle = Math.PI / 2 - (i * Math.PI) / spikes
    const r = i % 2 === 0 ? outerR : innerR
    pts.push([Math.cos(angle) * r, Math.sin(angle) * r])
  }
  return pts
}

export const SHAPE_PRESETS: ShapePreset[] = [
  {
    id: 'heart',
    name: 'Heart',
    closed: true,
    points: buildHeartPoints(22),
  },
  {
    id: 'bolt',
    name: 'Lightning',
    closed: true,
    points: [
      [0.12, 1.0],
      [-0.65, 0.02],
      [-0.06, 0.02],
      [-0.24, -1.0],
      [0.68, 0.08],
      [0.06, 0.08],
    ],
  },
  {
    id: 'star',
    name: 'Star',
    closed: true,
    points: buildStarPoints(1, 0.45, 5),
  },
  {
    id: 'crown',
    name: 'Crown',
    closed: true,
    points: [
      [-0.95, -0.6],
      [-0.95, 0.55],
      [-0.45, 0.05],
      [0.0, 0.8],
      [0.45, 0.05],
      [0.95, 0.55],
      [0.95, -0.6],
    ],
  },
  {
    id: 'arrow',
    name: 'Arrow',
    closed: true,
    points: [
      [0.0, 1.0],
      [0.85, 0.1],
      [0.35, 0.1],
      [0.35, -0.95],
      [-0.35, -0.95],
      [-0.35, 0.1],
      [-0.85, 0.1],
    ],
  },
  {
    id: 'diamond',
    name: 'Diamond',
    closed: true,
    points: [
      [0.0, 1.0],
      [0.85, 0.0],
      [0.0, -1.0],
      [-0.85, 0.0],
    ],
  },
]

/**
 * Projects normalized shape coordinates onto real lat/lng coordinates centered on a city.
 */
export function projectShapeToLatLng(
  points: Array<[number, number]>,
  center: LatLngTuple,
  radiusKm: number,
  rotationDeg: number,
  closed: boolean,
): LatLngTuple[] {
  const [centerLat, centerLng] = center
  const rad = (rotationDeg * Math.PI) / 180
  const cosR = Math.cos(rad)
  const sinR = Math.sin(rad)

  const kmPerDegLat = 111.32
  const kmPerDegLng = Math.max(111.32 * Math.cos((centerLat * Math.PI) / 180), 15)

  const projected: LatLngTuple[] = points.map(([x, y]) => {
    const rx = x * cosR - y * sinR
    const ry = x * sinR + y * cosR
    const lat = centerLat + (ry * radiusKm) / kmPerDegLat
    const lng = centerLng + (rx * radiusKm) / kmPerDegLng
    return [Number(lat.toFixed(6)), Number(lng.toFixed(6))]
  })

  if (closed && projected.length > 2) {
    projected.push(projected[0])
  }

  return projected
}

/**
 * Computes Haversine distance in meters between two `[lat, lng]` points.
 */
export function haversineMeters(a: LatLngTuple, b: LatLngTuple): number {
  const R = 6371000
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const lat1 = (a[0] * Math.PI) / 180
  const lat2 = (b[0] * Math.PI) / 180
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Resamples a lat/lng polyline to `targetCount` evenly spaced anchor points along its arc length.
 */
export function resamplePolyline(path: LatLngTuple[], targetCount: number): LatLngTuple[] {
  if (path.length <= 2 || targetCount < 2) return path

  const cumDist: number[] = [0]
  for (let i = 1; i < path.length; i++) {
    cumDist.push(cumDist[i - 1] + haversineMeters(path[i - 1], path[i]))
  }
  const totalDist = cumDist[cumDist.length - 1]
  if (totalDist <= 1) return path

  const resampled: LatLngTuple[] = []
  for (let k = 0; k < targetCount; k++) {
    const targetD = (k / (targetCount - 1)) * totalDist
    let seg = 0
    while (seg < cumDist.length - 2 && cumDist[seg + 1] < targetD) {
      seg++
    }
    const segLen = Math.max(cumDist[seg + 1] - cumDist[seg], 1e-6)
    const t = Math.min(1, Math.max(0, (targetD - cumDist[seg]) / segLen))
    const p1 = path[seg]
    const p2 = path[seg + 1]
    resampled.push([
      Number((p1[0] + (p2[0] - p1[0]) * t).toFixed(6)),
      Number((p1[1] + (p2[1] - p1[1]) * t).toFixed(6)),
    ])
  }

  return resampled
}

/**
 * Computes a 0-100% shape similarity score comparing the snapped street path
 * against the ideal target shape using symmetric average nearest-point distance.
 */
function computeShapeMatchScore(
  targetPath: LatLngTuple[],
  snappedPath: LatLngTuple[],
  scaleMeters: number,
): number {
  const targetSamples = resamplePolyline(targetPath, 48)
  const snappedSamples = resamplePolyline(snappedPath, 48)

  const avgNearest = (from: LatLngTuple[], to: LatLngTuple[]) => {
    let sum = 0
    for (const p of from) {
      let best = Infinity
      for (const q of to) {
        const d = haversineMeters(p, q)
        if (d < best) best = d
      }
      sum += best
    }
    return sum / Math.max(from.length, 1)
  }

  const errMeters = (avgNearest(targetSamples, snappedSamples) + avgNearest(snappedSamples, targetSamples)) / 2
  const normalizedErr = errMeters / Math.max(scaleMeters * 0.42, 120)
  return Math.round(Math.max(18, Math.min(99, (1 - normalizedErr) * 100)))
}

interface OsrmRouteResponse {
  code: string
  routes?: Array<{
    distance: number // meters
    duration: number // seconds
    geometry: {
      coordinates: Array<[number, number]> // [lng, lat]
    }
  }>
}

const ROUTERS = [
  {
    name: 'OpenStreetMap Foot Router',
    buildUrl: (coordsParam: string) =>
      `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coordsParam}?overview=full&geometries=geojson&steps=false&continue_straight=false`,
  },
  {
    name: 'OSRM Public Router',
    buildUrl: (coordsParam: string) =>
      `https://router.project-osrm.org/route/v1/foot/${coordsParam}?overview=full&geometries=geojson&steps=false&continue_straight=false`,
  },
]

/**
 * Matches a target shape polyline to the closest real runnable streets using OSRM foot routing.
 */
export async function matchShapeToRoads(
  targetPath: LatLngTuple[],
  waypointDensity: number,
  estimatedRadiusKm: number,
): Promise<MatchedRouteResult> {
  const waypoints = resamplePolyline(targetPath, Math.max(6, Math.min(28, waypointDensity)))
  const coordsParam = waypoints.map(([lat, lng]) => `${lng},${lat}`).join(';')

  let lastError = 'Routing server unreachable'

  for (const router of ROUTERS) {
    try {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 14000)

      const res = await fetch(router.buildUrl(coordsParam), {
        signal: controller.signal,
      })
      window.clearTimeout(timer)

      if (!res.ok) {
        lastError = `${router.name} returned HTTP ${res.status}`
        continue
      }

      const data = (await res.json()) as OsrmRouteResponse
      const route = data.routes?.[0]
      if (data.code !== 'Ok' || !route || route.geometry.coordinates.length < 2) {
        lastError = `${router.name} could not find walkable roads at this location`
        continue
      }

      const snappedPath: LatLngTuple[] = route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
      const distanceKm = Number((route.distance / 1000).toFixed(2))
      // Estimate running time at ~5:15 /km rather than OSRM's walking duration
      const estimatedMinutes = Math.max(1, Math.round(distanceKm * 5.25))
      const matchScorePct = computeShapeMatchScore(
        targetPath,
        snappedPath,
        estimatedRadiusKm * 1000,
      )

      return {
        snappedPath,
        targetPath,
        distanceKm,
        estimatedMinutes,
        matchScorePct,
        waypointCount: waypoints.length,
        routerUsed: router.name,
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error during road matching'
    }
  }

  throw new Error(
    `Could not snap shape to streets here (${lastError}). Try moving the shape onto a denser road network or reducing detail.`,
  )
}

export interface CitySearchResult {
  displayName: string
  lat: number
  lng: number
}

/**
 * Searches any city or neighborhood worldwide via OpenStreetMap Nominatim.
 */
export async function searchCityLocation(query: string): Promise<CitySearchResult[]> {
  const trimmed = query.trim()
  if (!trimmed) return []

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  })
  if (!res.ok) {
    throw new Error('Location search is temporarily unavailable.')
  }
  const rows = (await res.json()) as Array<{ display_name: string; lat: string; lon: string }>
  return rows.map((row) => ({
    displayName: row.display_name,
    lat: Number(row.lat),
    lng: Number(row.lon),
  }))
}

/**
 * Exports a matched street route as a standard GPX 1.1 file ready for Garmin, Apple Watch, or Strava Routes.
 */
export function buildGpxXml(routeName: string, path: LatLngTuple[]): string {
  const safeName = routeName.replace(/[<>&"']/g, '')
  const nowIso = new Date().toISOString()
  const pointsXml = path
    .map(([lat, lng]) => `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}"></trkpt>`)
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="PaceLab GPS Route Art" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${safeName}</name>
    <time>${nowIso}</time>
  </metadata>
  <trk>
    <name>${safeName}</name>
    <type>running</type>
    <trkseg>
${pointsXml}
    </trkseg>
  </trk>
</gpx>`
}
