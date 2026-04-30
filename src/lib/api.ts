import { supabase } from './supabase'
import type { Profile, WeeklyPlanData, WorkoutLog } from '@/types'

async function callFunction<T>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, {
    body: body as Record<string, unknown>,
  })
  if (error) throw error
  return data as T
}

export interface GeneratePlanInput {
  user_profile: Profile
  current_energy?: string
  additional_context?: string
  week_start: string
  recent_workout_logs?: WorkoutLog[]
  recent_energy_logs?: { log_date: string; energy_level: string }[]
}

export function generatePlan(input: GeneratePlanInput) {
  return callFunction<WeeklyPlanData>('generate-plan', input)
}

export interface ReshufflePlanInput {
  plan_id: string
  skipped_day: string
  skip_reason: string
  remaining_days: string[]
  current_energy: string
  original_plan: WeeklyPlanData
  completed_so_far: string[]
}

export function reshufflePlan(input: ReshufflePlanInput) {
  return callFunction<{
    adjustedDays: WeeklyPlanData['days']
    adjustmentSummary: string
    supportiveMessage: string
    weekStillAchievable: boolean
    adjustedWeeklyGoal: string
  }>('reshuffle-plan', input)
}

export function postWorkoutFeedback(input: {
  workout_log: WorkoutLog
  user_profile: Profile
  week_context: { remainingDays: string[] }
}) {
  return callFunction<{
    celebration: string
    energyInsight: string
    adjustmentNote: string
    xpEarned: number
    xpBreakdown: string
    streakUpdate: string
    nextWorkoutTeaser: string
  }>('post-workout-feedback', input)
}
