import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'

export const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 36,
  mass: 0.7,
}

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 30,
}

export function PageShell({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.36, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function AnimatedNumber({
  value,
  decimals = 0,
}: {
  value: number
  decimals?: number
}) {
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const startVal = display
    const diff = value - startVal
    if (Math.abs(diff) < 0.001) {
      setDisplay(value)
      return
    }
    const duration = 360
    let rafId = 0
    const startTime = performance.now()

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(startVal + diff * eased)
      if (t < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        setDisplay(value)
      }
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return <>{display.toFixed(decimals)}</>
}

export interface SlidingTabOption<T extends string> {
  id: T
  label: string
  icon?: ReactNode
}

export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  layoutGroupId,
  variant = 'ink',
  size = 'sm',
}: {
  options: Array<SlidingTabOption<T>>
  value: T
  onChange: (next: T) => void
  layoutGroupId: string
  variant?: 'ink' | 'accent'
  size?: 'xs' | 'sm'
}) {
  const activeBg = variant === 'accent' ? 'bg-accent' : 'bg-ink'
  const activeText = variant === 'accent' ? 'text-white' : 'text-surface'

  return (
    <div className="inline-flex flex-wrap items-center gap-0.5 p-1 rounded-[10px] bg-subtle border border-rule">
      {options.map((opt) => {
        const isActive = opt.id === value
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative inline-flex items-center gap-1.5 rounded-[7px] font-medium transition-colors cursor-pointer ${
              size === 'xs' ? 'px-2.5 py-1 text-[11px] font-mono' : 'px-3 py-1.5 text-xs'
            } ${isActive ? activeText : 'text-muted hover:text-ink'}`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutGroupId}
                transition={SPRING_SNAPPY}
                className={`absolute inset-0 rounded-[7px] ${activeBg}`}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              {opt.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
