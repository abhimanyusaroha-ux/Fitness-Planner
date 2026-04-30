import type {
  Profile, WeeklyPlanData, PlanDay, DayName, Equipment, EnergyLevel, Intensity,
  WorkoutLog, HonestyLevel,
} from '@/types'
import { DAYS } from './utils'
import { addDays, format } from 'date-fns'

// ============================================================
// Workout name + philosophy banks
// ============================================================

const WORKOUT_NAMES = {
  light: [
    'The Bare Minimum (But It Counts)',
    'Netflix & Stretch',
    'Desk Detox',
    'The Couch Escape',
    'Operation: Don\'t Be Stiff Tomorrow',
    'The "Fine, I\'ll Move" Special',
    'Anti-Cubicle Mobility',
  ],
  moderate: [
    'The Sunday Reset',
    'Angry Email Energy Burn',
    'Bodyweight Builder',
    'The Slow Burn',
    '20-Minute Sweat',
    'Couch-to-Standing+',
    'Gentle Strength',
  ],
  hard: [
    'Full Send Friday',
    'The "I\'ve Got Energy" Session',
    'Power Hour (But Shorter)',
    'Strength & Glory',
    'Sweat Now, Brag Later',
  ],
}

const PHILOSOPHIES: Record<HonestyLevel, string[]> = {
  gentle: [
    'Small wins, real results. Be kind to yourself this week.',
    "Showing up is the whole game. The rest is bonus.",
    "This week is about consistency, not heroism.",
  ],
  real: [
    "We're not trying to win the Olympics. We're trying to feel better.",
    "Look, three short sessions beats one giant fantasy session you don't do.",
    "The plan is realistic on purpose. Let's actually finish it.",
  ],
  drill_sergeant: [
    "Your couch can't grow stronger. You can. Let's go.",
    "Excuses don't lift weights. Neither do we, much. But we move.",
    "Non-negotiable: 15 minutes of something this week. Every day. Some of it is a stretch.",
  ],
}

const GOALS_BY_TONE: Record<HonestyLevel, string[]> = {
  gentle: [
    'Complete 3 of your 5 planned sessions — anything more is a bonus.',
    'Move on at least 4 days, even if it\'s just 10 minutes.',
  ],
  real: [
    'Hit 3 out of 5 sessions. Bonus points if one of them is the rest day.',
    'Complete most of the week. Skip strategically, not impulsively.',
  ],
  drill_sergeant: [
    'Complete 4 of 5 planned sessions. The rest day is mandatory rest, not skipping.',
    'No bailouts before the warm-up. Every session at least 50%.',
  ],
}

// ============================================================
// Exercise library, scaled by equipment
// ============================================================

interface RawExercise {
  name: string
  sets: number
  reps: string
  restSeconds: number
  muscleGroups: string[]
  notes?: string
  alternatives: string[]
  difficultyScale: { easier: string; harder: string }
  equipmentNeeded: Equipment[]
}

const BODYWEIGHT_LIB: RawExercise[] = [
  {
    name: 'Bodyweight Squats', sets: 3, reps: '10-12', restSeconds: 30,
    muscleGroups: ['quads', 'glutes'],
    notes: 'Go as low as comfortable. Chair squats if knees protest.',
    alternatives: ['Wall sits (30s)', 'Glute bridges'],
    difficultyScale: { easier: 'Chair-assisted squats, 8 reps', harder: 'Jump squats, 15 reps' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Push-ups', sets: 3, reps: '6-10', restSeconds: 45,
    muscleGroups: ['chest', 'triceps', 'core'],
    notes: 'Knees down is a real push-up. Don\'t let anyone tell you otherwise.',
    alternatives: ['Incline push-ups (against a counter)', 'Wall push-ups'],
    difficultyScale: { easier: 'Knee push-ups, 8 reps', harder: 'Decline push-ups, 10 reps' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Reverse Lunges', sets: 3, reps: '8 each leg', restSeconds: 30,
    muscleGroups: ['quads', 'glutes'],
    notes: 'Lower knee gently — no slamming.',
    alternatives: ['Stationary lunges', 'Glute bridges'],
    difficultyScale: { easier: 'Hold a wall for balance', harder: 'Add a small jump between reps' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Plank', sets: 3, reps: '20-30 sec', restSeconds: 30,
    muscleGroups: ['core'],
    notes: 'Hips in line. Look 6 inches in front of your hands.',
    alternatives: ['Knee plank', 'Forearm plank against wall'],
    difficultyScale: { easier: 'Knee plank 15 sec', harder: 'Plank with shoulder taps' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Glute Bridges', sets: 3, reps: '12', restSeconds: 30,
    muscleGroups: ['glutes', 'hamstrings'],
    notes: 'Squeeze at the top like someone\'s about to take a photo.',
    alternatives: ['Single-leg glute bridge', 'Marching bridges'],
    difficultyScale: { easier: 'Hold the top for 2 sec', harder: 'Single-leg, 8 each side' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Mountain Climbers', sets: 3, reps: '20 (10 each side)', restSeconds: 30,
    muscleGroups: ['core', 'cardio'],
    notes: 'Slow and controlled beats fast and floppy.',
    alternatives: ['High knees in place', 'Standing oblique crunches'],
    difficultyScale: { easier: 'Slow march in plank', harder: 'Cross-body climbers' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Bird Dog', sets: 3, reps: '8 each side', restSeconds: 20,
    muscleGroups: ['core', 'lower back'],
    notes: 'Move slow. Pretend you\'re balancing a tea cup on your back.',
    alternatives: ['Dead bug', 'Cat-cow'],
    difficultyScale: { easier: 'Hold each rep 1 sec', harder: 'Hold each rep 3 sec' },
    equipmentNeeded: ['none'],
  },
  {
    name: 'Calf Raises', sets: 3, reps: '15', restSeconds: 20,
    muscleGroups: ['calves'],
    notes: 'Hold a wall if you wobble. Pause briefly at the top.',
    alternatives: ['Single-leg calf raises', 'Walking on toes'],
    difficultyScale: { easier: 'Both feet, hold a counter', harder: 'Single-leg, 10 each' },
    equipmentNeeded: ['none'],
  },
]

const DUMBBELL_LIB: RawExercise[] = [
  {
    name: 'Goblet Squat', sets: 3, reps: '8-10', restSeconds: 45,
    muscleGroups: ['quads', 'glutes', 'core'],
    notes: 'Hold one dumbbell at chest. Sit back into your heels.',
    alternatives: ['Bodyweight squats', 'Box squats'],
    difficultyScale: { easier: 'Lighter weight, 6 reps', harder: 'Pause at bottom 2 sec' },
    equipmentNeeded: ['dumbbells'],
  },
  {
    name: 'Dumbbell Row', sets: 3, reps: '8 each side', restSeconds: 45,
    muscleGroups: ['back', 'biceps'],
    notes: 'Pull elbow back, not up. Squeeze shoulder blade.',
    alternatives: ['Resistance band row', 'Inverted bodyweight row'],
    difficultyScale: { easier: 'Lighter weight, focus on form', harder: 'Pause at top 2 sec' },
    equipmentNeeded: ['dumbbells'],
  },
  {
    name: 'Overhead Press', sets: 3, reps: '8', restSeconds: 60,
    muscleGroups: ['shoulders', 'triceps'],
    notes: 'Press straight up. Don\'t arch your back like a bow.',
    alternatives: ['Pike push-ups', 'Resistance band overhead press'],
    difficultyScale: { easier: 'Seated, lighter weight', harder: 'Single-arm press, 6 each' },
    equipmentNeeded: ['dumbbells'],
  },
  {
    name: 'Romanian Deadlift', sets: 3, reps: '8-10', restSeconds: 60,
    muscleGroups: ['hamstrings', 'glutes', 'lower back'],
    notes: 'Hinge at hips, slight knee bend. Feel the stretch in hammies.',
    alternatives: ['Glute bridges', 'Single-leg RDL'],
    difficultyScale: { easier: 'Light weight, focus on hinge', harder: 'Single-leg, 6 each' },
    equipmentNeeded: ['dumbbells'],
  },
]

const STRETCH_LIB: { name: string; duration: string; notes?: string }[] = [
  { name: 'Cat-cow', duration: '30 sec', notes: 'Slow breath, follow the spine.' },
  { name: 'Standing forward fold', duration: '30 sec', notes: 'Bend knees. Hang heavy.' },
  { name: 'Standing quad stretch', duration: '30 sec each leg' },
  { name: 'Doorway chest stretch', duration: '30 sec each side' },
  { name: 'Seated spinal twist', duration: '30 sec each side' },
  { name: 'Child\'s pose', duration: '60 sec', notes: 'Breathe into your back.' },
  { name: 'Hip flexor stretch', duration: '30 sec each side' },
  { name: 'Shoulder rolls', duration: '30 sec', notes: 'Both directions.' },
  { name: 'Neck circles', duration: '30 sec', notes: 'Slow. Both directions.' },
  { name: 'Hamstring stretch (seated)', duration: '30 sec each leg' },
]

const WARMUP_BANK: { name: string; duration: string; notes?: string }[] = [
  { name: 'Arm circles', duration: '30 sec', notes: 'Both directions.' },
  { name: 'Marching in place', duration: '45 sec' },
  { name: 'Hip circles', duration: '30 sec', notes: 'Both directions.' },
  { name: 'Standing torso twists', duration: '30 sec' },
  { name: 'Bodyweight squats (slow)', duration: '45 sec' },
  { name: 'Inchworms', duration: '45 sec' },
  { name: 'Leg swings', duration: '30 sec each leg' },
]

// ============================================================
// Plan generation
// ============================================================

function pick<T>(arr: T[], seed = Math.random()): T {
  return arr[Math.floor(seed * arr.length)]
}

function pickN<T>(arr: T[], n: number): T[] {
  const out: T[] = []
  const used = new Set<number>()
  while (out.length < Math.min(n, arr.length)) {
    const i = Math.floor(Math.random() * arr.length)
    if (!used.has(i)) { used.add(i); out.push(arr[i]) }
  }
  return out
}

function intensityForEnergy(e: EnergyLevel, max: Intensity = 'intense'): Intensity {
  const map: Record<EnergyLevel, Intensity> = {
    zombie: 'gentle',
    low: 'light',
    medium: 'moderate',
    high: 'challenging',
    wired: 'intense',
  }
  const order: Intensity[] = ['gentle', 'light', 'moderate', 'challenging', 'intense']
  const want = map[e]
  return order.indexOf(want) <= order.indexOf(max) ? want : max
}

function buildExerciseLibrary(equipment: Equipment[]): RawExercise[] {
  const lib = [...BODYWEIGHT_LIB]
  if (equipment.includes('dumbbells') || equipment.includes('full_gym')) {
    lib.push(...DUMBBELL_LIB)
  }
  return lib
}

function buildWorkoutDay(args: {
  day: DayName
  date: string
  equipment: Equipment[]
  maxMinutes: number
  energy: EnergyLevel
  tone: HonestyLevel
  variant: 'light' | 'moderate' | 'hard'
  injuries?: string | null
}): PlanDay {
  const intensity = args.variant === 'light'
    ? 'light'
    : args.variant === 'moderate' ? 'moderate' : 'challenging'

  const lib = buildExerciseLibrary(args.equipment)
  const exerciseCount = args.maxMinutes <= 15 ? 3 : args.maxMinutes <= 25 ? 4 : 5
  const exercises = pickN(lib, exerciseCount).map(ex => ({
    name: ex.name,
    sets: ex.sets,
    reps: ex.reps,
    restSeconds: ex.restSeconds,
    notes: ex.notes,
    alternatives: ex.alternatives,
    muscleGroups: ex.muscleGroups,
    difficultyScale: ex.difficultyScale,
  }))

  const warmup = pickN(WARMUP_BANK, 2)
  const cooldown = pickN(STRETCH_LIB, 3)
  const warmupMin = 2
  const cooldownMin = 3
  const mainMin = Math.max(5, args.maxMinutes - warmupMin - cooldownMin)

  const titlePool = WORKOUT_NAMES[args.variant]
  const title = pick(titlePool)

  const motivationalNotes: Record<HonestyLevel, string[]> = {
    gentle: [
      "You're doing this. That's the whole point.",
      "Move how you can today. It always counts.",
      "No need to overthink — just press play.",
    ],
    real: [
      "It's not glamorous. It works. Let's go.",
      "Half-asleep? Fine. Start the warm-up and reassess.",
      "Twenty minutes from now, you'll be glad you started.",
    ],
    drill_sergeant: [
      "Standing up is half the battle. Now finish the war.",
      "Your future self is watching. Don\'t let them down.",
      "We don\'t negotiate with the snooze button.",
    ],
  }

  const fallback = "If energy crashes mid-session: just do the warm-up and cool-down. That still counts."

  return {
    day: args.day,
    date: args.date,
    type: 'workout',
    title,
    durationMinutes: args.maxMinutes,
    intensity,
    energyRequired: args.variant === 'light' ? 'low' : args.variant === 'moderate' ? 'medium' : 'high',
    motivationalNote: pick(motivationalNotes[args.tone])
      + (args.injuries ? ` Working around: ${args.injuries}.` : ''),
    warmUp: { durationMinutes: warmupMin, exercises: warmup },
    mainWorkout: {
      format: 'circuit',
      rounds: 3,
      exercises,
    },
    coolDown: { durationMinutes: cooldownMin, exercises: cooldown },
    ifYourEnergyDrops: fallback,
    equipmentNeeded: args.equipment.length > 0 ? args.equipment : ['none'],
  }
}

function buildRestDay(day: DayName, date: string, tone: HonestyLevel): PlanDay {
  const lines: Record<HonestyLevel, string> = {
    gentle: "Real rest. Your body builds when you're not training.",
    real: "Rest day. Lay off the workouts. A walk is fine if you want one.",
    drill_sergeant: "Active recovery. Walk the dog. Stretch a little. Don\'t train.",
  }
  return {
    day, date, type: 'rest', title: 'Rest Day',
    durationMinutes: 0,
    intensity: 'gentle',
    energyRequired: 'zombie',
    motivationalNote: lines[tone],
    equipmentNeeded: ['none'],
    ifYourEnergyDrops: 'You\'re already resting. That\'s the whole assignment.',
  }
}

export async function mockGeneratePlan(input: {
  user_profile: Profile
  current_energy?: EnergyLevel
  week_start: string
}): Promise<WeeklyPlanData> {
  // Tiny artificial delay so loading states render
  await new Promise(r => setTimeout(r, 1100 + Math.random() * 600))

  const profile = input.user_profile
  const tone = (profile.honesty_level ?? 'real') as HonestyLevel
  const equipment: Equipment[] = (profile.equipment?.length ? profile.equipment : ['none']) as Equipment[]
  const max = profile.max_workout_minutes ?? 30
  const energy = (input.current_energy ?? profile.default_energy ?? 'medium') as EnergyLevel
  const available = profile.available_days?.length
    ? profile.available_days
    : ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as DayName[]

  const start = new Date(input.week_start + 'T00:00:00')

  // Decide variant per day. Build at least one rest day.
  const days: PlanDay[] = []
  let workoutCount = 0
  for (let i = 0; i < 7; i++) {
    const dayName = DAYS[i]
    const date = format(addDays(start, i), 'yyyy-MM-dd')
    const isAvailable = available.includes(dayName)

    if (!isAvailable) {
      days.push(buildRestDay(dayName, date, tone))
      continue
    }

    // Pick variant by spacing — avoid hard days back-to-back
    const lastDay = days.length ? days[days.length - 1] : undefined
    const lastWasHard = lastDay?.intensity === 'challenging' || lastDay?.intensity === 'intense'
    const variant: 'light' | 'moderate' | 'hard' =
      i === 6 ? 'light'
      : lastWasHard ? 'light'
      : workoutCount === 0 ? 'moderate'
      : workoutCount === 2 ? 'hard'
      : 'moderate'

    // Adjust by current energy on the first day only
    const todayDayIdx = (() => {
      const t = new Date()
      const monIdx = (t.getDay() + 6) % 7
      return monIdx
    })()
    const adjustedVariant: 'light' | 'moderate' | 'hard' =
      i === todayDayIdx && energy === 'zombie' ? 'light'
      : i === todayDayIdx && energy === 'low' ? 'light'
      : variant

    days.push(buildWorkoutDay({
      day: dayName,
      date,
      equipment,
      maxMinutes: max,
      energy,
      tone,
      variant: adjustedVariant,
      injuries: profile.injuries_limitations,
    }))
    workoutCount++
  }

  // Force at least one rest day
  if (!days.some(d => d.type === 'rest')) {
    // Replace the lightest available day with rest
    const lightestIdx = days.findIndex(d => d.intensity === 'light')
    if (lightestIdx >= 0) {
      days[lightestIdx] = buildRestDay(days[lightestIdx].day, days[lightestIdx].date, tone)
    }
  }

  const totalMins = days.reduce((s, d) => s + d.durationMinutes, 0)

  return {
    weeklyPhilosophy: pick(PHILOSOPHIES[tone]),
    weeklyGoal: pick(GOALS_BY_TONE[tone]),
    totalPlannedMinutes: totalMins,
    days,
    weekendBonus: 'Take a walk somewhere new this weekend. Counts as movement, counts as joy.',
    skipStrategy: 'Skip 1: just keep going. Skip 2: we go lighter. Skip 3+: we restart with gentle days. No guilt.',
  }
}

// ============================================================
// Reshuffle
// ============================================================

export async function mockReshufflePlan(input: {
  plan_id: string
  skipped_day: DayName
  skip_reason: string
  remaining_days: DayName[]
  current_energy: EnergyLevel
  original_plan: WeeklyPlanData
  completed_so_far: DayName[]
}) {
  await new Promise(r => setTimeout(r, 800))

  const remaining = input.original_plan.days.filter(d => input.remaining_days.includes(d.day))
  const adjusted: PlanDay[] = []

  const order: Intensity[] = ['gentle', 'light', 'moderate', 'challenging', 'intense']
  const stepDown = (lvl: Intensity): Intensity => {
    const i = order.indexOf(lvl)
    return order[Math.max(0, i - 1)]
  }

  if (input.skip_reason === 'tired' || input.skip_reason === 'sick') {
    // Step down the next workout day's intensity
    const next = remaining.find(d => d.type === 'workout')
    if (next) {
      adjusted.push({ ...next, intensity: stepDown(next.intensity), title: next.title + ' (eased)' })
    }
  } else if (input.completed_so_far.length === 0 && input.remaining_days.length <= 3) {
    // Major catch-up scenario: dial all remaining workout days down
    for (const d of remaining) {
      if (d.type === 'workout') {
        adjusted.push({ ...d, intensity: stepDown(d.intensity), title: d.title + ' (lighter)' })
      }
    }
  }

  const messages: Record<string, string> = {
    tired: "You needed it. Tomorrow we go lighter — that\'s the smart play.",
    busy: "Life happens. The rest of the week stays exactly as planned.",
    sick: "Rest up properly. Movement can wait. We're easing tomorrow either way.",
    forgot: "Honest. Plan stays — just keep an eye on tomorrow.",
    not_feeling_it: "Valid. The plan reshuffles around your bandwidth.",
    life_happened: "It does. The week still works without today.",
  }

  return {
    adjustedDays: adjusted,
    adjustmentSummary: adjusted.length > 0
      ? `Eased ${adjusted.length} upcoming day(s) so you don\'t come back too hard.`
      : 'Plan stays the same — no need to compensate.',
    supportiveMessage: messages[input.skip_reason] ?? "It's fine. Plan reshuffles, no guilt.",
    weekStillAchievable: input.remaining_days.length >= 2,
    adjustedWeeklyGoal: input.remaining_days.length >= 3
      ? `Hit ${Math.max(2, input.remaining_days.length - 1)} of remaining ${input.remaining_days.length} sessions.`
      : `Just one more session this week. That counts.`,
  }
}

// ============================================================
// Post-workout feedback
// ============================================================

const CELEBRATIONS: Record<HonestyLevel, string[]> = {
  gentle: [
    "You did it. That\'s genuinely something to be proud of.",
    "Showed up, moved, logged it. That\'s the whole formula.",
    "Beautiful. Future-you is grateful right now.",
  ],
  real: [
    "Workout in the books. Easier than the dread of it, wasn\'t it?",
    "Done. You\'re not lazy — you\'re just being fed lies by other apps.",
    "Logged. Now go drink some water like a person.",
  ],
  drill_sergeant: [
    "Outstanding. Now keep that streak alive.",
    "That\'s how it\'s done. No celebration too long — back to it tomorrow.",
    "Solid work. Cooldown counts as part of it. Don\'t skip the stretch.",
  ],
}

export async function mockPostWorkoutFeedback(input: {
  workout_log: WorkoutLog
  user_profile: Profile
  week_context: { remainingDays: string[] }
}) {
  await new Promise(r => setTimeout(r, 700))

  const log = input.workout_log
  const tone = (input.user_profile.honesty_level ?? 'real') as HonestyLevel
  const intensity = log.planned_workout?.intensity ?? 'moderate'
  const intensityMult: Record<Intensity, number> = {
    gentle: 1.0, light: 1.1, moderate: 1.2, challenging: 1.3, intense: 1.5,
  }
  const completion = log.completion_percentage ?? 0
  const minutes = log.actual_duration_minutes ?? log.planned_workout?.durationMinutes ?? 0
  const showed = 20
  const completed = Math.round((completion / 100) * 50)
  const minMath = Math.round(minutes * intensityMult[intensity as Intensity])
  const total = showed + completed + minMath

  const celebration = pick(CELEBRATIONS[tone])

  let energyInsight = "Logged. Energy patterns help me plan better next week."
  if (log.actual_energy_before && log.actual_energy_after) {
    const beforeRank = ['zombie', 'low', 'medium', 'high', 'wired']
    const afterRank = ['dead', 'tired', 'good', 'energized', 'unstoppable']
    const b = beforeRank.indexOf(log.actual_energy_before)
    const a = afterRank.indexOf(log.actual_energy_after)
    if (a > b) energyInsight = `You walked in at ${log.actual_energy_before} and walked out ${log.actual_energy_after}. That\'s movement doing its thing.`
    else if (a === b) energyInsight = "Even energy in, even energy out. That\'s a clean session."
    else energyInsight = "A little tired after — that\'s normal for this intensity. Hydrate, eat, rest."
  }

  let adjustmentNote = "No changes needed. Same dial next session."
  if (log.difficulty_felt === 'too_easy') adjustmentNote = "Noted: too easy. I'll bump intensity slightly next time."
  else if (log.difficulty_felt === 'brutal' || log.difficulty_felt === 'impossible') adjustmentNote = "I\'ll dial it back next session — you went too hard for what we needed today."
  else if (log.difficulty_felt === 'just_right') adjustmentNote = "Sweet spot. Holding this dial."

  const newStreak = (input.user_profile.current_streak ?? 0) + (completion >= 50 ? 1 : 0)
  const longest = input.user_profile.longest_streak ?? 0
  const streakUpdate = newStreak > 0
    ? `🔥 ${newStreak}-day streak${newStreak > longest ? ' — new personal best!' : longest > 0 ? ` (longest: ${longest}).` : '.'}`
    : "Streak resets — that\'s fine, this is data not drama."

  const next = input.week_context?.remainingDays?.[0]
  const nextWorkoutTeaser = next
    ? `Next up: ${next}. Slightly different muscles, similar energy.`
    : "End of the week. Take the recovery seriously."

  return {
    celebration,
    energyInsight,
    adjustmentNote,
    xpEarned: total,
    xpBreakdown: `showed up: +${showed}, completed ${completion}%: +${completed}, ${minutes} min ${intensity}: +${minMath} = ${total} XP`,
    streakUpdate,
    nextWorkoutTeaser,
  }
}
