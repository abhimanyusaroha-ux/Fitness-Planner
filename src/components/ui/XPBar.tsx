import { motion } from 'framer-motion'

export default function XPBar({ current, max, level }: { current: number; max: number; level: number }) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100))
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono text-text-secondary">Lvl {level}</span>
        <span className="font-mono text-text-muted">
          {current}/{max} XP
        </span>
      </div>
      <div className="h-1.5 bg-bg-elevated rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-brand"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}
