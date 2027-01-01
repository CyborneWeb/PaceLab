import {
  Activity,
  Bike,
  Dumbbell,
  Footprints,
  Mountain,
  Snowflake,
  Waves,
  type LucideProps,
} from 'lucide-react'
import type { SportCategory } from '../data/mockRuns'

interface SportIconProps extends LucideProps {
  category: SportCategory
}

export function SportIcon({ category, strokeWidth = 1.75, ...props }: SportIconProps) {
  switch (category) {
    case 'Run':
      return <Footprints strokeWidth={strokeWidth} {...props} />
    case 'Ride':
      return <Bike strokeWidth={strokeWidth} {...props} />
    case 'Swim':
      return <Waves strokeWidth={strokeWidth} {...props} />
    case 'Hike':
      return <Mountain strokeWidth={strokeWidth} {...props} />
    case 'Strength':
      return <Dumbbell strokeWidth={strokeWidth} {...props} />
    case 'Winter':
      return <Snowflake strokeWidth={strokeWidth} {...props} />
    default:
      return <Activity strokeWidth={strokeWidth} {...props} />
  }
}
