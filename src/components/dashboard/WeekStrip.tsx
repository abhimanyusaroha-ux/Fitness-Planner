import { format } from 'date-fns'
import type { PlanDay, WorkoutLog } from '@/types'
import { cn, dayLabel, todayDayName } from '@/lib/utils'

interface Props {
  days: PlanDay[]
  logs: WorkoutLog[]
}

export default function WeekStrip({ days, logs }: Props) {
  const today = todayDayName()
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {days.map(d => {
        const log = logs.find(l => l.day_of_week === d.day)
        const status = log?.status ?? 'pending'
        const isToday = d.day === today
        const isRest = d.type === 'rest'
        return (
          <div
            key={d.day}
            className={cn(
              'rounded-xl py-2 px-1 text-center border transition relative',
              isToday
                ? 'border-accent-primary bg-accent-primary-dim shadow-lg shadow-accent-primary/20'
                : 'border-border-subtle bg-bg-card/60'
            )}
          >
            {isToday && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent-primary animate-pulse-soft" />
            )}
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
              {dayLabel(d.day, true)}
            </div>
            <div className="font-mono text-base sm:text-lg font-bold mt-0.5">
              {format(new Date(d.date + 'T00:00:00'), 'd')}
            </div>
            <div className="text-base mt-0.5 leading-none">
              {status === 'completed' ? '✅'
                : status === 'skipped' ? '⏭️'
                : isRest ? '🛌'
                : isToday ? '⏳'
                : '·'}
            </div>
          </div>
        )
      })}
    </div>
  )
}
