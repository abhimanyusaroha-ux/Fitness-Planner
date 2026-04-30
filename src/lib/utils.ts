import { format, startOfWeek, endOfWeek, addDays } from 'date-fns'
import type { DayName, EnergyLevel, Intensity } from '@/types'

export const DAYS: DayName[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
]

export function cn(...args: (string | false | null | undefined)[]) {
  return args.filter(Boolean).join(' ')
}

export function getCurrentWeek() {
  const now = new Date()
  const start = startOfWeek(now, { weekStartsOn: 1 })
  const end = endOfWeek(now, { weekStartsOn: 1 })
  return {
    start,
    end,
    startISO: format(start, 'yyyy-MM-dd'),
    endISO: format(end, 'yyyy-MM-dd'),
    label: `Week of ${format(start, 'MMM d')} – ${format(end, 'MMM d')}`,
  }
}

export function getDayDate(weekStart: Date, day: DayName) {
  const idx = DAYS.indexOf(day)
  return addDays(weekStart, idx)
}

export function todayDayName(): DayName {
  // JS getDay: 0 Sun..6 Sat. We want Mon=0..Sun=6
  const d = new Date().getDay()
  return DAYS[(d + 6) % 7]
}

export const ENERGY_EMOJI: Record<EnergyLevel, string> = {
  zombie: '🧟',
  low: '😴',
  medium: '😐',
  high: '⚡',
  wired: '🔥',
}

export const ENERGY_LABEL: Record<EnergyLevel, string> = {
  zombie: 'Zombie',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  wired: 'Wired',
}

export const ENERGY_COLOR: Record<EnergyLevel, string> = {
  zombie: 'text-energy-zombie',
  low: 'text-energy-low',
  medium: 'text-energy-medium',
  high: 'text-energy-high',
  wired: 'text-energy-wired',
}

export const INTENSITY_ORDER: Intensity[] = ['gentle', 'light', 'moderate', 'challenging', 'intense']

export const INTENSITY_COLOR: Record<Intensity, string> = {
  gentle: 'bg-accent-green',
  light: 'bg-accent-blue',
  moderate: 'bg-accent-primary',
  challenging: 'bg-accent-orange',
  intense: 'bg-accent-red',
}

export function dayLabel(day: DayName, short = false) {
  const map: Record<DayName, [string, string]> = {
    monday: ['Mon', 'Monday'],
    tuesday: ['Tue', 'Tuesday'],
    wednesday: ['Wed', 'Wednesday'],
    thursday: ['Thu', 'Thursday'],
    friday: ['Fri', 'Friday'],
    saturday: ['Sat', 'Saturday'],
    sunday: ['Sun', 'Sunday'],
  }
  return short ? map[day][0] : map[day][1]
}

export function formatTime12(t: string) {
  // "HH:mm" -> "H:MM AM/PM"
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hh = ((h + 11) % 12) + 1
  return `${hh}:${String(m).padStart(2, '0')} ${period}`
}
