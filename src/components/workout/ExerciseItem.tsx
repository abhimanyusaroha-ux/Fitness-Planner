import { useState } from 'react'
import { motion } from 'framer-motion'
import { Repeat, Minus, Plus, Check } from 'lucide-react'
import type { Exercise } from '@/types'
import { cn } from '@/lib/utils'
import SetTracker from './SetTracker'

interface Props {
  exercise: Exercise
  active: boolean
  done: boolean
  setsCompleted: number
  onCompleteSet: () => void
  onMarkDone: () => void
  showRest: boolean
  restNode?: React.ReactNode
}

type Difficulty = 'easier' | 'standard' | 'harder'

export default function ExerciseItem({
  exercise, active, done, setsCompleted, onCompleteSet, onMarkDone, showRest, restNode,
}: Props) {
  const [variant, setVariant] = useState<Difficulty>('standard')
  const [showAlternatives, setShowAlternatives] = useState(false)
  const [chosenAlt, setChosenAlt] = useState<string | null>(null)

  const totalSets = exercise.sets ?? 1
  const isDuration = !!exercise.duration && !exercise.sets

  const displayName = chosenAlt ?? exercise.name
  const variantHint =
    variant === 'easier' && exercise.difficultyScale?.easier ? exercise.difficultyScale.easier
    : variant === 'harder' && exercise.difficultyScale?.harder ? exercise.difficultyScale.harder
    : null

  return (
    <motion.div
      layout
      className={cn(
        'card p-4 transition',
        active && 'border-accent-primary',
        done && 'opacity-60'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className={cn('text-lg font-bold leading-tight', done && 'line-through text-text-muted')}>
            {displayName}
          </h3>
          <div className="text-sm text-text-secondary mt-0.5">
            {isDuration
              ? <span className="font-mono">{exercise.duration}</span>
              : <span>
                  <span className="font-mono">{totalSets}</span> × <span className="font-mono">{exercise.reps}</span>
                  {exercise.restSeconds && (
                    <span className="text-text-muted"> · {exercise.restSeconds}s rest</span>
                  )}
                </span>
            }
          </div>
        </div>
        {done ? (
          <div className="w-9 h-9 rounded-full bg-accent-green grid place-items-center shrink-0">
            <Check size={16} className="text-bg-primary" strokeWidth={3} />
          </div>
        ) : null}
      </div>

      {variantHint && (
        <div className="mt-2 text-xs text-accent-primary">↳ {variantHint}</div>
      )}

      {exercise.notes && (
        <div className="mt-2 text-xs text-text-muted">{exercise.notes}</div>
      )}

      {active && !done && (
        <>
          {/* Variant chooser */}
          {exercise.difficultyScale && (
            <div className="mt-3 inline-flex rounded-lg bg-bg-elevated p-0.5 text-xs">
              {(['easier', 'standard', 'harder'] as const).map(v => (
                <button
                  key={v}
                  onClick={() => setVariant(v)}
                  className={cn(
                    'px-2.5 py-1 rounded-md transition capitalize',
                    variant === v ? 'bg-bg-card text-text-primary' : 'text-text-muted'
                  )}
                >
                  {v === 'standard' ? <><Minus size={10} className="inline" /><Plus size={10} className="inline" /> standard</> : v}
                </button>
              ))}
            </div>
          )}

          {/* Alternatives */}
          {exercise.alternatives && exercise.alternatives.length > 0 && (
            <div className="mt-3">
              <button
                onClick={() => setShowAlternatives(s => !s)}
                className="text-xs text-text-secondary hover:text-text-primary inline-flex items-center gap-1"
              >
                <Repeat size={12} /> Swap exercise
              </button>
              {showAlternatives && (
                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    onClick={() => { setChosenAlt(null); setShowAlternatives(false) }}
                    className={cn('chip cursor-pointer', !chosenAlt && 'border-accent-primary text-accent-primary')}
                  >
                    {exercise.name}
                  </button>
                  {exercise.alternatives.map(alt => (
                    <button
                      key={alt}
                      onClick={() => { setChosenAlt(alt); setShowAlternatives(false) }}
                      className={cn('chip cursor-pointer', chosenAlt === alt && 'border-accent-primary text-accent-primary')}
                    >
                      {alt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Set tracking or single-shot complete */}
          <div className="mt-4">
            {isDuration ? (
              <button onClick={onMarkDone} className="btn-primary w-full">
                Done with this
              </button>
            ) : (
              <SetTracker
                total={totalSets}
                completed={setsCompleted}
                onCompleteSet={onCompleteSet}
              />
            )}
          </div>

          {showRest && restNode && (
            <div className="mt-3">{restNode}</div>
          )}
        </>
      )}
    </motion.div>
  )
}
