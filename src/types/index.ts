export type FitnessGoal =
  | 'lose_weight'
  | 'build_muscle'
  | 'stay_active'
  | 'reduce_stress'
  | 'improve_energy'
  | 'just_move'

export type ExperienceLevel =
  | 'total_beginner'
  | 'some_experience'
  | 'regular_exerciser'
  | 'gym_rat'

export type Equipment =
  | 'none'
  | 'dumbbells'
  | 'resistance_bands'
  | 'pull_up_bar'
  | 'full_gym'
  | 'yoga_mat'
  | 'kettlebell'

export type WorkoutWindow =
  | 'morning_before_work'
  | 'lunch_break'
  | 'after_work'
  | 'evening'
  | 'whenever'
  | 'weekends_only'

export type EnergyLevel = 'zombie' | 'low' | 'medium' | 'high' | 'wired'
export type EnergyAfter = 'dead' | 'tired' | 'good' | 'energized' | 'unstoppable'
export type Mood = 'regret' | 'meh' | 'decent' | 'proud' | 'euphoric'
export type Difficulty = 'too_easy' | 'just_right' | 'tough' | 'brutal' | 'impossible'
export type SleepQuality = 'terrible' | 'poor' | 'okay' | 'good' | 'amazing'
export type StressLevel = 'zen' | 'low' | 'moderate' | 'high' | 'maxed_out'
export type HonestyLevel = 'gentle' | 'real' | 'drill_sergeant'
export type WorkoutStatus = 'pending' | 'completed' | 'skipped' | 'partial' | 'swapped'
export type DayType = 'workout' | 'rest' | 'active_recovery' | 'flex'
export type Intensity = 'gentle' | 'light' | 'moderate' | 'challenging' | 'intense'

export type DayName =
  | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  fitness_goal: FitnessGoal | null
  experience_level: ExperienceLevel | null
  equipment: Equipment[]
  injuries_limitations: string | null
  wake_up_time: string
  sleep_time: string
  work_start: string
  work_end: string
  preferred_workout_window: WorkoutWindow | null
  available_days: DayName[]
  max_workout_minutes: number
  default_energy: EnergyLevel
  honesty_level: HonestyLevel
  current_streak: number
  longest_streak: number
  total_workouts_completed: number
  total_minutes_exercised: number
  xp: number
  level: number
  plan: 'free' | 'pro'
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export interface Exercise {
  name: string
  sets?: number
  reps?: string
  duration?: string
  restSeconds?: number
  notes?: string
  alternatives?: string[]
  muscleGroups?: string[]
  difficultyScale?: {
    easier: string
    harder: string
  }
}

export interface WarmCoolBlock {
  durationMinutes: number
  exercises: { name: string; duration: string; notes?: string }[]
}

export interface MainWorkoutBlock {
  format: 'circuit' | 'straight_sets' | 'amrap' | 'emom' | 'follow_along' | 'freeform'
  rounds?: number
  exercises: Exercise[]
}

export interface PlanDay {
  day: DayName
  date: string
  type: DayType
  title: string
  durationMinutes: number
  intensity: Intensity
  energyRequired: EnergyLevel
  motivationalNote: string
  warmUp?: WarmCoolBlock
  mainWorkout?: MainWorkoutBlock
  coolDown?: WarmCoolBlock
  ifYourEnergyDrops?: string
  equipmentNeeded: Equipment[]
}

export interface WeeklyPlanData {
  weeklyPhilosophy: string
  weeklyGoal: string
  totalPlannedMinutes: number
  days: PlanDay[]
  weekendBonus?: string
  skipStrategy?: string
}

export interface WeeklyPlan {
  id: string
  user_id: string
  week_start: string
  week_end: string
  plan_data: WeeklyPlanData
  original_plan_data: WeeklyPlanData | null
  times_adjusted: number
  adjustment_log: { date: string; reason: string; what_changed: string }[]
  status: 'active' | 'completed' | 'archived'
  created_at: string
}

export interface WorkoutLog {
  id: string
  user_id: string
  plan_id: string | null
  day_of_week: DayName
  scheduled_date: string
  planned_workout: PlanDay
  status: WorkoutStatus
  completion_percentage: number
  actual_energy_before: EnergyLevel | null
  actual_energy_after: EnergyAfter | null
  mood_after: Mood | null
  difficulty_felt: Difficulty | null
  actual_duration_minutes: number | null
  notes: string | null
  skip_reason: string | null
  completed_at: string | null
  created_at: string
}

export interface EnergyLog {
  id: string
  user_id: string
  log_date: string
  energy_level: EnergyLevel
  sleep_quality: SleepQuality | null
  stress_level: StressLevel | null
  notes: string | null
  created_at: string
}

export interface Achievement {
  id: string
  user_id: string
  achievement_key: string
  unlocked_at: string
}
