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
  Pencil,
  Search,
  Wand2,
} from 'lucide-react'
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

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

export function MapArtPage() {
  const [mode, setMode] = useState<StudioMode>('preset')
  const [selectedCityName, setSelectedCityName] = useState<string>('Ljubljana')
  const [shapeCenter, setShapeCenter] = useState<LatLngTuple>(CITY_PRESETS[0].center)
  const [selectedShapeId, setSelectedShapeId] = useState<string>(SHAPE_PRESETS[0].id)
  const [radiusKm, setRadiusKm] = useState<number>(1.0)
  const [rotationDeg, setRotationDeg] = useState<number>(0)
  const [waypointDensity, setWaypointDensity] = useState<number>(16)
  const [showTargetOverlay, setShowTargetOverlay] = useState<boolean>(true)

  const [isDrawingActive, setIsDrawingActive] = useState<boolean>(false)
  const [freehandPath, setFreehandPath] = useState<LatLngTuple[]>([])
  const drawingPointerDownRef = useRef<boolean>(false)
  const freehandPointsRef = useRef<LatLngTuple[]>([])

  const [cityQuery, setCityQuery] = useState<string>('')
  const [cityResults, setCityResults] = useState<CitySearchResult[]>([])
  const [searchingCity, setSearchingCity] = useState<boolean>(false)

  const [isMatching, setIsMatching] = useState<boolean>(false)
  const [matchError, setMatchError] = useState<string | null>(null)
  const [matchedRoute, setMatchedRoute] = useState<MatchedRouteResult | null>(null)

  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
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

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: CITY_PRESETS[0].center,
      zoom: CITY_PRESETS[0].zoom,
      zoomControl: true,
    })

    L.tileLayer(OSM_TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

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
        color: '#2E6B8A',
        weight: 2.75,
        dashArray: '7 7',
        opacity: 0.9,
      }).addTo(map)
    }

    if (mode === 'preset' && showTargetOverlay) {
      centerMarkerRef.current = L.circleMarker(shapeCenter, {
        radius: 5,
        color: '#2E6B8A',
        fillColor: '#FCFBF8',
        fillOpacity: 1,
        weight: 2,
      }).addTo(map)
    }
  }, [targetPath, showTargetOverlay, mode, shapeCenter])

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
        color: '#D9381E',
        weight: 9,
        opacity: 0.22,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map)

      snappedLayerRef.current = L.polyline(matchedRoute.snappedPath, {
        color: '#D9381E',
        weight: 4,
        opacity: 0.98,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map)

      startMarkerRef.current = L.circleMarker(matchedRoute.snappedPath[0], {
        radius: 6.5,
        color: '#FCFBF8',
        fillColor: '#1C7C54',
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Header */}
      <header className="pb-6 border-b border-paper-300 dark:border-carbon-800 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-track-500">
            03 // OpenStreetMap Foot Routing &middot; GPX 1.1
          </p>
          <h1 className="mt-1.5 font-condensed font-extrabold uppercase text-4xl sm:text-5xl tracking-[0.01em] leading-none">
            Route Art Studio
          </h1>
          <p className="mt-2 text-sm text-[#5C5A54] dark:text-[#9C9990]">
            Place a preset shape or freehand sketch onto any city map to find the closest runnable
            street match.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void runRoadMatching(targetPath, waypointDensity, radiusKm)}
            disabled={isMatching || targetPath.length < 3}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-track-500 hover:bg-track-600 text-white font-mono text-xs uppercase tracking-[0.1em] font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            {isMatching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            {isMatching ? 'Matching Streets...' : 'Match to Roads'}
          </button>

          <button
            type="button"
            onClick={handleDownloadGpx}
            disabled={!matchedRoute}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#141413] dark:border-[#F1EFEA] font-mono text-xs uppercase tracking-[0.1em] hover:bg-[#141413] hover:text-[#F4F2EC] dark:hover:bg-[#F1EFEA] dark:hover:text-[#0E0E0D] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5" />
            Export GPX
          </button>
        </div>
      </header>

      {/* Unified Drafting Desk */}
      <div className="grid lg:grid-cols-12 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900">
        {/* Left Drafting Controls */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-paper-300 dark:border-carbon-800 divide-y divide-paper-300 dark:divide-carbon-800">
          {/* 1. Location */}
          <div className="p-5 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
              01 / Location
            </p>
            <form onSubmit={handleCitySearch} className="flex">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search any city or area..."
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-paper-100 dark:bg-carbon-950 border border-paper-300 dark:border-carbon-800 focus:outline-none focus:border-track-500"
              />
              <button
                type="submit"
                disabled={searchingCity}
                className="px-3 border border-l-0 border-paper-300 dark:border-carbon-800 bg-[#141413] text-[#F4F2EC] dark:bg-[#F1EFEA] dark:text-[#0E0E0D] hover:bg-track-500 hover:text-white transition-colors cursor-pointer"
                aria-label="Search city"
              >
                {searchingCity ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
              </button>
            </form>

            {cityResults.length > 0 && (
              <div className="border border-paper-300 dark:border-carbon-800 divide-y divide-paper-200 dark:divide-carbon-800">
                {cityResults.map((res, idx) => (
                  <button
                    key={`${res.lat}-${res.lng}-${idx}`}
                    type="button"
                    onClick={() =>
                      handleSelectCity(res.displayName.split(',')[0], [res.lat, res.lng], 14)
                    }
                    className="w-full text-left px-3 py-2 text-xs hover:bg-track-500/10 hover:text-track-500 truncate cursor-pointer"
                  >
                    {res.displayName}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1 font-mono text-[11px]">
              {CITY_PRESETS.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelectCity(city.name, city.center, city.zoom)}
                  className={`px-2 py-1 border transition-colors cursor-pointer ${
                    selectedCityName === city.name
                      ? 'border-track-500 bg-track-500 text-white'
                      : 'border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white'
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Shape / Freehand */}
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
                02 / Shape Input
              </p>
              <div className="inline-flex border border-paper-300 dark:border-carbon-800 font-mono text-[10px] uppercase">
                <button
                  type="button"
                  onClick={() => {
                    setMode('preset')
                    setIsDrawingActive(false)
                  }}
                  className={`px-2.5 py-1 cursor-pointer ${
                    mode === 'preset'
                      ? 'bg-[#141413] text-[#F4F2EC] dark:bg-[#F1EFEA] dark:text-[#0E0E0D]'
                      : 'text-[#5C5A54] dark:text-[#9C9990]'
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
                  className={`px-2.5 py-1 cursor-pointer ${
                    mode === 'freehand'
                      ? 'bg-[#141413] text-[#F4F2EC] dark:bg-[#F1EFEA] dark:text-[#0E0E0D]'
                      : 'text-[#5C5A54] dark:text-[#9C9990]'
                  }`}
                >
                  Draw
                </button>
              </div>
            </div>

            {mode === 'preset' ? (
              <>
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                  {SHAPE_PRESETS.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => setSelectedShapeId(shape.id)}
                      className={`py-2 px-2 border uppercase transition-colors cursor-pointer ${
                        selectedShapeId === shape.id
                          ? 'border-track-500 bg-track-500 text-white font-semibold'
                          : 'border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white'
                      }`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
                  Click anywhere on the map to reposition, then press Match to Roads.
                </p>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-[#5C5A54] dark:text-[#9C9990] leading-relaxed">
                  {isDrawingActive
                    ? 'Click and drag directly across the map streets to draw your shape.'
                    : 'Sketch captured. Press Match to Roads or redraw.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDrawingActive(true)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 border font-mono text-[11px] uppercase cursor-pointer ${
                      isDrawingActive
                        ? 'border-track-500 text-track-500'
                        : 'border-paper-300 dark:border-carbon-700 hover:border-[#141413] dark:hover:border-white'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {isDrawingActive ? 'Drawing...' : 'Redraw'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFreehandPath([])
                      setMatchedRoute(null)
                      setIsDrawingActive(true)
                    }}
                    className="px-3 py-2 border border-paper-300 dark:border-carbon-700 hover:border-track-500 hover:text-track-500 cursor-pointer"
                    title="Clear sketch"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Geometry Tuning */}
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
                03 / Fit &amp; Detail
              </p>
              {mode === 'preset' && (
                <button
                  type="button"
                  onClick={handleCenterOnMap}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-track-500 hover:underline cursor-pointer"
                >
                  <Crosshair className="h-3 w-3" />
                  Center View
                </button>
              )}
            </div>

            {mode === 'preset' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-[#6B6860] dark:text-[#8E8B82]">RADIUS</span>
                    <span className="font-semibold">{radiusKm.toFixed(1)} km</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={3.5}
                    step={0.1}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-[#6B6860] dark:text-[#8E8B82]">ROTATION</span>
                    <span className="font-semibold">{rotationDeg}&deg;</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={355}
                    step={5}
                    value={rotationDeg}
                    onChange={(e) => setRotationDeg(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-xs">
                <span className="text-[#6B6860] dark:text-[#8E8B82]">STREET ANCHORS</span>
                <span className="font-semibold">{waypointDensity} pts</span>
              </div>
              <input
                type="range"
                min={8}
                max={24}
                step={2}
                value={waypointDensity}
                onChange={(e) => setWaypointDensity(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowTargetOverlay((prev) => !prev)}
              className="w-full flex items-center justify-center gap-2 py-2 border border-paper-300 dark:border-carbon-800 font-mono text-[11px] uppercase tracking-[0.06em] text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-white cursor-pointer"
            >
              {showTargetOverlay ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {showTargetOverlay ? 'Hide Blueprint' : 'Show Blueprint'}
            </button>
          </div>
        </aside>

        {/* Right: Telemetry Bar + Map */}
        <div className="lg:col-span-8 flex flex-col">
          {/* Telemetry Readout Strip */}
          <div className="grid grid-cols-3 divide-x divide-paper-300 dark:divide-carbon-800 border-b border-paper-300 dark:border-carbon-800">
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
                Shape Match
              </p>
              <p className="mt-1 font-condensed font-extrabold text-3xl leading-none metric-num text-[#1C7C54]">
                {matchedRoute ? `${matchedRoute.matchScorePct}%` : '--'}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
                Street Distance
              </p>
              <p className="mt-1 font-condensed font-extrabold text-3xl leading-none metric-num">
                {matchedRoute ? (
                  <>
                    {matchedRoute.distanceKm}
                    <span className="text-xs font-mono font-normal text-[#6B6860] ml-1">km</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6860] dark:text-[#8E8B82]">
                Est. Run Time
              </p>
              <p className="mt-1 font-condensed font-extrabold text-3xl leading-none metric-num text-track-500">
                {matchedRoute ? (
                  <>
                    ~{matchedRoute.estimatedMinutes}
                    <span className="text-xs font-mono font-normal text-[#6B6860] ml-1">min</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
          </div>

          {matchError && (
            <div className="px-4 py-2.5 border-b border-track-500/40 bg-track-500/10 font-mono text-xs text-track-600 dark:text-track-400">
              {matchError}
            </div>
          )}

          {/* Map Canvas */}
          <div className="relative flex-1 min-h-[540px] pacelab-map">
            <div ref={mapContainerRef} className="w-full h-[560px] z-0" />

            <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-4 px-3 py-1.5 bg-paper-50/95 dark:bg-carbon-950/95 border border-paper-300 dark:border-carbon-800 font-mono text-[10px] uppercase tracking-[0.08em]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-[#2E6B8A]" />
                Blueprint
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-4 bg-track-500" />
                Matched Streets
              </span>
              {matchedRoute && (
                <span className="hidden sm:inline text-[#6B6860] dark:text-[#8E8B82]">
                  {matchedRoute.routerUsed}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
