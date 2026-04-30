import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Clock, ChevronDown, Check, SkipForward } from 'lucide-react'
import type { PlanDay, WorkoutLog, DayName } from '@/types'
import { cn, dayLabel } from '@/lib/utils'
import IntensityDots from '@/components/ui/IntensityDots'

interface Props {
  day: PlanDay
  log?: WorkoutLog
  isToday: boolean
  index: number
  onSkip?: (day: PlanDay) => void
}

const TYPE_LABELS: Record<PlanDay['type'], string> = {
  workout: 'Workout',
  rest: 'Rest Day',
  active_recovery: 'Active Recovery',
  flex: 'Flex Day',
}

const TYPE_COLOR: Record<PlanDay['type'], string> = {
  workout: 'text-accent-primary border-accent-primary/30 bg-accent-primary-dim',
  rest: 'text-accent-blue border-accent-blue/30 bg-accent-blue/10',
  active_recovery: 'text-accent-green border-accent-green/30 bg-accent-green-dim',
  flex: 'text-accent-yellow border-accent-yellow/30 bg-accent-yellow/10',
}

export default function DayCard({ day, log, isToday, index, onSkip }: Props) {
  const [open, setOpen] = useState(isToday)
  const status = log?.status ?? 'pending'
  const isPast = !isToday && new Date(day.date + 'T23:59:59') < new Date()
  const isFuture = !isToday && !isPast

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className={cn(
        'card transition relative overflow-hidden',
        isToday ? 'border-accent-primary/60 p-5 sm:p-6' : 'p-4',
        status === 'skipped' && 'opacity-60',
        status === 'completed' && 'border-accent-green/30'
      )}
    >
      {isToday && (
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-accent-primary/10 rounded-full blur-3xl pointer-events-none" />
      )}
      <div className="relative flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-text-muted mb-1.5">
            <span className="font-semibold uppercase tracking-wider">{dayLabel(day.day)}</span>
            {isToday && (
              <span className="chip border-accent-primary/40 bg-accent-primary-dim text-accent-primary py-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-primary animate-pulse-soft" /> Today
              </span>
            )}
          </div>
          <h3 className={cn('font-bold leading-tight', isToday ? 'text-xl sm:text-2xl' : 'text-lg')}>{day.title}</h3>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={cn('chip', TYPE_COLOR[day.type])}>{TYPE_LABELS[day.type]}</span>
          {day.type !== 'rest' && (
            <span className="chip">
              <Clock size={11} />
              {day.durationMinutes}m
            </span>
          )}
        </div>
      </div>

      {day.type !== 'rest' && (
        <div className="flex items-center gap-3 mt-3">
          <IntensityDots level={day.intensity} />
          <span className="text-xs text-text-muted capitalize">{day.intensity}</span>
          {day.equipmentNeeded.length > 0 && (
            <span className="text-xs text-text-muted">
              · {day.equipmentNeeded.map(e => e.replace(/_/g, ' ')).join(', ')}
            </span>
          )}
        </div>
      )}

      <button
        onClick={() => setOpen(o => !o)}
        className="mt-3 flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary transition"
      >
        <ChevronDown
          size={14}
          className={cn('transition', open && 'rotate-180')}
        />
        {open ? 'Hide details' : 'Show details'}
      </button>

      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-3 space-y-3 text-sm"
        >
          <p className="text-text-secondary italic">{day.motivationalNote}</p>

          {day.warmUp && (
            <Section title="Warm-up" minutes={day.warmUp.durationMinutes}>
              {day.warmUp.exercises.map((e, i) => (
                <li key={i} className="text-text-secondary">
                  {e.name} <span className="text-text-muted">— {e.duration}</span>
                </li>
              ))}
            </Section>
          )}

          {day.mainWorkout && (
            <Section title="Main" subtitle={day.mainWorkout.format.replace('_', ' ')}>
              {day.mainWorkout.exercises.map((e, i) => (
                <li key={i} className="text-text-secondary">
                  <span className="text-text-primary font-medium">{e.name}</span>
                  {e.sets && e.reps && (
                    <span className="text-text-muted"> — {e.sets} × {e.reps}</span>
                  )}
                  {e.duration && !e.reps && (
                    <span className="text-text-muted"> — {e.duration}</span>
                  )}
                  {e.notes && <div className="text-xs text-text-muted mt-0.5">{e.notes}</div>}
                </li>
              ))}
            </Section>
          )}

          {day.coolDown && (
            <Section title="Cool-down" minutes={day.coolDown.durationMinutes}>
              {day.coolDown.exercises.map((e, i) => (
                <li key={i} className="text-text-secondary">
                  {e.name} <span className="text-text-muted">— {e.duration}</span>
                </li>
              ))}
            </Section>
          )}

          {day.ifYourEnergyDrops && (
            <div className="rounded-lg bg-bg-elevated p-3 text-xs">
              <div className="text-text-muted mb-1">If your energy drops:</div>
              <div className="text-text-secondary">{day.ifYourEnergyDrops}</div>
            </div>
          )}
        </motion.div>
      )}

      <div className="mt-4 flex items-center gap-2">
        {status === 'completed' && (
          <span className="chip text-accent-green border-accent-green/30 bg-accent-green-dim">
            <Check size={12} /> Done
          </span>
        )}
        {status === 'skipped' && (
          <span className="chip text-text-muted">
            <SkipForward size={12} /> Skipped
          </span>
        )}
        {status === 'pending' && day.type !== 'rest' && isToday && (
          <>
            <Link to={`/workout/${day.day}`} className="btn-primary flex-1 text-center">
              Start Workout →
            </Link>
            {onSkip && (
              <button onClick={() => onSkip(day)} className="btn-ghost text-xs">
                Skip
              </button>
            )}
          </>
        )}
        {status === 'pending' && day.type !== 'rest' && isFuture && (
          <>
            <button onClick={() => setOpen(o => !o)} className="btn-outline flex-1">
              Preview
            </button>
            {onSkip && (
              <button onClick={() => onSkip(day)} className="btn-ghost text-xs">
                Skip
              </button>
            )}
          </>
        )}
        {status === 'pending' && day.type === 'rest' && (
          <span className="chip text-accent-blue border-accent-blue/30 bg-accent-blue/10">
            🛌 Recover proudly
          </span>
        )}
      </div>
    </motion.div>
  )
}

function Section({ title, subtitle, minutes, children }: { title: string; subtitle?: string; minutes?: number; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-text-muted mb-1.5">
        <span className="font-semibold text-text-secondary">{title}</span>
        {minutes !== undefined && <span>· {minutes}m</span>}
        {subtitle && <span>· {subtitle}</span>}
      </div>
      <ul className="space-y-1 list-disc list-inside marker:text-text-muted">{children}</ul>
    </div>
  )
}
