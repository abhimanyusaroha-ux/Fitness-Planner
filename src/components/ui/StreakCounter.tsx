import { Flame } from 'lucide-react'

export default function StreakCounter({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1.5 chip border-accent-orange/30 bg-accent-orange/10 text-accent-orange">
      <Flame size={14} className="animate-wiggle" style={{ animationIterationCount: 'infinite', animationDuration: '5s' }} />
      <span className="font-mono font-semibold">{count}</span>
      <span className="text-text-secondary">day{count === 1 ? '' : 's'}</span>
    </div>
  )
}
