import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Crosshair,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Pencil,
  RotateCw,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import {
  CITY_PRESETS,
  SHAPE_PRESETS,
  buildGpxXml,
  matchShapeToRoads,
  projectShapeToLatLng,
  searchCityLocation,
  type CitySearchResult,
  type LatLngTuple,
  type MatchedRouteResult,
} from '../services/mapArtEngine'

type StudioMode = 'preset' | 'freehand'

const TILE_URLS = {
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
}

export function MapArtPage() {
  const { theme } = useTheme()

  // Map & Shape State
  const [mode, setMode] = useState<StudioMode>('preset')
  const [selectedCityName, setSelectedCityName] = useState<string>('Ljubljana')
  const [shapeCenter, setShapeCenter] = useState<LatLngTuple>(CITY_PRESETS[0].center)
  const [selectedShapeId, setSelectedShapeId] = useState<string>(SHAPE_PRESETS[0].id)
  const [radiusKm, setRadiusKm] = useState<number>(1.0)
  const [rotationDeg, setRotationDeg] = useState<number>(0)
  const [waypointDensity, setWaypointDensity] = useState<number>(16)
  const [showTargetOverlay, setShowTargetOverlay] = useState<boolean>(true)

  // Freehand drawing state
  const [isDrawingActive, setIsDrawingActive] = useState<boolean>(false)
  const [freehandPath, setFreehandPath] = useState<LatLngTuple[]>([])
  const drawingPointerDownRef = useRef<boolean>(false)
  const freehandPointsRef = useRef<LatLngTuple[]>([])

  // City search state
  const [cityQuery, setCityQuery] = useState<string>('')
  const [cityResults, setCityResults] = useState<CitySearchResult[]>([])
  const [searchingCity, setSearchingCity] = useState<boolean>(false)

  // Matching / routing state
  const [isMatching, setIsMatching] = useState<boolean>(false)
  const [matchError, setMatchError] = useState<string | null>(null)
  const [matchedRoute, setMatchedRoute] = useState<MatchedRouteResult | null>(null)

  // Leaflet refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const targetLayerRef = useRef<L.Polyline | null>(null)
  const snappedGlowLayerRef = useRef<L.Polyline | null>(null)
  const snappedLayerRef = useRef<L.Polyline | null>(null)
  const centerMarkerRef = useRef<L.CircleMarker | null>(null)
  const startMarkerRef = useRef<L.CircleMarker | null>(null)
  const initialAutoMatchDoneRef = useRef<boolean>(false)

  const activePreset = useMemo(
    () => SHAPE_PRESETS.find((s) => s.id === selectedShapeId) ?? SHAPE_PRESETS[0],
    [selectedShapeId],
  )

  const targetPath = useMemo<LatLngTuple[]>(() => {
    if (mode === 'freehand') {
      return freehandPath
    }
    return projectShapeToLatLng(
      activePreset.points,
      shapeCenter,
      radiusKm,
      rotationDeg,
      activePreset.closed,
    )
  }, [mode, freehandPath, activePreset, shapeCenter, radiusKm, rotationDeg])

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: CITY_PRESETS[0].center,
      zoom: CITY_PRESETS[0].zoom,
      zoomControl: true,
    })

    const tiles = L.tileLayer(TILE_URLS[theme], {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map)

    mapRef.current = map
    tileLayerRef.current = tiles

    return () => {
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync tile theme when user switches dark/light mode
  useEffect(() => {
    if (!tileLayerRef.current) return
    tileLayerRef.current.setUrl(TILE_URLS[theme])
  }, [theme])

  // Handle clicking on map to move preset shape OR dragging to draw freehand
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (mode === 'freehand' && isDrawingActive) {
      map.dragging.disable()
      map.doubleClickZoom.disable()
      map.getContainer().style.cursor = 'crosshair'

      const onMouseDown = (e: L.LeafletMouseEvent) => {
        drawingPointerDownRef.current = true
        const pt: LatLngTuple = [e.latlng.lat, e.latlng.lng]
        freehandPointsRef.current = [pt]
        setFreehandPath([pt])
        setMatchedRoute(null)
      }

      const onMouseMove = (e: L.LeafletMouseEvent) => {
        if (!drawingPointerDownRef.current) return
        const pt: LatLngTuple = [e.latlng.lat, e.latlng.lng]
        const prev = freehandPointsRef.current[freehandPointsRef.current.length - 1]
        if (prev && Math.hypot(prev[0] - pt[0], prev[1] - pt[1]) < 0.00025) return
        freehandPointsRef.current = [...freehandPointsRef.current, pt]
        setFreehandPath(freehandPointsRef.current)
      }

      const onMouseUp = () => {
        if (!drawingPointerDownRef.current) return
        drawingPointerDownRef.current = false
        setIsDrawingActive(false)
      }

      map.on('mousedown', onMouseDown)
      map.on('mousemove', onMouseMove)
      map.on('mouseup', onMouseUp)

      return () => {
        map.off('mousedown', onMouseDown)
        map.off('mousemove', onMouseMove)
        map.off('mouseup', onMouseUp)
        map.dragging.enable()
        map.doubleClickZoom.enable()
        map.getContainer().style.cursor = ''
      }
    }

    map.dragging.enable()
    map.doubleClickZoom.enable()
    map.getContainer().style.cursor = ''

    const onMapClick = (e: L.LeafletMouseEvent) => {
      if (mode === 'preset') {
        setShapeCenter([
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6)),
        ])
      }
    }

    map.on('click', onMapClick)
    return () => {
      map.off('click', onMapClick)
    }
  }, [mode, isDrawingActive])

  // Draw / update target shape overlay on Leaflet map
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (targetLayerRef.current) {
      map.removeLayer(targetLayerRef.current)
      targetLayerRef.current = null
    }
    if (centerMarkerRef.current) {
      map.removeLayer(centerMarkerRef.current)
      centerMarkerRef.current = null
    }

    if (targetPath.length >= 2 && showTargetOverlay) {
      targetLayerRef.current = L.polyline(targetPath, {
        color: '#38BDF8',
        weight: 3,
        dashArray: '8 8',
        opacity: 0.85,
      }).addTo(map)
    }

    if (mode === 'preset' && showTargetOverlay) {
      centerMarkerRef.current = L.circleMarker(shapeCenter, {
        radius: 5,
        color: '#38BDF8',
        fillColor: '#090B10',
        fillOpacity: 1,
        weight: 2,
      }).addTo(map)
    }
  }, [targetPath, showTargetOverlay, mode, shapeCenter])

  // Draw / update snapped real-road polyline on Leaflet map
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (snappedGlowLayerRef.current) {
      map.removeLayer(snappedGlowLayerRef.current)
      snappedGlowLayerRef.current = null
    }
    if (snappedLayerRef.current) {
      map.removeLayer(snappedLayerRef.current)
      snappedLayerRef.current = null
    }
    if (startMarkerRef.current) {
      map.removeLayer(startMarkerRef.current)
      startMarkerRef.current = null
    }

    if (matchedRoute && matchedRoute.snappedPath.length >= 2) {
      snappedGlowLayerRef.current = L.polyline(matchedRoute.snappedPath, {
        color: '#FF4D24',
        weight: 10,
        opacity: 0.25,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map)

      snappedLayerRef.current = L.polyline(matchedRoute.snappedPath, {
        color: '#FF4D24',
        weight: 4.5,
        opacity: 0.96,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map)

      startMarkerRef.current = L.circleMarker(matchedRoute.snappedPath[0], {
        radius: 7,
        color: '#FFFFFF',
        fillColor: '#10B981',
        fillOpacity: 1,
        weight: 2.5,
      })
        .bindTooltip('Start / Finish', { direction: 'top' })
        .addTo(map)
    }
  }, [matchedRoute])

  const runRoadMatching = useCallback(
    async (pathToMatch: LatLngTuple[], density: number, estRadiusKm: number) => {
      if (pathToMatch.length < 3) {
        setMatchError('Draw a shape on the map first (at least a few points).')
        return
      }
      setIsMatching(true)
      setMatchError(null)
      try {
        const result = await matchShapeToRoads(pathToMatch, density, estRadiusKm)
        setMatchedRoute(result)
      } catch (err) {
        setMatchError(err instanceof Error ? err.message : 'Unable to snap shape to streets.')
      } finally {
        setIsMatching(false)
      }
    },
    [],
  )

  // Auto-snap initial Heart over Ljubljana once on mount so page opens alive
  useEffect(() => {
    if (initialAutoMatchDoneRef.current) return
    initialAutoMatchDoneRef.current = true
    void runRoadMatching(targetPath, waypointDensity, radiusKm)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSelectCity = (name: string, center: LatLngTuple, zoom = 14) => {
    setSelectedCityName(name)
    setShapeCenter(center)
    setCityResults([])
    setCityQuery('')
    setMatchedRoute(null)
    mapRef.current?.setView(center, zoom, { animate: true })
  }

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cityQuery.trim()) return
    setSearchingCity(true)
    setMatchError(null)
    try {
      const results = await searchCityLocation(cityQuery)
      setCityResults(results)
      if (results.length === 0) {
        setMatchError(`No location found for "${cityQuery}".`)
      }
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Location search failed.')
    } finally {
      setSearchingCity(false)
    }
  }

  const handleCenterOnMap = () => {
    const map = mapRef.current
    if (!map) return
    const c = map.getCenter()
    setShapeCenter([Number(c.lat.toFixed(6)), Number(c.lng.toFixed(6))])
  }

  const handleDownloadGpx = () => {
    if (!matchedRoute) return
    const shapeLabel = mode === 'freehand' ? 'custom-sketch' : activePreset.id
    const routeName = `PaceLab GPS Art - ${mode === 'freehand' ? 'Custom Sketch' : activePreset.name} (${selectedCityName})`
    const gpx = buildGpxXml(routeName, matchedRoute.snappedPath)
    const blob = new Blob([gpx], { type: 'application/gpx+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pacelab-${shapeLabel}-${selectedCityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.gpx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
            Street-Snapping GPS Art Generator
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            GPS Route Art Studio
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Drop a shape or sketch directly onto any city map — PaceLab snaps it to the closest
            runnable roads and exports a ready-to-run GPX route.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void runRoadMatching(targetPath, waypointDensity, radiusKm)}
            disabled={isMatching || targetPath.length < 3}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isMatching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            {isMatching ? 'Matching Streets...' : 'Match to Real Roads'}
          </button>

          <button
            type="button"
            onClick={handleDownloadGpx}
            disabled={!matchedRoute}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-surface-900 hover:border-brand-500/50 text-slate-900 dark:text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="h-4 w-4 text-brand-500" />
            Export GPX
          </button>
        </div>
      </div>

      {/* Studio Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. City / Location Picker */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-500" />
              1. Pick a City or Area
            </h2>

            <form onSubmit={handleCitySearch} className="flex gap-2">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search any city or neighborhood..."
                className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-surface-850 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-brand-500"
              />
              <button
                type="submit"
                disabled={searchingCity}
                className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-surface-800 text-white hover:bg-brand-500 transition-colors cursor-pointer"
                aria-label="Search city"
              >
                {searchingCity ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </button>
            </form>

            {cityResults.length > 0 && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {cityResults.map((res, idx) => (
                  <button
                    key={`${res.lat}-${res.lng}-${idx}`}
                    type="button"
                    onClick={() =>
                      handleSelectCity(res.displayName.split(',')[0], [res.lat, res.lng], 14)
                    }
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-brand-500/10 hover:text-brand-500 transition-colors cursor-pointer truncate"
                  >
                    {res.displayName}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {CITY_PRESETS.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelectCity(city.name, city.center, city.zoom)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    selectedCityName === city.name
                      ? 'border-brand-500 bg-brand-500/10 text-brand-600 dark:text-brand-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-700'
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Shape or Freehand Sketch */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-500" />
                2. Shape or Sketch
              </h2>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-50 dark:bg-surface-850 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('preset')
                    setIsDrawingActive(false)
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                    mode === 'preset'
                      ? 'bg-brand-500 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Presets
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('freehand')
                    setIsDrawingActive(true)
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                    mode === 'freehand'
                      ? 'bg-brand-500 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Draw
                </button>
              </div>
            </div>

            {mode === 'preset' ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {SHAPE_PRESETS.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => setSelectedShapeId(shape.id)}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedShapeId === shape.id
                          ? 'border-brand-500 bg-brand-500/12 text-brand-600 dark:text-brand-400'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-700'
                      }`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tip: Click anywhere on the map to reposition the shape, then press{' '}
                  <strong className="text-slate-700 dark:text-slate-200">Match to Real Roads</strong>.
                </p>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isDrawingActive
                    ? 'Click and drag directly on the map to sketch your route shape. Release when finished.'
                    : 'Sketch captured! Click "Match to Real Roads" to snap it onto streets, or draw again.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDrawingActive(true)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      isDrawingActive
                        ? 'border-brand-500 bg-brand-500/15 text-brand-500'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-500/50'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {isDrawingActive ? 'Drawing Active...' : 'Redraw on Map'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFreehandPath([])
                      setMatchedRoute(null)
                      setIsDrawingActive(true)
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
                    title="Clear sketch"
                  >
                    <Eraser className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Scale, Rotation & Road Fidelity */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <RotateCw className="h-4 w-4 text-brand-500" />
                3. Tune Fit &amp; Street Detail
              </h2>
              {mode === 'preset' && (
                <button
                  type="button"
                  onClick={handleCenterOnMap}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-brand-500 hover:text-brand-400 cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Center Here
                </button>
              )}
            </div>

            {mode === 'preset' && (
              <>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-400">Shape Size (Radius)</span>
                    <span className="metric-num font-semibold text-slate-900 dark:text-white">
                      {radiusKm.toFixed(1)} km
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={3.5}
                    step={0.1}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-400">
                      Rotation (Align with Grid)
                    </span>
                    <span className="metric-num font-semibold text-slate-900 dark:text-white">
                      {rotationDeg}&deg;
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={355}
                    step={5}
                    value={rotationDeg}
                    onChange={(e) => setRotationDeg(Number(e.target.value))}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                </div>
              </>
            )}

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-400">Street Anchor Points</span>
                <span className="metric-num font-semibold text-slate-900 dark:text-white">
                  {waypointDensity} pts
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={24}
                step={2}
                value={waypointDensity}
                onChange={(e) => setWaypointDensity(Number(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Lower = smoother running loops; Higher = tighter hugging of shape corners.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowTargetOverlay((prev) => !prev)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-surface-850 cursor-pointer"
            >
              {showTargetOverlay ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showTargetOverlay ? 'Hide Dashed Target Shape' : 'Show Dashed Target Shape'}
            </button>
          </div>
        </div>

        {/* Right Interactive Map + Telemetry Results */}
        <div className="lg:col-span-8 space-y-4">
          {/* Matched Route Telemetry Bar */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4">
              <p className="text-[11px] font-mono uppercase text-slate-500">Shape Match</p>
              <p className="mt-1 text-2xl font-extrabold metric-num text-emerald-500">
                {matchedRoute ? `${matchedRoute.matchScorePct}%` : '--'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4">
              <p className="text-[11px] font-mono uppercase text-slate-500">Street Distance</p>
              <p className="mt-1 text-2xl font-extrabold metric-num text-slate-900 dark:text-white">
                {matchedRoute ? (
                  <>
                    {matchedRoute.distanceKm}
                    <span className="text-xs font-normal text-slate-500 ml-1">km</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4">
              <p className="text-[11px] font-mono uppercase text-slate-500">Est. Run Time</p>
              <p className="mt-1 text-2xl font-extrabold metric-num text-brand-500">
                {matchedRoute ? (
                  <>
                    ~{matchedRoute.estimatedMinutes}
                    <span className="text-xs font-normal text-slate-500 ml-1">min</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
          </div>

          {matchError && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
              {matchError}
            </div>
          )}

          {/* Live Leaflet Map Container */}
          <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl bg-slate-950">
            <div ref={mapContainerRef} className="w-full h-[540px] z-0" />

            {/* Legend Overlay */}
            <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 px-3 py-2 rounded-xl bg-slate-950/85 backdrop-blur-md border border-slate-800 text-[11px] text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-400" />
                Target Shape
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-4 rounded-full bg-brand-500" />
                Matched Runnable Streets
              </span>
              {matchedRoute && (
                <span className="text-slate-400 font-mono hidden sm:inline">
                  via {matchedRoute.routerUsed}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
