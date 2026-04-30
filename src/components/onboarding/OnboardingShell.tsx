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
    <div className="min-h-screen flex flex-col px-6 py-6 max-w-md mx-auto w-full">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={onBack}
          disabled={!onBack}
          className="p-2 rounded-lg hover:bg-bg-elevated disabled:opacity-30 disabled:pointer-events-none transition"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 h-1.5 bg-bg-elevated rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-brand"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <span className="text-xs font-mono text-text-muted">
          {step}/{total}
        </span>
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -16 }}
        transition={{ duration: 0.25 }}
        className="flex-1 flex flex-col"
      >
        <div className="mb-6">
          <h1 className="text-2xl font-bold leading-tight">{title}</h1>
          {subtitle && <p className="text-text-secondary mt-1">{subtitle}</p>}
        </div>
        <div className="flex-1">{children}</div>
        {footer && <div className="pt-4">{footer}</div>}
      </motion.div>
    </div>
  )
}
