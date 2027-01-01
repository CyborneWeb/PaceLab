import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Film,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import type { ActivityItem } from '../data/mockRuns'
import { useLanguage } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'
import { EASE_OUT_EXPO, SPRING_SNAPPY } from './MotionPrimitives'
import {
  ACCENT_PRESETS,
  ASPECT_PRESETS,
  PHOTO_PLACEMENT_OPTIONS,
  SHARE_CARD_PRESETS,
  buildShareCaptionText,
  createDefaultShareConfig,
  renderShareCardToCanvas,
  sampleActivityRoutePoints,
  type ShareAnimationMode,
  type ShareCardConfig,
  type ShareFontStyle,
  type ShareLayoutStyle,
  type ShareMetricKey,
  type SharePhotoPlacement,
  type SharePresetDefinition,
  type ShareSurfaceTheme,
} from '../services/shareCardRenderer'

interface ActivityShareModalProps {
  activity: ActivityItem
  onClose: () => void
}

interface UploadedPhoto {
  id: string
  url: string
  name: string
  image: HTMLImageElement
}

type InspectorTab = 'presets' | 'route' | 'photos' | 'style' | 'data'

const SURFACE_OPTIONS: Array<{ id: ShareSurfaceTheme; label: string }> = [
  { id: 'paper', label: 'Light' },
  { id: 'carbon', label: 'Dark' },
  { id: 'vermilion', label: 'Signal' },
  { id: 'transparent', label: 'Sticker PNG' },
  { id: 'photo', label: 'Photo' },
]

const LAYOUT_OPTIONS: Array<{ id: ShareLayoutStyle; label: string; hint: string }> = [
  { id: 'monograph', label: 'Studio Cards', hint: 'Rounded route plate + tactile stat cards' },
  { id: 'minimal', label: 'Minimal', hint: 'Clean overlay for photos & stickers' },
  { id: 'ledger', label: 'Hero Metric', hint: 'Oversized distance anchor + stat cards' },
]

const FONT_OPTIONS: Array<{ id: ShareFontStyle; label: string }> = [
  { id: 'sans', label: 'Instrument Sans' },
  { id: 'mono', label: 'JetBrains Mono' },
  { id: 'editorial', label: 'Editorial Serif' },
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
  const { bi } = useLanguage()
  const { theme: siteTheme } = useTheme()
  const [config, setConfig] = useState<ShareCardConfig>(() => {
    const base = createDefaultShareConfig(activity)
    if (siteTheme === 'dark') {
      return {
        ...base,
        presetId: 'carbon-story-anim',
        surface: 'carbon',
        accentColor: '#F0562B',
      }
    }
    return base
  })
  const [activeTab, setActiveTab] = useState<InspectorTab>('presets')
  const [photos, setPhotos] = useState<UploadedPhoto[]>([])
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [copiedImage, setCopiedImage] = useState(false)
  const [copiedText, setCopiedText] = useState(false)
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0)

  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [animProgress, setAnimProgress] = useState<number>(0)
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false)

  const dragRef = useRef<{
    active: boolean
    startX: number
    startY: number
    originOffsetX: number
    originOffsetY: number
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originOffsetX: 0,
    originOffsetY: 0,
  })

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const photosRef = useRef<UploadedPhoto[]>([])
  photosRef.current = photos

  const activeAspect = useMemo(
    () => ASPECT_PRESETS.find((p) => p.id === config.aspect) ?? ASPECT_PRESETS[1],
    [config.aspect],
  )

  const normalizedRoutePoints = useMemo(
    () => sampleActivityRoutePoints(activity, 240),
    [activity],
  )

  const photoImages = useMemo(() => photos.map((p) => p.image), [photos])

  const captionText = useMemo(
    () => buildShareCaptionText(activity, config),
    [activity, config],
  )

  const exportFilename = useMemo(() => {
    const slug = (config.customTitle || activity.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    return `pacelab-${activity.date}-${slug || 'activity'}`
  }, [config.customTitle, activity.name, activity.date])

  useEffect(() => {
    return () => {
      for (const p of photosRef.current) {
        URL.revokeObjectURL(p.url)
      }
    }
  }, [])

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

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRecordingVideo) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, isRecordingVideo])

  useEffect(() => {
    if (isRecordingVideo) return
    if (config.animationMode === 'static' || !config.showRoute) {
      setAnimProgress(1)
      return
    }
    if (!isPlaying) return

    let rafId = 0
    const durationMs = config.animationDurationSec * 1000
    const holdMs = 1100
    let startTime: number | null = null

    const tick = (now: number) => {
      if (startTime === null) startTime = now
      const elapsed = now - startTime

      if (config.animationMode === 'loop') {
        const cycle = (elapsed % (durationMs + holdMs)) / durationMs
        setAnimProgress(Math.min(1, cycle))
        rafId = requestAnimationFrame(tick)
      } else {
        const next = Math.min(1, elapsed / durationMs)
        setAnimProgress(next)
        if (next < 1) {
          rafId = requestAnimationFrame(tick)
        } else {
          setIsPlaying(false)
        }
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [isPlaying, config.animationMode, config.animationDurationSec, config.showRoute, isRecordingVideo])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderShareCardToCanvas(
      canvas,
      activity,
      config,
      photoImages,
      normalizedRoutePoints,
      animProgress,
    )
  }, [activity, config, photoImages, normalizedRoutePoints, animProgress, fontsLoadedTick])

  const applyPreset = (preset: SharePresetDefinition) => {
    setConfig((prev) => ({
      ...prev,
      ...preset.patch,
      presetId: preset.id,
    }))
    if (preset.patch.animationMode && preset.patch.animationMode !== 'static') {
      setAnimProgress(0)
      setIsPlaying(true)
    } else {
      setAnimProgress(1)
      setIsPlaying(false)
    }
    setStatusMessage(`Applied "${preset.name}"`)
  }

  const handleReplay = () => {
    if (config.animationMode === 'static') {
      setConfig((prev) => ({ ...prev, animationMode: 'draw' }))
    }
    setAnimProgress(0)
    setIsPlaying(true)
  }

  const handleUploadPhotos = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const remaining = Math.max(0, 4 - photos.length)
    const batch = Array.from(files).slice(0, remaining)

    batch.forEach((file) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        setPhotos((prev) => {
          const next = [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              url,
              name: file.name,
              image: img,
            },
          ]
          setConfig((curr) => {
            if (curr.photoPlacement === 'none') {
              const autoPlacement: SharePhotoPlacement =
                next.length === 1
                  ? 'inset-card'
                  : next.length === 2
                    ? 'collage-2'
                    : next.length === 3
                      ? 'collage-3'
                      : 'collage-4'
              return {
                ...curr,
                photoPlacement: autoPlacement,
                routeScale: Math.min(curr.routeScale, 0.8),
                routeOffsetX: autoPlacement === 'inset-card' ? 215 : curr.routeOffsetX,
              }
            }
            return curr
          })
          return next
        })
        setStatusMessage(`Added ${file.name}`)
      }
      img.src = url
    })
  }

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter((p) => p.id !== id)
    })
  }

  const movePhoto = (idx: number, delta: -1 | 1) => {
    setPhotos((prev) => {
      const target = idx + delta
      if (target < 0 || target >= prev.length) return prev
      const copy = [...prev]
      const [item] = copy.splice(idx, 1)
      copy.splice(target, 0, item)
      return copy
    })
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!config.showRoute || isRecordingVideo) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originOffsetX: config.routeOffsetX,
      originOffsetY: config.routeOffsetY,
    }
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const scaleX = activeAspect.width / Math.max(rect.width, 1)
    const scaleY = activeAspect.height / Math.max(rect.height, 1)
    const dx = (e.clientX - dragRef.current.startX) * scaleX
    const dy = (e.clientY - dragRef.current.startY) * scaleY

    setConfig((prev) => ({
      ...prev,
      routeOffsetX: Math.round(Math.max(-360, Math.min(360, dragRef.current.originOffsetX + dx))),
      routeOffsetY: Math.round(Math.max(-460, Math.min(460, dragRef.current.originOffsetY + dy))),
    }))
  }

  const handleCanvasPointerUp = () => {
    dragRef.current.active = false
  }

  const getStillPngBlob = useCallback(async (): Promise<Blob> => {
    const canvas = canvasRef.current
    if (!canvas) throw new Error('Share preview canvas is not ready.')
    renderShareCardToCanvas(canvas, activity, config, photoImages, normalizedRoutePoints, 1)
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
  }, [activity, config, photoImages, normalizedRoutePoints])

  const handleDownloadPng = async () => {
    try {
      const blob = await getStillPngBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${exportFilename}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setStatusMessage('PNG downloaded')
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Download failed')
    }
  }

  const handleCopyImage = async () => {
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('Clipboard image copy is not supported in this browser.')
      }
      const blob = await getStillPngBlob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopiedImage(true)
      setStatusMessage('Copied to clipboard')
      setTimeout(() => setCopiedImage(false), 2000)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not copy image')
    }
  }

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText)
      setCopiedText(true)
      setStatusMessage('Caption copied')
      setTimeout(() => setCopiedText(false), 2000)
    } catch {
      setStatusMessage('Could not copy caption')
    }
  }

  const handleNativeShare = async () => {
    try {
      const blob = await getStillPngBlob()
      const file = new File([blob], `${exportFilename}.png`, { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: config.customTitle || activity.name,
          text: captionText,
          files: [file],
        })
      } else if (navigator.share) {
        await navigator.share({
          title: config.customTitle || activity.name,
          text: captionText,
        })
      } else {
        await handleDownloadPng()
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setStatusMessage(err.message)
      }
    }
  }

  const handleExportVideo = async () => {
    const canvas = canvasRef.current
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setStatusMessage('Video recording not supported in this browser.')
      return
    }

    setIsRecordingVideo(true)
    setIsPlaying(false)
    setStatusMessage('Recording animated route...')

    try {
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : ''

      const stream = canvas.captureStream(30)
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_500_000 })
        : new MediaRecorder(stream)

      const chunks: BlobPart[] = []
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data)
      }

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }))
      })

      recorder.start()

      const drawMs = config.animationDurationSec * 1000
      const holdMs = 1200
      const totalMs = drawMs + holdMs
      const recordConfig: ShareCardConfig = { ...config, animationMode: 'draw' }

      await new Promise<void>((resolve) => {
        const start = performance.now()
        const step = (now: number) => {
          const elapsed = now - start
          const p = Math.min(1, elapsed / drawMs)
          setAnimProgress(p)
          renderShareCardToCanvas(
            canvas,
            activity,
            recordConfig,
            photoImages,
            normalizedRoutePoints,
            p,
          )
          setStatusMessage(`Recording ${Math.min(100, Math.round((elapsed / totalMs) * 100))}%...`)
          if (elapsed < totalMs) {
            requestAnimationFrame(step)
          } else {
            resolve()
          }
        }
        requestAnimationFrame(step)
      })

      recorder.stop()
      const blob = await done
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${exportFilename}-animated.webm`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setStatusMessage('Animated WebM downloaded')
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Video export failed')
    } finally {
      setIsRecordingVideo(false)
    }
  }

  const requiredSlots =
    PHOTO_PLACEMENT_OPTIONS.find((opt) => opt.id === config.photoPlacement)?.slots ?? 0

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Share activity studio"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isRecordingVideo) onClose()
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
        className="w-full max-w-6xl bg-elevated text-ink border border-rule-strong rounded-[16px] flex flex-col max-h-[94vh] overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-rule flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="metric-num text-[11px] text-faint">
              {bi('Share Studio', 'Studio za deljenje')} &middot; {activity.sportLabel} &middot;{' '}
              {activeAspect.width}&times;{activeAspect.height}
            </p>
            <h2 className="text-lg sm:text-xl font-bold tracking-[-0.025em] truncate">
              {activity.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setConfig(createDefaultShareConfig(activity))
                setAnimProgress(0)
                setIsPlaying(true)
                setStatusMessage(bi('Reset to defaults', 'Ponastavljeno na privzeto'))
              }}
              disabled={isRecordingVideo}
              className="h-8 px-3 rounded-[8px] border border-rule bg-subtle/60 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-40"
            >
              {bi('Reset', 'Ponastavi')}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isRecordingVideo}
              aria-label={bi('Close share studio', 'Zapri studio za deljenje')}
              className="h-8 w-8 rounded-[8px] border border-rule bg-subtle/60 flex items-center justify-center text-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 2-Column Body */}
        <div className="flex-1 grid lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left: Live Canvas Stage */}
          <div className="lg:col-span-7 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-rule bg-surface">
            <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 min-h-[360px] overflow-hidden">
              <div
                className="relative rounded-[10px] overflow-hidden border border-rule-strong flex items-center justify-center max-h-[54vh] shadow-md"
                style={
                  config.surface === 'transparent'
                    ? {
                        backgroundImage:
                          'linear-gradient(45deg, rgba(128,128,128,0.22) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.22) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.22) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.22) 75%)',
                        backgroundSize: '18px 18px',
                        backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                      }
                    : undefined
                }
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className={`max-h-[53vh] max-w-full w-auto h-auto block select-none touch-none ${
                    config.showRoute ? 'cursor-move' : ''
                  }`}
                />
              </div>

              {config.showRoute && (
                <p className="mt-2.5 metric-num text-[11px] text-faint">
                  {bi('Drag directly on preview to move route', 'Povlecite neposredno na predogledu za premik poti')} &middot;{' '}
                  {bi('Scale', 'Merilo')} {Math.round(config.routeScale * 100)}%
                </p>
              )}
            </div>

            {/* Playback & Export Footer */}
            <div className="px-5 py-3.5 border-t border-rule bg-elevated space-y-3">
              {config.showRoute && (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (config.animationMode === 'static') {
                        handleReplay()
                        return
                      }
                      if (animProgress >= 1 && !isPlaying) {
                        handleReplay()
                      } else {
                        setIsPlaying((prev) => !prev)
                      }
                    }}
                    disabled={isRecordingVideo}
                    className="h-7 px-2.5 rounded-[7px] border border-rule bg-subtle inline-flex items-center gap-1.5 text-[11px] font-medium text-ink hover:border-ink transition-colors cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {isPlaying ? bi('Pause', 'Premor') : bi('Animate', 'Animiraj')}
                  </button>

                  <button
                    type="button"
                    onClick={handleReplay}
                    disabled={isRecordingVideo}
                    title="Replay GPX animation"
                    className="h-7 w-7 rounded-[7px] border border-rule bg-subtle flex items-center justify-center text-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>

                  <input
                    type="range"
                    min={0.01}
                    max={1}
                    step={0.01}
                    value={animProgress}
                    disabled={isRecordingVideo}
                    onChange={(e) => {
                      setIsPlaying(false)
                      if (config.animationMode === 'static') {
                        setConfig((prev) => ({ ...prev, animationMode: 'draw' }))
                      }
                      setAnimProgress(Number(e.target.value))
                    }}
                    className="flex-1"
                    aria-label="GPX animation progress"
                  />

                  <span className="metric-num text-[11px] text-faint w-10 text-right">
                    {Math.round(animProgress * 100)}%
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => void handleDownloadPng()}
                    disabled={isRecordingVideo}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </motion.button>

                  {config.showRoute && (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => void handleExportVideo()}
                      disabled={isRecordingVideo}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-ink text-surface text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-40"
                    >
                      {isRecordingVideo ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Film className="h-3.5 w-3.5" />
                      )}
                      {isRecordingVideo ? bi('Recording...', 'Snemanje...') : 'Video (.webm)'}
                    </motion.button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopyImage()}
                    disabled={isRecordingVideo}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-rule bg-subtle/60 text-xs font-medium text-ink hover:border-ink transition-colors cursor-pointer disabled:opacity-40"
                  >
                    {copiedImage ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedImage ? bi('Copied', 'Kopirano') : bi('Copy', 'Kopiraj')}
                  </button>

                  {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      disabled={isRecordingVideo}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-rule bg-subtle/60 text-xs font-medium text-ink hover:border-ink transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {bi('Share', 'Deli')}
                    </button>
                  )}
                </div>

                {statusMessage && (
                  <span className="metric-num text-[11px] text-faint">{statusMessage}</span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Spring-Tabbed Inspector */}
          <div className="lg:col-span-5 flex flex-col lg:overflow-hidden bg-elevated">
            <div className="p-2 border-b border-rule bg-subtle/40 grid grid-cols-5 gap-1">
              {(
                [
                  ['presets', bi('Presets', 'Predloge')],
                  ['route', bi('Route', 'Pot')],
                  ['photos', bi('Photos', 'Slike')],
                  ['style', bi('Style', 'Slog')],
                  ['data', bi('Data', 'Podatki')],
                ] as const
              ).map(([tabId, label]) => {
                const isActive = activeTab === tabId
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setActiveTab(tabId)}
                    className={`relative py-2 rounded-[7px] text-[11px] font-semibold transition-colors cursor-pointer ${
                      isActive ? 'text-ink' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="share-modal-tab-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-[7px] bg-elevated border border-rule shadow-xs"
                      />
                    )}
                    <span className="relative z-10">
                      {label}
                      {tabId === 'photos' && photos.length > 0 ? ` (${photos.length})` : ''}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="p-5 space-y-5 lg:overflow-y-auto flex-1">
              {/* TAB 1: PRESETS */}
              {activeTab === 'presets' && (
                <>
                  <div className="space-y-2.5">
                    <div>
                      <p className="text-xs font-bold text-ink">
                        {bi('Ready-made presets', 'Pripravljene predloge')}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {bi(
                          'Pick a template, then customize route, photos, or data in the other tabs.',
                          'Izberite predlogo, nato v ostalih zavihkih prilagodite pot, fotografije ali podatke.',
                        )}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {SHARE_CARD_PRESETS.map((preset) => {
                        const isActive = config.presetId === preset.id
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyPreset(preset)}
                            className={`text-left p-3 rounded-[10px] border transition-colors cursor-pointer ${
                              isActive
                                ? 'border-accent bg-accent/[0.07]'
                                : 'border-rule bg-subtle/40 hover:border-rule-strong'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-ink">{preset.name}</span>
                              <span
                                className={`metric-num text-[10px] px-1.5 py-0.5 rounded-[5px] ${
                                  isActive
                                    ? 'bg-accent text-white'
                                    : 'bg-elevated border border-rule text-faint'
                                }`}
                              >
                                {preset.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted mt-1 leading-snug">
                              {preset.description}
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink">
                      {bi('Canvas format', 'Format kartice')}
                    </p>
                    <div className="grid grid-cols-4 gap-1.5 metric-num text-[11px]">
                      {ASPECT_PRESETS.map((ap) => (
                        <button
                          key={ap.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, aspect: ap.id }))}
                          className={`py-2 rounded-[8px] flex flex-col items-center cursor-pointer transition-colors ${
                            config.aspect === ap.id
                              ? 'bg-ink text-surface font-semibold'
                              : 'bg-subtle text-muted hover:text-ink'
                          }`}
                        >
                          <span>{ap.label}</span>
                          <span className="text-[10px] opacity-70">{ap.ratioLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: ROUTE & ANIMATION */}
              {activeTab === 'route' && (
                <>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showRoute}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, showRoute: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                      />
                      {bi('Show GPS route trace', 'Prikaži GPS sled poti')}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          routeScale: 1,
                          routeOffsetX: 0,
                          routeOffsetY: 0,
                          routeRotationDeg: 0,
                        }))
                      }
                      className="metric-num text-[11px] text-accent hover:underline cursor-pointer"
                    >
                      {bi('Center & Reset', 'Centriraj in ponastavi')}
                    </button>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-rule">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted">{bi('Route size', 'Velikost poti')}</span>
                        <span className="metric-num font-semibold">
                          {Math.round(config.routeScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.35}
                        max={1.9}
                        step={0.05}
                        value={config.routeScale}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, routeScale: Number(e.target.value) }))
                        }
                        className="w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Position X</span>
                          <span className="metric-num">{config.routeOffsetX}px</span>
                        </div>
                        <input
                          type="range"
                          min={-360}
                          max={360}
                          step={5}
                          value={config.routeOffsetX}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              routeOffsetX: Number(e.target.value),
                            }))
                          }
                          className="w-full"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Position Y</span>
                          <span className="metric-num">{config.routeOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-460}
                          max={460}
                          step={5}
                          value={config.routeOffsetY}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              routeOffsetY: Number(e.target.value),
                            }))
                          }
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Rotation</span>
                          <span className="metric-num">{config.routeRotationDeg}&deg;</span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={5}
                          value={config.routeRotationDeg}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              routeRotationDeg: Number(e.target.value),
                            }))
                          }
                          className="w-full"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Line weight</span>
                          <span className="metric-num">{config.routeStrokeWidth}px</span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={14}
                          step={0.5}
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
                    </div>

                    <label className="flex items-center justify-between pt-1 text-xs cursor-pointer">
                      <span className="text-muted">Cartographic registration frame</span>
                      <input
                        type="checkbox"
                        checked={config.showRouteFrame}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, showRouteFrame: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="space-y-3.5 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink">GPX path animation</p>

                    <div className="grid grid-cols-3 gap-1.5 text-xs font-medium">
                      {(
                        [
                          ['draw', 'Draw once'],
                          ['loop', 'Loop'],
                          ['static', 'Static'],
                        ] as Array<[ShareAnimationMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setConfig((prev) => ({ ...prev, animationMode: mode }))
                            if (mode !== 'static') {
                              setAnimProgress(0)
                              setIsPlaying(true)
                            } else {
                              setAnimProgress(1)
                              setIsPlaying(false)
                            }
                          }}
                          className={`py-2 rounded-[8px] cursor-pointer transition-colors ${
                            config.animationMode === mode
                              ? 'bg-accent text-white'
                              : 'bg-subtle text-muted hover:text-ink'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {config.animationMode !== 'static' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted">Draw duration</span>
                            <span className="metric-num">
                              {config.animationDurationSec.toFixed(1)}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={2}
                            max={8}
                            step={0.5}
                            value={config.animationDurationSec}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                animationDurationSec: Number(e.target.value),
                              }))
                            }
                            className="w-full"
                          />
                        </div>

                        <label className="flex items-center justify-between text-xs cursor-pointer">
                          <span className="text-muted">Dashed guide trail ahead of runner</span>
                          <input
                            type="checkbox"
                            checked={config.showGhostPath}
                            onChange={(e) =>
                              setConfig((prev) => ({ ...prev, showGhostPath: e.target.checked }))
                            }
                            className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                          />
                        </label>
                      </>
                    )}
                  </div>
                </>
              )}

              {/* TAB 3: PHOTOS & COLLAGES */}
              {activeTab === 'photos' && (
                <>
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-ink">Photo &amp; collage layout</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PHOTO_PLACEMENT_OPTIONS.map((opt) => {
                        const active = config.photoPlacement === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                photoPlacement: opt.id,
                                surface:
                                  opt.id === 'background'
                                    ? 'photo'
                                    : prev.surface === 'photo'
                                      ? 'paper'
                                      : prev.surface,
                                routeOffsetX:
                                  opt.id === 'inset-card'
                                    ? 215
                                    : opt.id === 'side-strip'
                                      ? 145
                                      : 0,
                                routeScale:
                                  opt.id === 'inset-card' ||
                                  opt.id === 'side-strip' ||
                                  opt.id.startsWith('collage-')
                                    ? Math.min(prev.routeScale, 0.82)
                                    : prev.routeScale,
                              }))
                            }
                            className={`p-2.5 rounded-[9px] border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-accent bg-accent/[0.07]'
                                : 'border-rule bg-subtle/40 hover:border-rule-strong'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-ink">{opt.label}</span>
                              {opt.slots > 0 && (
                                <span className="metric-num text-[10px] text-faint">
                                  {opt.slots}P
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted mt-0.5 leading-snug">{opt.hint}</p>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-rule">
                    <div className="flex items-center justify-between">
                      <p className="metric-num text-xs text-muted">
                        Uploaded ({photos.length}/4)
                        {requiredSlots > 0 ? ` · Uses ${requiredSlots}` : ''}
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={photos.length >= 4}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-ink text-surface text-xs font-semibold cursor-pointer disabled:opacity-40"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {bi('Add photos', 'Dodaj slike')}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          handleUploadPhotos(e.target.files)
                          e.target.value = ''
                        }}
                        className="hidden"
                      />
                    </div>

                    {photos.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-6 rounded-[10px] border border-dashed border-rule-strong text-center text-xs text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
                      >
                        {bi(
                          'Upload 1–4 photos for backdrop, inset frame, or collage',
                          'Naložite 1–4 fotografije za ozadje, okvir ali kolaž',
                        )}
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {photos.map((photo, idx) => (
                          <div
                            key={photo.id}
                            className="rounded-[9px] border border-rule p-1.5 space-y-1.5 bg-subtle/50"
                          >
                            <div className="relative h-20 rounded-[6px] overflow-hidden bg-ink/10">
                              <img
                                src={photo.url}
                                alt={photo.name}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-[4px] bg-black/75 text-white metric-num text-[10px]">
                                0{idx + 1}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => movePhoto(idx, -1)}
                                  disabled={idx === 0}
                                  className="p-1 rounded-[5px] border border-rule bg-elevated text-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                                  title="Move earlier"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => movePhoto(idx, 1)}
                                  disabled={idx === photos.length - 1}
                                  className="p-1 rounded-[5px] border border-rule bg-elevated text-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                                  title="Move later"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removePhoto(photo.id)}
                                className="p-1 rounded-[5px] border border-rule bg-elevated text-muted hover:text-accent cursor-pointer"
                                title="Remove photo"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {config.photoPlacement !== 'none' && (
                    <div className="space-y-4 pt-4 border-t border-rule">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Photo dim / scrim</span>
                          <span className="metric-num">{config.photoDimPct}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={80}
                          step={2}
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

                      {(config.photoPlacement.startsWith('collage-') ||
                        config.photoPlacement === 'side-strip') && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted">Collage spacing</span>
                            <span className="metric-num">{config.photoGap}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={28}
                            step={2}
                            value={config.photoGap}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                photoGap: Number(e.target.value),
                              }))
                            }
                            className="w-full"
                          />
                        </div>
                      )}

                      {config.photoPlacement === 'background' ? (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted">Text contrast tone</span>
                          <div className="inline-flex rounded-[7px] p-0.5 bg-subtle border border-rule text-[11px] font-medium">
                            {(['light', 'dark'] as const).map((tone) => (
                              <button
                                key={tone}
                                type="button"
                                onClick={() =>
                                  setConfig((prev) => ({ ...prev, photoInkMode: tone }))
                                }
                                className={`px-2.5 py-1 rounded-[5px] cursor-pointer ${
                                  config.photoInkMode === tone
                                    ? 'bg-ink text-surface'
                                    : 'text-muted hover:text-ink'
                                }`}
                              >
                                {tone === 'light' ? 'Light' : 'Dark'}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-between text-xs cursor-pointer">
                          <span className="text-muted">Archival frame border</span>
                          <input
                            type="checkbox"
                            checked={config.photoFrameBorder}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                photoFrameBorder: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* TAB 4: STYLE */}
              {activeTab === 'style' && (
                <>
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-ink">Surface</p>
                    <div className="grid grid-cols-3 gap-1.5 text-xs font-medium">
                      {SURFACE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              surface: opt.id,
                              photoPlacement:
                                opt.id === 'photo'
                                  ? 'background'
                                  : prev.photoPlacement === 'background'
                                    ? 'none'
                                    : prev.photoPlacement,
                            }))
                          }
                          className={`py-2 px-2 rounded-[8px] cursor-pointer transition-colors ${
                            config.surface === opt.id
                              ? 'bg-ink text-surface'
                              : 'bg-subtle text-muted hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink">Composition layout</p>
                    <div className="space-y-1.5">
                      {LAYOUT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, layout: opt.id }))}
                          className={`w-full text-left px-3 py-2.5 rounded-[9px] border transition-colors cursor-pointer ${
                            config.layout === opt.id
                              ? 'border-accent bg-accent/[0.07]'
                              : 'border-rule bg-subtle/40 hover:border-rule-strong'
                          }`}
                        >
                          <p className="text-xs font-semibold text-ink">{opt.label}</p>
                          <p className="text-[11px] text-muted">{opt.hint}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink">Typography</p>
                    <div className="grid grid-cols-3 gap-1.5 text-xs font-medium">
                      {FONT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, fontStyle: opt.id }))}
                          className={`py-2 rounded-[8px] cursor-pointer transition-colors ${
                            config.fontStyle === opt.id
                              ? 'bg-ink text-surface'
                              : 'bg-subtle text-muted hover:text-ink'
                          }`}
                        >
                          {opt.label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink">Route &amp; accent ink</p>
                    <div className="flex flex-wrap gap-2">
                      {ACCENT_PRESETS.map((swatch) => (
                        <button
                          key={swatch.value}
                          type="button"
                          title={swatch.label}
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, accentColor: swatch.value }))
                          }
                          className={`h-7 w-7 rounded-full border-2 cursor-pointer transition-transform ${
                            config.accentColor.toUpperCase() === swatch.value.toUpperCase()
                              ? 'border-ink scale-110'
                              : 'border-rule'
                          }`}
                          style={{ backgroundColor: swatch.value }}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 5: DATA & COPY */}
              {activeTab === 'data' && (
                <>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label htmlFor="share-title" className="text-xs font-semibold text-ink block">
                        {bi('Headline title', 'Naslov')}
                      </label>
                      <input
                        id="share-title"
                        type="text"
                        value={config.customTitle}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, customTitle: e.target.value }))
                        }
                        placeholder={activity.name}
                        className="w-full px-3 py-2 rounded-[8px] text-sm bg-subtle border border-rule text-ink focus:outline-none focus:border-ink"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="share-subtitle"
                        className="text-xs font-semibold text-ink block"
                      >
                        {bi('Subtitle line', 'Podnaslov')}
                      </label>
                      <input
                        id="share-subtitle"
                        type="text"
                        value={config.customSubtitle}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, customSubtitle: e.target.value }))
                        }
                        placeholder={bi('Leave blank to hide', 'Pustite prazno za skritje')}
                        className="w-full px-3 py-2 rounded-[8px] text-xs font-mono bg-subtle border border-rule text-ink focus:outline-none focus:border-ink"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="share-caption"
                        className="text-xs font-semibold text-ink block"
                      >
                        {bi('Custom note', 'Opomba')}
                      </label>
                      <textarea
                        id="share-caption"
                        rows={2}
                        value={config.customCaption}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, customCaption: e.target.value }))
                        }
                        placeholder={bi(
                          'Optional reflection or race block note...',
                          'Poljubna beležka ali komentar treninga...',
                        )}
                        className="w-full px-3 py-2 rounded-[8px] text-sm bg-subtle border border-rule text-ink focus:outline-none focus:border-ink resize-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink">{bi('Metrics', 'Metrike')}</p>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {METRIC_TOGGLES.map(({ key, label }) => (
                        <label
                          key={key}
                          className="flex items-center justify-between px-2.5 py-2 rounded-[8px] bg-subtle/60 border border-rule cursor-pointer"
                        >
                          <span className="text-ink">{label}</span>
                          <input
                            type="checkbox"
                            checked={config.metrics[key]}
                            onChange={() =>
                              setConfig((prev) => ({
                                ...prev,
                                metrics: { ...prev.metrics, [key]: !prev.metrics[key] },
                              }))
                            }
                            className="h-3.5 w-3.5 accent-[var(--accent)] cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-rule border-y border-rule text-xs">
                    {(
                      [
                        ['showElevation', 'Elevation contour chart'],
                        ['showZones', 'Z1–Z5 heart-rate zone bar'],
                        ['showCoordinates', 'GPS coordinates'],
                        ['showWatermark', 'PaceLab wordmark'],
                      ] as const
                    ).map(([field, label]) => (
                      <label
                        key={field}
                        className="py-2.5 flex items-center justify-between cursor-pointer"
                      >
                        <span className="text-ink">{label}</span>
                        <input
                          type="checkbox"
                          checked={config[field]}
                          onChange={() =>
                            setConfig((prev) => ({ ...prev, [field]: !prev[field] }))
                          }
                          className="h-3.5 w-3.5 accent-[var(--accent)] cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-baseline justify-between">
                      <p className="text-xs font-bold text-ink">
                        {bi('Formatted caption', 'Pripravljen opis')}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyCaption()}
                        className="metric-num text-[11px] text-accent hover:underline cursor-pointer"
                      >
                        {copiedText ? bi('Copied', 'Kopirano') : bi('Copy text', 'Kopiraj besedilo')}
                      </button>
                    </div>
                    <pre className="p-3 rounded-[9px] bg-subtle/60 border border-rule font-mono text-[11px] text-muted whitespace-pre-wrap leading-relaxed">
                      {captionText}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
