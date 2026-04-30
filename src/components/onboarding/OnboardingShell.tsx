import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { type ReactNode } from 'react'

interface Props {
  step: number
  total: number
  title: string
  subtitle?: string
  onBack?: () => void
  children: ReactNode
  footer?: ReactNode
}

export default function OnboardingShell({ step, total, title, subtitle, onBack, children, footer }: Props) {
  const pct = Math.round((step / total) * 100)
  return (
    <div className="min-h-screen flex flex-col px-6 py-6 max-w-md mx-auto w-full relative">
      {/* Background blob */}
      <div className="blob bg-accent-primary/15 w-[400px] h-[400px] -top-32 right-0 float-slow pointer-events-none" />

      <div className="flex items-center gap-3 mb-8 relative z-10">
        <button
          onClick={onBack}
          disabled={!onBack}
          className="p-2 rounded-lg hover:bg-bg-elevated disabled:opacity-30 disabled:pointer-events-none transition"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 h-2 bg-bg-elevated rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-brand rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
        <span className="text-xs font-mono text-text-muted tabular-nums shrink-0">
          {step}/{total}
        </span>
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.3 }}
        className="flex-1 flex flex-col relative z-10"
      >
        <div className="mb-7">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-balance">{title}</h1>
          {subtitle && <p className="text-text-secondary mt-2 leading-relaxed">{subtitle}</p>}
        </div>
        <div className="flex-1">{children}</div>
        {footer && <div className="pt-6 sticky bottom-4 bg-gradient-to-t from-bg-primary via-bg-primary to-transparent pb-2">{footer}</div>}
      </motion.div>
    </div>
  )
}
