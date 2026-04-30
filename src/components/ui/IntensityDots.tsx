import type { Intensity } from '@/types'
import { INTENSITY_ORDER, INTENSITY_COLOR } from '@/lib/utils'

export default function IntensityDots({ level }: { level: Intensity }) {
  const idx = INTENSITY_ORDER.indexOf(level)
  return (
    <div className="flex gap-1" aria-label={`Intensity: ${level}`}>
      {INTENSITY_ORDER.map((_, i) => (
        <span
          key={i}
          className={
            'w-1.5 h-1.5 rounded-full ' +
            (i <= idx ? INTENSITY_COLOR[level] : 'bg-bg-elevated')
          }
        />
      ))}
    </div>
  )
}
