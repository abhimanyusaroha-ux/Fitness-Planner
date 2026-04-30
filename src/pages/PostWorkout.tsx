import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Loader2, Sparkles, ArrowRight } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { postWorkoutFeedback } from '@/lib/api'
import { calcXp, levelForXp } from '@/lib/xp'
import { DAYS, todayDayName } from '@/lib/utils'
import type { WorkoutLog, EnergyLevel, EnergyAfter, Mood, Difficulty, Profile } from '@/types'
import FeedbackEmojis from '@/components/ui/FeedbackEmojis'
import Confetti from '@/components/ui/Confetti'

const ENERGY_BEFORE: { value: EnergyLevel; emoji: string; label: string }[] = [
  { value: 'zombie', emoji: '🧟', label: 'zombie' },
  { value: 'low', emoji: '😴', label: 'low' },
  { value: 'medium', emoji: '😐', label: 'medium' },
  { value: 'high', emoji: '⚡', label: 'high' },
  { value: 'wired', emoji: '🔥', label: 'wired' },
]

const ENERGY_AFTER: { value: EnergyAfter; emoji: string; label: string }[] = [
  { value: 'dead', emoji: '💀', label: 'dead' },
  { value: 'tired', emoji: '😮‍💨', label: 'tired' },
  { value: 'good', emoji: '🙂', label: 'good' },
  { value: 'energized', emoji: '⚡', label: 'energized' },
  { value: 'unstoppable', emoji: '🚀', label: 'unstoppable' },
]

const DIFFICULTY: { value: Difficulty; emoji: string; label: string }[] = [
  { value: 'too_easy', emoji: '🥱', label: 'too easy' },
  { value: 'just_right', emoji: '👌', label: 'just right' },
  { value: 'tough', emoji: '😅', label: 'tough' },
  { value: 'brutal', emoji: '🥵', label: 'brutal' },
  { value: 'impossible', emoji: '☠️', label: 'impossible' },
]

const MOOD: { value: Mood; emoji: string; label: string }[] = [
  { value: 'regret', emoji: '😩', label: 'regret' },
  { value: 'meh', emoji: '😐', label: 'meh' },
  { value: 'decent', emoji: '🙂', label: 'decent' },
  { value: 'proud', emoji: '😎', label: 'proud' },
  { value: 'euphoric', emoji: '🤩', label: 'euphoric' },
]

interface AIResponse {
  celebration: string
  energyInsight: string
  adjustmentNote: string
  xpEarned: number
  xpBreakdown: string
  streakUpdate: string
  nextWorkoutTeaser: string
}

export default function PostWorkout() {
  const { dayId } = useParams<{ dayId: string }>()
  const [params] = useSearchParams()
  const logId = params.get('logId')
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()

  const [log, setLog] = useState<WorkoutLog | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [ai, setAi] = useState<AIResponse | null>(null)
  const [xpEarnedLocal, setXpEarnedLocal] = useState(0)

  const [energyBefore, setEnergyBefore] = useState<EnergyLevel | null>(null)
  const [energyAfter, setEnergyAfter] = useState<EnergyAfter | null>(null)
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [mood, setMood] = useState<Mood | null>(null)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    async function load() {
      if (!user || !logId) {
        navigate('/dashboard', { replace: true })
        return
      }
      const { data, error } = await supabase
        .from('workout_logs').select('*').eq('id', logId).maybeSingle()
      if (error || !data) {
        toast.error('Could not load workout log')
        navigate('/dashboard', { replace: true })
        return
      }
      setLog(data as WorkoutLog)
      setLoading(false)
    }
    void load()
  }, [user, logId, navigate])

  async function submitFeedback() {
    if (!log || !profile || submitting) return
    setSubmitting(true)
    try {
      // 1. Update workout log with feedback
      const { data: updated, error } = await supabase
        .from('workout_logs')
        .update({
          actual_energy_before: energyBefore,
          actual_energy_after: energyAfter,
          difficulty_felt: difficulty,
          mood_after: mood,
          notes: notes.trim() || null,
        })
        .eq('id', log.id)
        .select('*')
        .single()
      if (error) throw error

      // 2. Compute local XP / streaks immediately so the UI feels instant
      const xpResult = calcXp({
        completionPercentage: updated.completion_percentage,
        durationMinutes: updated.actual_duration_minutes ?? log.planned_workout.durationMinutes,
        intensity: log.planned_workout.intensity,
        currentStreak: profile.current_streak,
        energyBefore: energyBefore ?? undefined,
        energyAfter: energyAfter ?? undefined,
      })

      const newStreak = streakAfter(profile, log)
      const newXp = profile.xp + xpResult.total
      const lvl = levelForXp(newXp)
      const totalCompleted = profile.total_workouts_completed + (updated.status === 'completed' ? 1 : 0)
      const totalMinutes = profile.total_minutes_exercised + (updated.actual_duration_minutes ?? 0)

      const profileUpdate: Partial<Profile> = {
        xp: newXp,
        level: lvl.level,
        current_streak: newStreak,
        longest_streak: Math.max(profile.longest_streak, newStreak),
        total_workouts_completed: totalCompleted,
        total_minutes_exercised: totalMinutes,
      }
      const { error: pErr } = await supabase
        .from('profiles').update(profileUpdate).eq('id', profile.id)
      if (pErr) console.error(pErr)
      await refreshProfile()
      setXpEarnedLocal(xpResult.total)
      setSubmitted(true)

      // 3. Fetch AI message (non-blocking — show local results either way)
      setAiLoading(true)
      try {
        const remaining = remainingDays(log)
        const resp = await postWorkoutFeedback({
          workout_log: updated as WorkoutLog,
          user_profile: { ...profile, ...profileUpdate } as Profile,
          week_context: { remainingDays: remaining },
        })
        setAi(resp)
      } catch (err) {
        console.error(err)
      } finally {
        setAiLoading(false)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save feedback'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || !log) {
    return (
      <div className="min-h-screen grid place-items-center text-text-muted">
        <Loader2 className="animate-spin" />
      </div>
    )
  }

  const completionLabel =
    log.completion_percentage >= 100 ? 'Workout Complete! 🎉'
    : log.completion_percentage >= 50 ? 'Solid Effort 💪'
    : 'You Showed Up ✨'

  return (
    <div className="min-h-screen pb-24">
      {submitted && <Confetti />}

      <header className="px-6 pt-8 pb-4 max-w-xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-2"
        >
          <div className="text-5xl">{log.completion_percentage >= 50 ? '🎉' : '✨'}</div>
          <h1 className="text-2xl font-bold">{completionLabel}</h1>
          <div className="text-text-secondary text-sm">
            {log.planned_workout.title} · {log.actual_duration_minutes ?? '?'}m · {log.completion_percentage}% complete
          </div>
        </motion.div>
      </header>

      <main className="max-w-xl mx-auto px-6 space-y-5">
        {!submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="card p-5 space-y-5"
          >
            <FeedbackEmojis
              question="Energy before workout?"
              options={ENERGY_BEFORE}
              value={energyBefore}
              onChange={setEnergyBefore}
            />
            <FeedbackEmojis
              question="Energy after?"
              options={ENERGY_AFTER}
              value={energyAfter}
              onChange={setEnergyAfter}
            />
            <FeedbackEmojis
              question="How'd that feel?"
              options={DIFFICULTY}
              value={difficulty}
              onChange={setDifficulty}
            />
            <FeedbackEmojis
              question="Mood right now?"
              options={MOOD}
              value={mood}
              onChange={setMood}
            />
            <div>
              <div className="text-sm text-text-secondary mb-2">Notes (optional)</div>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="did this on the couch, replaced squats with chair squats, etc."
                className="input resize-none text-sm"
              />
            </div>
            <button
              onClick={submitFeedback}
              disabled={submitting}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              Save & see results
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-ghost text-sm w-full"
            >
              Skip feedback
            </button>
          </motion.div>
        ) : (
          <>
            {/* XP card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
              className="card p-5 text-center"
            >
              <div className="text-xs uppercase tracking-wide text-text-muted">XP earned</div>
              <motion.div
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-4xl font-bold bg-gradient-brand bg-clip-text text-transparent mt-1"
              >
                +{xpEarnedLocal}
              </motion.div>
              {ai?.xpBreakdown && (
                <div className="text-xs text-text-muted mt-2 font-mono">{ai.xpBreakdown}</div>
              )}
            </motion.div>

            {/* AI response */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-accent-primary">
                <Sparkles size={12} /> Coach
              </div>
              {aiLoading ? (
                <div className="flex items-center gap-2 text-text-muted text-sm">
                  <Loader2 size={14} className="animate-spin" />
                  Thinking…
                </div>
              ) : ai ? (
                <>
                  <p className="text-base font-semibold">{ai.celebration}</p>
                  {ai.energyInsight && (
                    <Field label="Energy" body={ai.energyInsight} />
                  )}
                  {ai.streakUpdate && (
                    <Field label="Streak" body={ai.streakUpdate} />
                  )}
                  {ai.adjustmentNote && (
                    <Field label="Going forward" body={ai.adjustmentNote} />
                  )}
                  {ai.nextWorkoutTeaser && (
                    <Field label="Tomorrow" body={ai.nextWorkoutTeaser} />
                  )}
                </>
              ) : (
                <p className="text-text-secondary text-sm">
                  Coach is taking a recovery day. Your workout is logged either way.
                </p>
              )}
            </motion.div>

            <div className="flex gap-2">
              <Link to="/dashboard" className="btn-primary flex-1 inline-flex items-center justify-center gap-2">
                Back to Plan <ArrowRight size={14} />
              </Link>
            </div>
          </>
        )}
        <div className="text-center text-xs text-text-muted">day: {dayId}</div>
      </main>
    </div>
  )
}

function Field({ label, body }: { label: string; body: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-text-muted mb-1">{label}</div>
      <div className="text-sm text-text-secondary">{body}</div>
    </div>
  )
}

function streakAfter(profile: Profile, log: WorkoutLog): number {
  // Rough heuristic: if today's workout was at least partial, +1 to streak.
  const today = todayDayName()
  if (log.day_of_week !== today) return profile.current_streak
  if (log.completion_percentage >= 50) return profile.current_streak + 1
  return profile.current_streak
}

function remainingDays(log: WorkoutLog): string[] {
  const idx = DAYS.indexOf(log.day_of_week)
  return DAYS.slice(idx + 1)
}
