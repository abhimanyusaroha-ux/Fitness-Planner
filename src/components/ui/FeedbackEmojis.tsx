import { cn } from '@/lib/utils'

interface Option<T extends string> {
  value: T
  emoji: string
  label: string
}

interface Props<T extends string> {
  question: string
  options: Option<T>[]
  value: T | null
  onChange: (v: T) => void
}

export default function FeedbackEmojis<T extends string>({ question, options, value, onChange }: Props<T>) {
  return (
    <div>
      <div className="text-sm text-text-secondary mb-2">{question}</div>
      <div className="grid grid-cols-5 gap-2">
        {options.map(o => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-xl py-3 px-2 border text-center transition active:scale-95',
              value === o.value
                ? 'border-accent-primary bg-accent-primary-dim'
                : 'border-border-subtle bg-bg-card hover:border-border'
            )}
          >
            <div className={cn('text-2xl leading-none', value === o.value && 'animate-wiggle')}>{o.emoji}</div>
            <div className="text-[10px] text-text-secondary mt-1 capitalize truncate">{o.label}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
