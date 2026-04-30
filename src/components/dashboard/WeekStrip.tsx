import { format } from 'date-fns'
import type { DayName, PlanDay, WorkoutLog } from '@/types'
import { cn, dayLabel, todayDayName } from '@/lib/utils'

interface Props {
  days: PlanDay[]
  logs: WorkoutLog[]
}

export default function WeekStrip({ days, logs }: Props) {
  const today = todayDayName()
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-hidden pb-2">
      {days.map(d => {
        const log = logs.find(l => l.day_of_week === d.day)
        const status = log?.status ?? 'pending'
        const isToday = d.day === today
        const isRest = d.type === 'rest'
        return (
          <div
            key={d.day}
            className={cn(
              'flex-shrink-0 w-14 rounded-xl py-2.5 text-center border transition',
              isToday
                ? 'border-accent-primary bg-accent-primary-dim animate-breathing-glow'
                : 'border-border-subtle bg-bg-card'
            )}
          >
            <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wide">
              {dayLabel(d.day, true)}
            </div>
            <div className="font-mono text-lg font-bold mt-0.5">
              {format(new Date(d.date + 'T00:00:00'), 'd')}
            </div>
            <div className="text-base mt-0.5">
              {status === 'completed' ? '✅'
                : status === 'skipped' ? '⏭️'
                : isRest ? '😴'
                : isToday ? '⏳'
                : '🔮'}
            </div>
          </div>
        )
      })}
    </div>
  )
}
