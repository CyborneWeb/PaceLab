import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { SportCategory, WorkoutType } from '../data/mockRuns'

export type Language = 'en' | 'sl'

const LANGUAGE_STORAGE_KEY = 'pacelab-language'

interface LanguageContextValue {
  lang: Language
  setLang: (lang: Language) => void
  toggleLang: () => void
  /** Concise bilingual selector: returns Slovenian when `lang === 'sl'`, otherwise English */
  bi: (en: string, sl: string) => string
  sportCategoryLabel: (category: SportCategory) => string
  workoutTypeLabel: (type: WorkoutType) => string
  dayLabel: (dayIndexMonFirst: number) => string
  distanceLabel: (distanceId: string, fallback: string) => string
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

const SPORT_LABELS_SL: Record<SportCategory, string> = {
  Run: 'Tek',
  Ride: 'Kolesarjenje',
  Swim: 'Plavanje',
  Hike: 'Pohodništvo',
  Strength: 'Moč',
  Winter: 'Zimski športi',
  Other: 'Ostalo',
}

const WORKOUT_LABELS_SL: Record<WorkoutType, string> = {
  Easy: 'Lahki',
  Tempo: 'Tempo',
  Long: 'Dolgi',
  Intervals: 'Intervali',
  Race: 'Tekma',
  'Cross-Train': 'Drugi športi',
}

const DAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAYS_SL = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned']

const DISTANCE_LABELS_SL: Record<string, string> = {
  '400m': '400 m',
  'half-mile': '1/2 milje',
  '1k': '1 km',
  '1-mile': '1 milja',
  '2-mile': '2 milji',
  '5k': '5 km',
  '10k': '10 km',
  '15k': '15 km',
  '10-mile': '10 milj',
  '20k': '20 km',
  'half-marathon': 'Polmaraton',
  '30k': '30 km',
  '40k': '40 km',
  marathon: 'Maraton',
}

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
  if (stored === 'en' || stored === 'sl') return stored
  const browserLang = (navigator.language || '').toLowerCase()
  return browserLang.startsWith('sl') ? 'sl' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage)

  useEffect(() => {
    document.documentElement.lang = lang
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
  }, [lang])

  const setLang = useCallback((next: Language) => {
    setLangState(next)
  }, [])

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'sl' : 'en'))
  }, [])

  const bi = useCallback((en: string, sl: string) => (lang === 'sl' ? sl : en), [lang])

  const sportCategoryLabel = useCallback(
    (category: SportCategory) => (lang === 'sl' ? SPORT_LABELS_SL[category] ?? category : category),
    [lang],
  )

  const workoutTypeLabel = useCallback(
    (type: WorkoutType) => (lang === 'sl' ? WORKOUT_LABELS_SL[type] ?? type : type),
    [lang],
  )

  const dayLabel = useCallback(
    (dayIndexMonFirst: number) =>
      lang === 'sl'
        ? (DAYS_SL[dayIndexMonFirst] ?? DAYS_EN[dayIndexMonFirst] ?? '')
        : (DAYS_EN[dayIndexMonFirst] ?? ''),
    [lang],
  )

  const distanceLabel = useCallback(
    (distanceId: string, fallback: string) =>
      lang === 'sl' ? (DISTANCE_LABELS_SL[distanceId] ?? fallback) : fallback,
    [lang],
  )

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      bi,
      sportCategoryLabel,
      workoutTypeLabel,
      dayLabel,
      distanceLabel,
    }),
    [lang, setLang, toggleLang, bi, sportCategoryLabel, workoutTypeLabel, dayLabel, distanceLabel],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }
  return ctx
}

export function translateSportCategory(category: SportCategory, lang: Language): string {
  return lang === 'sl' ? (SPORT_LABELS_SL[category] ?? category) : category
}

export function translateDayLabel(dayIndexMonFirst: number, lang: Language): string {
  return lang === 'sl'
    ? (DAYS_SL[dayIndexMonFirst] ?? DAYS_EN[dayIndexMonFirst] ?? '')
    : (DAYS_EN[dayIndexMonFirst] ?? '')
}
