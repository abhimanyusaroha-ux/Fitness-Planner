import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  emoji?: string
  title: string
  subtitle?: string
  selected: boolean
  onClick: () => void
}

export default function OptionCard({ emoji, title, subtitle, selected, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full text-left rounded-xl border p-4 flex items-start gap-3 transition active:scale-[0.99]',
        selected
          ? 'border-accent-primary bg-accent-primary-dim'
          : 'border-border-subtle bg-bg-card hover:border-border'
      )}
    >
      {emoji && <span className="text-2xl shrink-0 leading-none">{emoji}</span>}
      <div className="flex-1 min-w-0">
        <div className="font-semibold">{title}</div>
        {subtitle && <div className="text-sm text-text-secondary mt-0.5">{subtitle}</div>}
      </div>
      {selected && (
        <div className="w-6 h-6 rounded-full bg-accent-primary grid place-items-center shrink-0">
          <Check size={14} className="text-bg-primary" strokeWidth={3} />
        </div>
      )}
    </button>
  )
}
