import { Check } from 'lucide-react'
import { motion } from 'framer-motion'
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
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'w-full text-left rounded-2xl border-2 p-4 flex items-center gap-3 transition-all duration-200',
        selected
          ? 'border-accent-primary bg-accent-primary-dim shadow-lg shadow-accent-primary/10'
          : 'border-border-subtle bg-bg-card/60 hover:border-border hover:bg-bg-card'
      )}
    >
      {emoji && (
        <motion.span
          animate={selected ? { scale: [1, 1.2, 1] } : { scale: 1 }}
          transition={{ duration: 0.3 }}
          className="text-3xl shrink-0 leading-none"
        >
          {emoji}
        </motion.span>
      )}
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-base">{title}</div>
        {subtitle && <div className="text-sm text-text-secondary mt-0.5 leading-snug">{subtitle}</div>}
      </div>
      <div className={cn(
        'w-6 h-6 rounded-full grid place-items-center shrink-0 transition-all',
        selected
          ? 'bg-accent-primary scale-100'
          : 'bg-bg-elevated scale-90 opacity-50'
      )}>
        {selected && <Check size={14} className="text-bg-primary" strokeWidth={3} />}
      </div>
    </motion.button>
  )
}
