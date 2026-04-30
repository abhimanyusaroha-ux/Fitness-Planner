import { Flame } from 'lucide-react'

export default function StreakCounter({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative w-7 h-7 grid place-items-center">
        <div className="absolute inset-0 bg-gradient-fire blur-md opacity-40 rounded-full" />
        <Flame size={18} className="relative text-accent-orange" fill="currentColor" />
      </div>
      <div className="flex items-baseline gap-1">
        <span className="font-mono font-bold text-lg tabular-nums">{count}</span>
        <span className="text-xs text-text-muted">day{count === 1 ? '' : 's'}</span>
      </div>
    </div>
  )
}
