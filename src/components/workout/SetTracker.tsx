import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  total: number
  completed: number
  onCompleteSet: () => void
  disabled?: boolean
}

export default function SetTracker({ total, completed, onCompleteSet, disabled }: Props) {
  const dots = Array.from({ length: total }, (_, i) => i < completed)
  const allDone = completed >= total
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1.5">
        {dots.map((done, i) => (
          <span
            key={i}
            className={cn(
              'w-3 h-3 rounded-full border transition',
              done ? 'bg-accent-green border-accent-green' : 'bg-transparent border-border'
            )}
          />
        ))}
      </div>
      {!allDone && (
        <button
          onClick={onCompleteSet}
          disabled={disabled}
          className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5"
        >
          <Check size={12} strokeWidth={3} />
          Set {completed + 1} done
        </button>
      )}
      {allDone && (
        <span className="chip text-accent-green border-accent-green/30 bg-accent-green-dim">
          <Check size={12} /> All sets
        </span>
      )}
    </div>
  )
}
