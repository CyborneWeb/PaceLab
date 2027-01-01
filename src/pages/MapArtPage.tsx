import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Clock,
  Crosshair,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Pencil,
  Route,
  Search,
  Shapes,
  SlidersHorizontal,
  Target,
  Wand2,
} from 'lucide-react'
import { AnimatedNumber, PageShell, SlidingTabs } from '../components/MotionPrimitives'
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
import { useLanguage } from '../context/LanguageContext'

type StudioMode = 'preset' | 'freehand'

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

export function MapArtPage() {
  const { bi } = useLanguage()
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
        color: '#3B82F6',
        weight: 2.5,
        dashArray: '6 6',
        opacity: 0.85,
      }).addTo(map)
    }

    if (mode === 'preset' && showTargetOverlay) {
      centerMarkerRef.current = L.circleMarker(shapeCenter, {
        radius: 5,
        color: '#3B82F6',
        fillColor: '#FFFFFF',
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
        color: '#E5481F',
        weight: 4,
        opacity: 1,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map)

      startMarkerRef.current = L.circleMarker(matchedRoute.snappedPath[0], {
        radius: 6,
        color: '#FFFFFF',
        fillColor: '#10B981',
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
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="metric-num text-[11px] text-faint">
            {bi(
              'OpenStreetMap foot routing · Watch-ready GPX 1.1 export',
              'OpenStreetMap peš poti · Izvoz GPX 1.1 za športne ure',
            )}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
            {bi('Route Art Studio', 'Studio za risanje poti')}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            {bi(
              'Drop a preset shape or draw freehand over any city street grid—PaceLab snaps it to the closest runnable footpaths.',
              'Postavite izbrano obliko ali narišite prostoročno na katerikoli zemljevid mesta — PaceLab jo pripne na najbližje tekaške ulice in poti.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => void runRoadMatching(targetPath, waypointDensity, radiusKm)}
            disabled={isMatching || targetPath.length < 3}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
          >
            {isMatching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            {isMatching
              ? bi('Matching streets...', 'Usklajevanje z ulicami...')
              : bi('Match to Roads', 'Pripni na ceste')}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleDownloadGpx}
            disabled={!matchedRoute}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border border-rule-strong bg-elevated hover:border-ink text-xs font-semibold text-ink transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5 text-accent" />
            {bi('Export GPX', 'Izvozi GPX')}
          </motion.button>
        </div>
      </header>

      {/* Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls Stack */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Location Card */}
          <div className="app-card p-5 space-y-3.5">
            <h2 className="inline-flex items-center gap-2 text-sm font-bold">
              <MapPin className="h-4 w-4 text-accent" />
              {bi('Location', 'Lokacija')}
            </h2>
            <form onSubmit={handleCitySearch} className="flex gap-1.5">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder={bi('Search any city or area...', 'Išči mesto ali območje...')}
                className="flex-1 min-w-0 px-3 py-2 rounded-[8px] text-xs bg-subtle border border-rule text-ink placeholder:text-faint focus:outline-none focus:border-ink"
              />
              <button
                type="submit"
                disabled={searchingCity}
                className="px-3 rounded-[8px] bg-ink text-surface hover:bg-accent transition-colors cursor-pointer"
                aria-label={bi('Search city', 'Išči mesto')}
              >
                {searchingCity ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
              </button>
            </form>

            {cityResults.length > 0 && (
              <div className="rounded-[9px] border border-rule divide-y divide-rule overflow-hidden">
                {cityResults.map((res, idx) => (
                  <button
                    key={`${res.lat}-${res.lng}-${idx}`}
                    type="button"
                    onClick={() =>
                      handleSelectCity(res.displayName.split(',')[0], [res.lat, res.lng], 14)
                    }
                    className="w-full text-left px-3 py-2 text-xs hover:bg-subtle hover:text-accent truncate cursor-pointer transition-colors"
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
                  className={`px-2.5 py-1 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
                    selectedCityName === city.name
                      ? 'bg-accent text-white'
                      : 'bg-subtle text-muted hover:text-ink'
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          {/* Shape Input Card */}
          <div className="app-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold">
                <Shapes className="h-4 w-4 text-muted" />
                {bi('Shape Input', 'Izbira oblike')}
              </h2>
              <SlidingTabs
                options={[
                  { id: 'preset' as const, label: bi('Presets', 'Oblike') },
                  { id: 'freehand' as const, label: bi('Draw', 'Riši') },
                ]}
                value={mode}
                onChange={(next) => {
                  setMode(next)
                  setIsDrawingActive(next === 'freehand')
                }}
                layoutGroupId="mapart-mode"
                size="xs"
              />
            </div>

            {mode === 'preset' ? (
              <>
                <div className="grid grid-cols-3 gap-1.5">
                  {SHAPE_PRESETS.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => setSelectedShapeId(shape.id)}
                      className={`py-2 px-2 rounded-[8px] text-xs font-medium transition-colors cursor-pointer ${
                        selectedShapeId === shape.id
                          ? 'bg-accent text-white'
                          : 'bg-subtle text-muted hover:text-ink'
                      }`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted">
                  {bi(
                    'Click anywhere on the map to reposition, then press Match to Roads.',
                    'Kliknite kjerkoli na zemljevidu za premik, nato pritisnite Pripni na ceste.',
                  )}
                </p>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  {isDrawingActive
                    ? bi(
                        'Click and drag directly across the map streets to draw your shape.',
                        'Kliknite in povlecite neposredno po ulicah zemljevida, da narišete obliko.',
                      )
                    : bi(
                        'Sketch captured. Press Match to Roads or redraw.',
                        'Skica je zajeta. Pritisnite Pripni na ceste ali narišite znova.',
                      )}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDrawingActive(true)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-[8px] text-xs font-semibold border cursor-pointer transition-colors ${
                      isDrawingActive
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-rule bg-subtle text-ink hover:border-ink'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {isDrawingActive ? bi('Drawing...', 'Risanje...') : bi('Redraw', 'Nariši znova')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFreehandPath([])
                      setMatchedRoute(null)
                      setIsDrawingActive(true)
                    }}
                    className="px-3 py-2 rounded-[8px] border border-rule bg-subtle text-muted hover:text-accent hover:border-accent/40 cursor-pointer"
                    title={bi('Clear sketch', 'Počisti skico')}
                    aria-label={bi('Clear sketch', 'Počisti skico')}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Geometry Tuning Card */}
          <div className="app-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold">
                <SlidersHorizontal className="h-4 w-4 text-muted" />
                {bi('Fit & Detail', 'Velikost in natančnost')}
              </h2>
              {mode === 'preset' && (
                <button
                  type="button"
                  onClick={handleCenterOnMap}
                  className="inline-flex items-center gap-1 metric-num text-[11px] text-accent hover:underline cursor-pointer"
                >
                  <Crosshair className="h-3 w-3" />
                  {bi('Center view', 'Sredina pogleda')}
                </button>
              )}
            </div>

            {mode === 'preset' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">{bi('Radius', 'Polmer')}</span>
                    <span className="metric-num font-semibold">{radiusKm.toFixed(1)} km</span>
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
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">{bi('Rotation', 'Zasuk')}</span>
                    <span className="metric-num font-semibold">{rotationDeg}&deg;</span>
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
              <div className="flex justify-between text-xs">
                <span className="text-muted">{bi('Street anchors', 'Cestna sidra')}</span>
                <span className="metric-num font-semibold">{waypointDensity} pts</span>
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
              className="w-full flex items-center justify-center gap-2 py-2 rounded-[8px] border border-rule bg-subtle/70 text-xs font-medium text-muted hover:text-ink hover:border-ink transition-colors cursor-pointer"
            >
              {showTargetOverlay ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {showTargetOverlay
                ? bi('Hide blueprint outline', 'Skrij osnutek oblike')
                : bi('Show blueprint outline', 'Prikaži osnutek oblike')}
            </button>
          </div>
        </aside>

        {/* Right: Metrics + Live Interactive Map */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="app-card p-4">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Target className="h-3.5 w-3.5 text-emerald-500" />
                {bi('Shape match', 'Ujemanje oblike')}
              </p>
              <p className="mt-1.5 metric-num text-2xl sm:text-3xl font-semibold text-emerald-600 dark:text-emerald-400">
                {matchedRoute ? (
                  <>
                    <AnimatedNumber value={matchedRoute.matchScorePct} />%
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
            <div className="app-card p-4">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Route className="h-3.5 w-3.5" />
                {bi('Street distance', 'Dolžina po ulicah')}
              </p>
              <p className="mt-1.5 metric-num text-2xl sm:text-3xl font-semibold">
                {matchedRoute ? (
                  <>
                    <AnimatedNumber value={matchedRoute.distanceKm} decimals={2} />
                    <span className="text-xs font-normal text-faint ml-1">km</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
            <div className="app-card p-4">
              <p className="inline-flex items-center gap-1.5 text-xs text-faint">
                <Clock className="h-3.5 w-3.5 text-accent" />
                {bi('Est. run time', 'Ocenjen čas teka')}
              </p>
              <p className="mt-1.5 metric-num text-2xl sm:text-3xl font-semibold text-accent">
                {matchedRoute ? (
                  <>
                    ~<AnimatedNumber value={matchedRoute.estimatedMinutes} />
                    <span className="text-xs font-normal text-faint ml-1">min</span>
                  </>
                ) : (
                  '--'
                )}
              </p>
            </div>
          </div>

          {matchError && (
            <div className="px-4 py-3 rounded-[10px] border border-accent/35 bg-accent/10 font-mono text-xs text-accent">
              {matchError}
            </div>
          )}

          <div className="app-card overflow-hidden relative pacelab-map">
            <div ref={mapContainerRef} className="w-full h-[560px] z-0" />

            <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3.5 px-3.5 py-2 rounded-[9px] bg-elevated/95 backdrop-blur-sm border border-rule font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-blue-500" />
                {bi('Blueprint', 'Osnutek')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-4 rounded-full bg-accent" />
                {bi('Matched streets', 'Usklajene ulice')}
              </span>
              {matchedRoute && (
                <span className="hidden sm:inline text-faint">{matchedRoute.routerUsed}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
