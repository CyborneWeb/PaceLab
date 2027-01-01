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
        color: '#141311',
        weight: 2,
        dashArray: '6 6',
        opacity: 0.78,
      }).addTo(map)
    }

    if (mode === 'preset' && showTargetOverlay) {
      centerMarkerRef.current = L.circleMarker(shapeCenter, {
        radius: 4.5,
        color: '#141311',
        fillColor: '#F5F2EA',
        fillOpacity: 1,
        weight: 2,
      }).addTo(map)
    }
  }, [targetPath, showTargetOverlay, mode, shapeCenter])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (snappedLayerRef.current) {
      map.removeLayer(snappedLayerRef.current)
      snappedLayerRef.current = null
    }
    if (startMarkerRef.current) {
      map.removeLayer(startMarkerRef.current)
      startMarkerRef.current = null
    }

    if (matchedRoute && matchedRoute.snappedPath.length >= 2) {
      snappedLayerRef.current = L.polyline(matchedRoute.snappedPath, {
        color: '#C83219',
        weight: 3.5,
        opacity: 1,
        lineJoin: 'miter',
        lineCap: 'square',
      }).addTo(map)

      startMarkerRef.current = L.circleMarker(matchedRoute.snappedPath[0], {
        radius: 5.5,
        color: '#F5F2EA',
        fillColor: '#141311',
        fillOpacity: 1,
        weight: 2,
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
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      {/* Header */}
      <header className="pb-8 border-b border-rule flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2.5">
          <h1 className="font-editorial font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[0.98] tracking-[-0.03em]">
            Route Art Studio
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-2xl leading-[1.65]">
            Place a geometric outline or draw freehand over any city street grid to snap it onto
            runnable footpaths and export a GPX 1.1 file.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void runRoadMatching(targetPath, waypointDensity, radiusKm)}
            disabled={isMatching || targetPath.length < 3}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-surface text-xs font-medium tracking-[0.02em] transition-colors duration-150 cursor-pointer disabled:opacity-40"
          >
            {isMatching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            {isMatching ? 'Matching streets...' : 'Match to roads'}
          </button>

          <button
            type="button"
            onClick={handleDownloadGpx}
            disabled={!matchedRoute}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-ink text-xs font-medium hover:bg-ink hover:text-surface transition-colors duration-150 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5" />
            Export GPX
          </button>
        </div>
      </header>

      {/* Architectural Drafting Desk */}
      <div className="grid lg:grid-cols-12 border border-rule">
        {/* Left Drafting Controls */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-rule divide-y divide-rule">
          {/* 1. Location */}
          <div className="p-6 space-y-3.5">
            <h2 className="font-editorial text-xl tracking-[-0.02em]">Location</h2>
            <form onSubmit={handleCitySearch} className="flex">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search any city or area..."
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-surface border border-rule text-ink placeholder:text-faint focus:outline-none focus:border-ink"
              />
              <button
                type="submit"
                disabled={searchingCity}
                className="px-3.5 border border-l-0 border-rule bg-ink text-surface hover:bg-accent transition-colors duration-150 cursor-pointer"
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
              <div className="border border-rule divide-y divide-rule">
                {cityResults.map((res, idx) => (
                  <button
                    key={`${res.lat}-${res.lng}-${idx}`}
                    type="button"
                    onClick={() =>
                      handleSelectCity(res.displayName.split(',')[0], [res.lat, res.lng], 14)
                    }
                    className="w-full text-left px-3 py-2 text-xs hover:bg-accent/8 hover:text-accent truncate cursor-pointer transition-colors duration-150"
                  >
                    {res.displayName}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {CITY_PRESETS.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelectCity(city.name, city.center, city.zoom)}
                  className={`px-2.5 py-1 border transition-colors duration-150 cursor-pointer ${
                    selectedCityName === city.name
                      ? 'border-accent bg-accent text-surface'
                      : 'border-rule text-muted hover:border-ink hover:text-ink'
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Shape / Freehand */}
          <div className="p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl tracking-[-0.02em]">Shape input</h2>
              <div className="inline-flex border border-rule divide-x divide-rule font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('preset')
                    setIsDrawingActive(false)
                  }}
                  className={`px-2.5 py-1 cursor-pointer transition-colors duration-150 ${
                    mode === 'preset' ? 'bg-ink text-surface' : 'text-muted hover:text-ink'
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
                  className={`px-2.5 py-1 cursor-pointer transition-colors duration-150 ${
                    mode === 'freehand' ? 'bg-ink text-surface' : 'text-muted hover:text-ink'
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
                      className={`py-2 px-2 border transition-colors duration-150 cursor-pointer ${
                        selectedShapeId === shape.id
                          ? 'border-accent bg-accent text-surface font-medium'
                          : 'border-rule text-muted hover:border-ink hover:text-ink'
                      }`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Click anywhere on the map to reposition the shape, then press Match to roads.
                </p>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  {isDrawingActive
                    ? 'Click and drag directly across the map streets to sketch your outline.'
                    : 'Sketch captured. Press Match to roads or redraw.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDrawingActive(true)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 border font-mono text-xs transition-colors duration-150 cursor-pointer ${
                      isDrawingActive
                        ? 'border-accent text-accent'
                        : 'border-rule hover:border-ink'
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
                    className="px-3 py-2 border border-rule hover:border-accent hover:text-accent transition-colors duration-150 cursor-pointer"
                    title="Clear sketch"
                    aria-label="Clear sketch"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Geometry Tuning */}
          <div className="p-6 space-y-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-editorial text-xl tracking-[-0.02em]">Fit &amp; detail</h2>
              {mode === 'preset' && (
                <button
                  type="button"
                  onClick={handleCenterOnMap}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-accent hover:underline underline-offset-4 cursor-pointer"
                >
                  <Crosshair className="h-3 w-3" />
                  Center view
                </button>
              )}
            </div>

            {mode === 'preset' && (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Radius</span>
                    <span className="metric-num font-medium">{radiusKm.toFixed(1)} km</span>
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

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Rotation</span>
                    <span className="metric-num font-medium">{rotationDeg}&deg;</span>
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

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted">Street anchors</span>
                <span className="metric-num font-medium">{waypointDensity} pts</span>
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
              className="w-full flex items-center justify-center gap-2 py-2.5 border border-rule font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              {showTargetOverlay ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {showTargetOverlay ? 'Hide blueprint outline' : 'Show blueprint outline'}
            </button>
          </div>
        </aside>

        {/* Right: Telemetry Bar + Map */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="grid grid-cols-3 divide-x divide-rule border-b border-rule">
            <div className="p-5">
              <p className="text-xs text-faint">Shape fidelity</p>
              <p className="mt-1.5 metric-num text-3xl font-normal tracking-[-0.02em] leading-none">
                {matchedRoute ? `${matchedRoute.matchScorePct}%` : '--'}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-faint">Street distance</p>
              <p className="mt-1.5 metric-num text-3xl font-normal tracking-[-0.02em] leading-none">
                {matchedRoute ? (
                  <>
                    {matchedRoute.distanceKm}
                    <span className="text-xs text-faint ml-1">km</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-faint">Est. run time</p>
              <p className="mt-1.5 metric-num text-3xl font-normal tracking-[-0.02em] leading-none text-accent">
                {matchedRoute ? (
                  <>
                    ~{matchedRoute.estimatedMinutes}
                    <span className="text-xs text-faint ml-1">min</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
          </div>

          {matchError && (
            <div className="px-5 py-3 border-b border-accent font-mono text-xs text-accent">
              {matchError}
            </div>
          )}

          <div className="relative flex-1 min-h-[540px] pacelab-map">
            <div ref={mapContainerRef} className="w-full h-[560px] z-0" />

            <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-4 px-3.5 py-2 bg-surface border border-rule font-mono text-[11px]">
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-ink" />
                Blueprint
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-4 bg-accent" />
                Matched streets
              </span>
              {matchedRoute && (
                <span className="hidden sm:inline text-faint">{matchedRoute.routerUsed}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
