import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface Props {
  seconds: number
  onComplete: () => void
  onSkip: () => void
}

export default function RestTimer({ seconds, onComplete, onSkip }: Props) {
  const [remaining, setRemaining] = useState(seconds)
  const startedAt = useRef(Date.now())
  const fired = useRef(false)

  useEffect(() => {
    startedAt.current = Date.now()
    fired.current = false
    setRemaining(seconds)
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt.current) / 1000)
      const left = Math.max(0, seconds - elapsed)
      setRemaining(left)
      if (left === 0 && !fired.current) {
        fired.current = true
        // soft beep
        try {
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
          const o = ctx.createOscillator()
          const g = ctx.createGain()
          o.connect(g); g.connect(ctx.destination)
          o.frequency.value = 660
          g.gain.setValueAtTime(0.0001, ctx.currentTime)
          g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02)
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4)
          o.start(); o.stop(ctx.currentTime + 0.42)
        } catch { /* ignore */ }
        clearInterval(id)
        onComplete()
      }
    }, 200)
    return () => clearInterval(id)
  }, [seconds, onComplete])

  const pct = ((seconds - remaining) / seconds) * 100
  const urgent = remaining <= 5 && remaining > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-bg-elevated border border-border-subtle p-3 flex items-center gap-3"
    >
      <div className={cn(
        'w-12 h-12 rounded-full grid place-items-center font-mono font-bold text-lg shrink-0',
        urgent ? 'bg-accent-red text-bg-primary animate-pulse-soft' : 'bg-bg-card text-accent-primary'
      )}>
        {remaining}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-text-muted">Rest</div>
        <div className="h-1.5 bg-bg-card rounded-full overflow-hidden mt-1">
          <div
            className="h-full bg-gradient-brand transition-[width]"
            style={{ width: `${pct}%`, transitionDuration: '200ms' }}
          />
        </div>
      </div>
      <button onClick={onSkip} className="btn-ghost text-xs">Skip rest</button>
    </motion.div>
  )
}
