import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  ImagePlus,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import type { ActivityItem } from '../data/mockRuns'
import {
  ACCENT_PRESETS,
  ASPECT_PRESETS,
  buildShareCaptionText,
  createDefaultShareConfig,
  renderShareCardToCanvas,
  type ShareCardConfig,
  type ShareFontStyle,
  type ShareLayoutStyle,
  type ShareMetricKey,
  type ShareSurfaceTheme,
} from '../services/shareCardRenderer'

interface ActivityShareModalProps {
  activity: ActivityItem
  onClose: () => void
}

type InspectorTab = 'style' | 'data' | 'text'

const SURFACE_OPTIONS: Array<{ id: ShareSurfaceTheme; label: string }> = [
  { id: 'paper', label: 'Rag Chalk' },
  { id: 'carbon', label: 'Carbon' },
  { id: 'vermilion', label: 'Vermilion' },
  { id: 'transparent', label: 'Sticker PNG' },
  { id: 'photo', label: 'Photo' },
]

const LAYOUT_OPTIONS: Array<{ id: ShareLayoutStyle; label: string; hint: string }> = [
  { id: 'monograph', label: 'Monograph', hint: 'Balanced route plate + hairline grid' },
  { id: 'minimal', label: 'Minimal', hint: 'Clean overlay for photos & stickers' },
  { id: 'ledger', label: 'Ledger', hint: 'Oversized distance anchor + data sheet' },
]

const FONT_OPTIONS: Array<{ id: ShareFontStyle; label: string }> = [
  { id: 'editorial', label: 'Editorial Serif' },
  { id: 'sans', label: 'Technical Sans' },
  { id: 'mono', label: 'Stopwatch Mono' },
]

const METRIC_TOGGLES: Array<{ key: ShareMetricKey; label: string }> = [
  { key: 'distance', label: 'Distance' },
  { key: 'pace', label: 'Pace / Speed' },
  { key: 'duration', label: 'Moving Time' },
  { key: 'hr', label: 'Average HR' },
  { key: 'elevation', label: 'Elevation Gain' },
  { key: 'cadence', label: 'Cadence / Max HR' },
]

export function ActivityShareModal({ activity, onClose }: ActivityShareModalProps) {
  const [config, setConfig] = useState<ShareCardConfig>(() => createDefaultShareConfig(activity))
  const [activeTab, setActiveTab] = useState<InspectorTab>('style')
  const [photoImage, setPhotoImage] = useState<HTMLImageElement | null>(null)
  const [photoFileName, setPhotoFileName] = useState<string>('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [copiedImage, setCopiedImage] = useState(false)
  const [copiedText, setCopiedText] = useState(false)
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const activeAspect = useMemo(
    () => ASPECT_PRESETS.find((p) => p.id === config.aspect) ?? ASPECT_PRESETS[1],
    [config.aspect],
  )

  const captionText = useMemo(
    () => buildShareCaptionText(activity, config),
    [activity, config],
  )

  // Ensure web fonts are loaded before finalizing canvas draw
  useEffect(() => {
    let active = true
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (active) setFontsLoadedTick((t) => t + 1)
      })
    }
    return () => {
      active = false
    }
  }, [])

  // Close on Escape and lock body scroll
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  // Redraw canvas whenever config, photo, or font readiness changes
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderShareCardToCanvas(canvas, activity, config, photoImage)
  }, [activity, config, photoImage, fontsLoadedTick])

  const getCanvasBlob = useCallback(async (): Promise<Blob> => {
    const canvas = canvasRef.current
    if (!canvas) {
      throw new Error('Share preview canvas is not ready.')
    }
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Could not encode PNG image.'))
        },
        'image/png',
        1,
      )
    })
  }, [])

  const exportFilename = useMemo(() => {
    const slug = (config.customTitle || activity.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    return `pacelab-${activity.date}-${slug || 'activity'}-${config.aspect}.png`
  }, [activity.date, activity.name, config.customTitle, config.aspect])

  const flashStatus = (msg: string) => {
    setStatusMessage(msg)
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev))
    }, 3200)
  }

  const handleDownloadPng = async () => {
    try {
      const blob = await getCanvasBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = exportFilename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      flashStatus(`Saved ${exportFilename}`)
    } catch (err) {
      flashStatus(err instanceof Error ? err.message : 'Download failed.')
    }
  }

  const handleCopyImage = async () => {
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        flashStatus('Clipboard image copy is not supported in this browser. Use Download PNG.')
        return
      }
      const blob = await getCanvasBlob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopiedImage(true)
      flashStatus('PNG image copied to clipboard.')
      window.setTimeout(() => setCopiedImage(false), 2000)
    } catch {
      flashStatus('Clipboard access blocked. Use Download PNG instead.')
    }
  }

  const handleNativeShare = async () => {
    try {
      const blob = await getCanvasBlob()
      const file = new File([blob], exportFilename, { type: 'image/png' })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: config.customTitle || activity.name,
          text: captionText,
          files: [file],
        })
        flashStatus('Shared via system sheet.')
        return
      }
      if (navigator.share) {
        await navigator.share({
          title: config.customTitle || activity.name,
          text: captionText,
        })
        flashStatus('Shared text via system sheet.')
        return
      }
      await handleDownloadPng()
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      flashStatus('Native share unavailable; use Download PNG or Copy image.')
    }
  }

  const handleShareToX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(captionText)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText)
      setCopiedText(true)
      flashStatus('Caption copied to clipboard.')
      window.setTimeout(() => setCopiedText(false), 2000)
    } catch {
      flashStatus('Unable to copy text to clipboard.')
    }
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setPhotoImage(img)
        setPhotoFileName(file.name)
        setConfig((prev) => ({ ...prev, surface: 'photo' }))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleClearPhoto = () => {
    setPhotoImage(null)
    setPhotoFileName('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    setConfig((prev) => ({ ...prev, surface: 'paper' }))
  }

  const toggleMetric = (key: ShareMetricKey) => {
    setConfig((prev) => ({
      ...prev,
      metrics: { ...prev.metrics, [key]: !prev.metrics[key] },
    }))
  }

  const handleReset = () => {
    setConfig(createDefaultShareConfig(activity))
    setPhotoImage(null)
    setPhotoFileName('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Share activity studio"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl bg-surface text-ink border border-rule flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-baseline gap-4 min-w-0">
            <h2 className="font-editorial text-2xl sm:text-[28px] tracking-[-0.025em] leading-none">
              Share Studio
            </h2>
            <span className="hidden sm:inline metric-num text-xs text-faint truncate">
              {activeAspect.width} &times; {activeAspect.height} px &middot; PNG
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rule font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share studio"
              className="h-8 w-8 flex items-center justify-center border border-rule text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body Split: Live Canvas Proofing + Inspector */}
        <div className="grid lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Left 7 Cols: Live Proofing Canvas & Export Bar */}
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-rule flex flex-col justify-between bg-ink/[0.03] min-h-0">
            <div className="flex-1 flex items-center justify-center p-5 sm:p-8 min-h-[320px] overflow-hidden">
              <div
                className="relative border border-rule flex items-center justify-center"
                style={
                  config.surface === 'transparent'
                    ? {
                        backgroundImage:
                          'linear-gradient(45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.16) 75%)',
                        backgroundSize: '18px 18px',
                        backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                      }
                    : undefined
                }
              >
                <canvas
                  ref={canvasRef}
                  className="block max-h-[52vh] max-w-full w-auto h-auto object-contain"
                />
              </div>
            </div>

            {/* Export & Social Share Action Strip */}
            <div className="px-6 py-4 border-t border-rule bg-surface space-y-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleDownloadPng()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-surface text-xs font-medium transition-colors duration-150 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyImage()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-ink text-xs font-medium hover:bg-ink hover:text-surface transition-colors duration-150 cursor-pointer"
                >
                  {copiedImage ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedImage ? 'Copied PNG' : 'Copy image'}
                </button>

                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-rule text-xs font-mono text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </button>

                <button
                  type="button"
                  onClick={handleShareToX}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-rule text-xs font-mono text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
                >
                  Post to X
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyCaption()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-rule text-xs font-mono text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
                >
                  {copiedText ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedText ? 'Caption copied' : 'Copy caption'}
                </button>
              </div>

              {statusMessage && (
                <p className="metric-num text-[11px] text-accent">{statusMessage}</p>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Tabbed Customization Inspector */}
          <div className="lg:col-span-5 flex flex-col min-h-0">
            {/* Inspector Tabs */}
            <div className="grid grid-cols-3 border-b border-rule divide-x divide-rule font-mono text-xs shrink-0">
              {(
                [
                  ['style', 'Style'],
                  ['data', 'Metrics & Layers'],
                  ['text', 'Text & Caption'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`py-3 text-center transition-colors duration-150 cursor-pointer ${
                    activeTab === id
                      ? 'bg-ink text-surface font-medium'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Scrollable Tab Content */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {activeTab === 'style' && (
                <>
                  {/* Format / Aspect Ratio */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-ink">Canvas format</p>
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                      {ASPECT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, aspect: preset.id }))}
                          className={`px-3 py-2 border flex items-baseline justify-between transition-colors duration-150 cursor-pointer ${
                            config.aspect === preset.id
                              ? 'border-accent bg-accent text-surface'
                              : 'border-rule text-muted hover:border-ink hover:text-ink'
                          }`}
                        >
                          <span>{preset.label}</span>
                          <span className="text-[10px] opacity-80">{preset.ratioLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Surface / Backdrop */}
                  <div className="space-y-2.5 pt-5 border-t border-rule">
                    <p className="text-xs font-medium text-ink">Surface &amp; backdrop</p>
                    <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                      {SURFACE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === 'photo' && !photoImage) {
                              fileInputRef.current?.click()
                            } else {
                              setConfig((prev) => ({ ...prev, surface: opt.id }))
                            }
                          }}
                          className={`px-3 py-1.5 border transition-colors duration-150 cursor-pointer ${
                            config.surface === opt.id
                              ? 'border-ink bg-ink text-surface'
                              : 'border-rule text-muted hover:border-ink hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />

                    {/* Photo Controls */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3 py-1.5 border border-rule font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {photoImage ? 'Replace photo' : 'Upload background photo'}
                      </button>
                      {photoImage && (
                        <button
                          type="button"
                          onClick={handleClearPhoto}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-rule font-mono text-xs text-muted hover:border-accent hover:text-accent transition-colors duration-150 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>

                    {photoFileName && (
                      <p className="metric-num text-[11px] text-faint truncate">
                        Photo: {photoFileName}
                      </p>
                    )}

                    {(config.surface === 'photo' || config.surface === 'transparent') && (
                      <div className="space-y-4 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted">Ink polarity</span>
                          <div className="inline-flex border border-rule divide-x divide-rule font-mono text-[11px]">
                            {(['light', 'dark'] as const).map((mode) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() =>
                                  setConfig((prev) => ({ ...prev, photoInkMode: mode }))
                                }
                                className={`px-3 py-1 cursor-pointer transition-colors duration-150 ${
                                  config.photoInkMode === mode
                                    ? 'bg-ink text-surface'
                                    : 'text-muted hover:text-ink'
                                }`}
                              >
                                {mode === 'light' ? 'Light ink' : 'Dark ink'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {config.surface === 'photo' && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted">Photo scrim opacity</span>
                              <span className="metric-num">{config.photoDimPct}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={85}
                              step={5}
                              value={config.photoDimPct}
                              onChange={(e) =>
                                setConfig((prev) => ({
                                  ...prev,
                                  photoDimPct: Number(e.target.value),
                                }))
                              }
                              className="w-full"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Layout Style */}
                  <div className="space-y-2.5 pt-5 border-t border-rule">
                    <p className="text-xs font-medium text-ink">Composition layout</p>
                    <div className="space-y-1.5">
                      {LAYOUT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, layout: opt.id }))}
                          className={`w-full text-left px-3.5 py-2.5 border transition-colors duration-150 cursor-pointer flex items-baseline justify-between gap-3 ${
                            config.layout === opt.id
                              ? 'border-accent bg-accent/8'
                              : 'border-rule hover:border-ink'
                          }`}
                        >
                          <span className="font-mono text-xs font-medium text-ink">
                            {opt.label}
                          </span>
                          <span className="text-[11px] text-muted">{opt.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Typography & Accent Color */}
                  <div className="space-y-4 pt-5 border-t border-rule">
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-ink">Typography</p>
                      <div className="grid grid-cols-3 border border-rule divide-x divide-rule font-mono text-[11px]">
                        {FONT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, fontStyle: opt.id }))}
                            className={`py-2 px-1.5 cursor-pointer transition-colors duration-150 ${
                              config.fontStyle === opt.id
                                ? 'bg-ink text-surface'
                                : 'text-muted hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between">
                        <p className="text-xs font-medium text-ink">Accent ink</p>
                        <span className="metric-num text-[11px] text-faint uppercase">
                          {config.accentColor}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {ACCENT_PRESETS.map((swatch) => (
                          <button
                            key={swatch.value}
                            type="button"
                            title={swatch.label}
                            aria-label={swatch.label}
                            onClick={() =>
                              setConfig((prev) => ({ ...prev, accentColor: swatch.value }))
                            }
                            className={`h-7 w-7 border cursor-pointer transition-transform duration-150 ${
                              config.accentColor.toUpperCase() === swatch.value.toUpperCase()
                                ? 'border-ink scale-110 ring-1 ring-ink'
                                : 'border-rule'
                            }`}
                            style={{ backgroundColor: swatch.value }}
                          />
                        ))}
                        <label
                          className="h-7 px-2 border border-rule inline-flex items-center gap-1.5 font-mono text-[11px] text-muted hover:border-ink cursor-pointer"
                          title="Pick custom hex color"
                        >
                          Custom
                          <input
                            type="color"
                            value={config.accentColor}
                            onChange={(e) =>
                              setConfig((prev) => ({ ...prev, accentColor: e.target.value }))
                            }
                            className="h-4 w-4 border-0 bg-transparent p-0 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>

                    {config.showRoute && (
                      <div className="space-y-2 pt-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Route trace stroke</span>
                          <span className="metric-num">{config.routeStrokeWidth} px</span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={12}
                          step={1}
                          value={config.routeStrokeWidth}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              routeStrokeWidth: Number(e.target.value),
                            }))
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'data' && (
                <>
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-ink">Displayed metrics</p>
                    <p className="text-xs text-muted">
                      Toggle which telemetry values print in the card ledger.
                    </p>
                    <div className="border-t border-rule divide-y divide-rule">
                      {METRIC_TOGGLES.map((item) => {
                        const checked = config.metrics[item.key]
                        return (
                          <label
                            key={item.key}
                            className="py-3 flex items-center justify-between cursor-pointer text-sm"
                          >
                            <span className="text-ink">{item.label}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMetric(item.key)}
                              className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                            />
                          </label>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-rule">
                    <p className="text-xs font-medium text-ink">Graphic &amp; colophon layers</p>
                    <div className="border-t border-rule divide-y divide-rule">
                      {(
                        [
                          ['showRoute', 'GPS route trace'],
                          ['showElevation', 'Elevation contour chart'],
                          ['showZones', 'Z1–Z5 heart-rate zone bar'],
                          ['showCoordinates', 'GPS coordinates'],
                          ['showWatermark', 'PaceLab wordmark'],
                        ] as const
                      ).map(([field, label]) => (
                        <label
                          key={field}
                          className="py-3 flex items-center justify-between cursor-pointer text-sm"
                        >
                          <span className="text-ink">{label}</span>
                          <input
                            type="checkbox"
                            checked={config[field]}
                            onChange={() =>
                              setConfig((prev) => ({ ...prev, [field]: !prev[field] }))
                            }
                            className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'text' && (
                <>
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="share-title" className="text-xs font-medium text-ink block">
                        Headline title
                      </label>
                      <input
                        id="share-title"
                        type="text"
                        value={config.customTitle}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, customTitle: e.target.value }))
                        }
                        placeholder={activity.name}
                        className="w-full px-3 py-2 text-sm bg-surface border border-rule text-ink focus:outline-none focus:border-ink"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="share-subtitle"
                        className="text-xs font-medium text-ink block"
                      >
                        Subtitle line (sport, date, location)
                      </label>
                      <input
                        id="share-subtitle"
                        type="text"
                        value={config.customSubtitle}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, customSubtitle: e.target.value }))
                        }
                        placeholder="Leave blank to hide"
                        className="w-full px-3 py-2 text-xs font-mono bg-surface border border-rule text-ink focus:outline-none focus:border-ink"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="share-caption"
                        className="text-xs font-medium text-ink block"
                      >
                        Custom note (printed on card &amp; caption)
                      </label>
                      <textarea
                        id="share-caption"
                        rows={3}
                        value={config.customCaption}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, customCaption: e.target.value }))
                        }
                        placeholder="Optional reflection, race block note, or split highlight..."
                        className="w-full px-3 py-2 text-sm bg-surface border border-rule text-ink focus:outline-none focus:border-ink resize-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-5 border-t border-rule">
                    <div className="flex items-baseline justify-between">
                      <p className="text-xs font-medium text-ink">Formatted social caption</p>
                      <button
                        type="button"
                        onClick={() => void handleCopyCaption()}
                        className="font-mono text-[11px] text-accent hover:underline underline-offset-4 cursor-pointer"
                      >
                        {copiedText ? 'Copied' : 'Copy text'}
                      </button>
                    </div>
                    <pre className="p-3.5 border border-rule font-mono text-xs text-muted whitespace-pre-wrap leading-relaxed">
                      {captionText}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
