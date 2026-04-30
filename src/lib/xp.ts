import type { Intensity, WorkoutLog } from '@/types'

const INTENSITY_MULT: Record<Intensity, number> = {
  gentle: 1.0,
  light: 1.1,
  moderate: 1.2,
  challenging: 1.3,
  intense: 1.5,
}

export const LEVEL_THRESHOLDS = [0, 100, 250, 500, 800, 1200, 1700, 2300, 3000, 4000]

export function levelForXp(xp: number): { level: number; current: number; nextNeeded: number } {
  let level = 1
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1
  }
  const floor = LEVEL_THRESHOLDS[level - 1] ?? 0
  const ceil = LEVEL_THRESHOLDS[level] ?? floor + 1000
  return { level, current: xp - floor, nextNeeded: ceil - floor }
}

export interface XpBreakdownItem {
  label: string
  value: number
}

export function calcXp(input: {
  completionPercentage: number
  durationMinutes: number
  intensity: Intensity
  currentStreak: number
  energyBefore?: WorkoutLog['actual_energy_before']
  energyAfter?: WorkoutLog['actual_energy_after']
}): { total: number; breakdown: XpBreakdownItem[] } {
  const breakdown: XpBreakdownItem[] = []
  breakdown.push({ label: 'showed up', value: 20 })
  const completion = Math.round((input.completionPercentage / 100) * 50)
  breakdown.push({ label: `completed ${input.completionPercentage}%`, value: completion })
  const mins = Math.round(input.durationMinutes * INTENSITY_MULT[input.intensity])
  breakdown.push({ label: `${input.durationMinutes} min ${input.intensity}`, value: mins })
  if (input.currentStreak > 0) {
    breakdown.push({ label: `streak ×${input.currentStreak}`, value: input.currentStreak * 5 })
  }
  if (input.energyBefore === 'zombie' && input.completionPercentage >= 50) {
    breakdown.push({ label: 'zombie bonus', value: 20 })
  }
  const afterRank = ['dead', 'tired', 'good', 'energized', 'unstoppable']
  const beforeRank = ['zombie', 'low', 'medium', 'high', 'wired']
  if (input.energyBefore && input.energyAfter) {
    const b = beforeRank.indexOf(input.energyBefore)
    const a = afterRank.indexOf(input.energyAfter)
    if (a > b) breakdown.push({ label: 'energy glow-up', value: 10 })
  }
  return { total: breakdown.reduce((s, b) => s + b.value, 0), breakdown }
}
