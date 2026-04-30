import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Loader2, RefreshCw, Sparkles, LogOut, Target } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { generatePlan, reshufflePlan } from '@/lib/api'
import { getCurrentWeek, todayDayName, DAYS } from '@/lib/utils'
import { levelForXp } from '@/lib/xp'
import type { WeeklyPlan, WorkoutLog, PlanDay, DayName } from '@/types'
import WeekStrip from '@/components/dashboard/WeekStrip'
import DayCard from '@/components/dashboard/DayCard'
import StreakCounter from '@/components/ui/StreakCounter'
import XPBar from '@/components/ui/XPBar'
import ProgressRing from '@/components/ui/ProgressRing'
import SkipModal from '@/components/ui/SkipModal'
import { Heart } from 'lucide-react'

const LOADING_MESSAGES = [
  'Calibrating your laziness threshold…',
  'Finding exercises that don\'t require waking up early…',
  'Negotiating with your couch…',
  'Almost there — picking workout names that won\'t sound like a CrossFit class…',
]

export default function Dashboard() {
  const { user, profile, signOut } = useAuth()
  const [plan, setPlan] = useState<WeeklyPlan | null>(null)
  const [logs, setLogs] = useState<WorkoutLog[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState(0)
  const week = getCurrentWeek()
  const [skipTarget, setSkipTarget] = useState<PlanDay | null>(null)
  const [reshuffling, setReshuffling] = useState(false)

  const loadPlan = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('weekly_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('week_start', week.startISO)
      .maybeSingle()
    if (error) {
      console.error(error)
      toast.error('Could not load plan')
    }
    setPlan(data as WeeklyPlan | null)
    if (data) {
      const { data: logRows } = await supabase
        .from('workout_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('plan_id', (data as WeeklyPlan).id)
      setLogs((logRows ?? []) as WorkoutLog[])
    }
    setLoading(false)
  }, [user, week.startISO])

  useEffect(() => { void loadPlan() }, [loadPlan])

  useEffect(() => {
    if (!generating) return
    const t = setInterval(() => setLoadingMsg(m => (m + 1) % LOADING_MESSAGES.length), 2500)
    return () => clearInterval(t)
  }, [generating])

  async function handleGenerate() {
    if (!user || !profile) return
    setGenerating(true)
    setLoadingMsg(0)
    try {
      const newPlan = await generatePlan({
        user_profile: profile,
        current_energy: profile.default_energy,
        week_start: week.startISO,
      })
      const { data, error } = await supabase
        .from('weekly_plans')
        .upsert({
          user_id: user.id,
          week_start: week.startISO,
          week_end: week.endISO,
          plan_data: newPlan,
          original_plan_data: newPlan,
        }, { onConflict: 'user_id,week_start' })
        .select('*')
        .single()
      if (error) throw error
      setPlan(data as WeeklyPlan)
      toast.success('Fresh plan, hot off the AI.')
    } catch (err) {
      console.error(err)
      toast.error("AI is having a lazy day too. Tap to retry.")
    } finally {
      setGenerating(false)
    }
  }

  async function handleSkip(day: PlanDay, reason: string) {
    if (!user || !plan || !profile) return
    setReshuffling(true)
    try {
      const today = todayDayName()
      const todayIdx = DAYS.indexOf(today)
      const remaining = DAYS.slice(todayIdx + 1).filter(d => d !== day.day) as DayName[]
      const completedSoFar = logs.filter(l => l.status === 'completed').map(l => l.day_of_week)

      // 1. Log the skip
      const dayIdx = DAYS.indexOf(day.day)
      const scheduled = new Date(week.start)
      scheduled.setDate(scheduled.getDate() + dayIdx)
      const { error: logErr } = await supabase.from('workout_logs').insert({
        user_id: user.id,
        plan_id: plan.id,
        day_of_week: day.day,
        scheduled_date: scheduled.toISOString().slice(0, 10),
        planned_workout: day,
        status: 'skipped',
        completion_percentage: 0,
        skip_reason: reason,
      })
      if (logErr) console.error(logErr)

      // 2. Ask the AI to reshuffle (if there are remaining days)
      let resultMessage = "Skipped. No guilt."
      if (remaining.length > 0) {
        try {
          const result = await reshufflePlan({
            plan_id: plan.id,
            skipped_day: day.day,
            skip_reason: reason,
            remaining_days: remaining,
            current_energy: profile.default_energy,
            original_plan: plan.plan_data,
            completed_so_far: completedSoFar,
          })

          // Merge adjusted days back into plan_data
          const mergedDays = plan.plan_data.days.map(d => {
            const adj = result.adjustedDays.find((a: PlanDay) => a.day === d.day)
            return adj ?? d
          })
          const newPlanData = {
            ...plan.plan_data,
            days: mergedDays,
            weeklyGoal: result.adjustedWeeklyGoal || plan.plan_data.weeklyGoal,
          }
          const newAdjustmentLog = [
            ...(plan.adjustment_log ?? []),
            {
              date: new Date().toISOString(),
              reason,
              what_changed: result.adjustmentSummary,
            },
          ]
          const { error: planErr } = await supabase
            .from('weekly_plans')
            .update({
              plan_data: newPlanData,
              times_adjusted: (plan.times_adjusted ?? 0) + 1,
              adjustment_log: newAdjustmentLog,
            })
            .eq('id', plan.id)
          if (planErr) console.error(planErr)
          resultMessage = result.supportiveMessage || result.adjustmentSummary
        } catch (err) {
          console.error('[reshuffle] failed', err)
        }
      }

      toast.success(resultMessage)
      await loadPlan()
      setSkipTarget(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not skip'
      toast.error(msg)
    } finally {
      setReshuffling(false)
    }
  }

  const lvl = profile ? levelForXp(profile.xp) : { level: 1, current: 0, nextNeeded: 100 }
  const completed = logs.filter(l => l.status === 'completed').length
  const totalWorkouts = plan?.plan_data.days.filter(d => d.type !== 'rest').length ?? 0
  const completionPct = totalWorkouts > 0 ? Math.round((completed / totalWorkouts) * 100) : 0
  const today = todayDayName()

  return (
    <div className="min-h-screen pb-24 relative">
      {/* Background blobs */}
      <div className="blob bg-accent-primary/15 w-[500px] h-[500px] -top-40 -left-20 float-slow pointer-events-none" />
      <div className="blob bg-accent-blue/10 w-[600px] h-[600px] top-[60vh] -right-40 float-slow pointer-events-none" style={{ animationDelay: '6s' }} />

      {/* Top nav */}
      <header className="relative px-6 pt-6 pb-4 flex items-center justify-between max-w-3xl mx-auto z-10">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-brand grid place-items-center text-bg-primary font-bold shadow-lg shadow-accent-primary/30 group-hover:scale-110 transition">L</div>
          <span className="font-bold tracking-tight">Lazy Fitness</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link to="/check-in" className="btn-ghost text-sm flex items-center gap-1.5">
            <Heart size={14} /> Check in
          </Link>
          <button onClick={signOut} className="btn-ghost text-sm flex items-center gap-1.5" aria-label="Sign out">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>

      <main className="relative px-6 max-w-3xl mx-auto space-y-5 z-10">
        {/* Hero header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="card p-6 sm:p-7 relative overflow-hidden"
        >
          <div className="absolute -top-32 -right-32 w-72 h-72 bg-accent-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-mono text-text-muted uppercase tracking-wider">{week.label}</div>
              <h1 className="text-3xl sm:text-4xl font-bold mt-2 tracking-tight">
                Hey{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}.
              </h1>
              {plan && (
                <p className="text-text-secondary italic mt-2 leading-relaxed text-balance">
                  "{plan.plan_data.weeklyPhilosophy}"
                </p>
              )}
            </div>
            {plan && (
              <ProgressRing value={completionPct} label={`${completed}/${totalWorkouts}`} size={92} />
            )}
          </div>

          {profile && (
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-bg-elevated/50 border border-border-subtle p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">Streak</div>
                <StreakCounter count={profile.current_streak} />
              </div>
              <div className="rounded-xl bg-bg-elevated/50 border border-border-subtle p-3">
                <XPBar current={lvl.current} max={lvl.nextNeeded} level={lvl.level} />
              </div>
            </div>
          )}

          {plan && (
            <div className="mt-5 pt-5 border-t border-border-subtle relative">
              <div className="text-[10px] font-semibold text-accent-primary uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Target size={11} /> This week's goal
              </div>
              <div className="text-sm">{plan.plan_data.weeklyGoal}</div>
            </div>
          )}
        </motion.div>

        {/* Loading / empty / generating states */}
        {loading && (
          <div className="card p-8 grid place-items-center text-text-muted">
            <Loader2 className="animate-spin" />
          </div>
        )}

        {!loading && !plan && !generating && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="card p-10 text-center space-y-5"
          >
            <div className="text-6xl">🛋️</div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">No plan for this week yet</h2>
              <p className="text-text-secondary text-sm max-w-md mx-auto">
                Tap the button. The AI will build something realistic in a few seconds.
              </p>
            </div>
            <button onClick={handleGenerate} className="btn-primary inline-flex items-center gap-2 text-base px-6 py-3.5">
              <Sparkles size={16} /> Generate this week's plan
            </button>
          </motion.div>
        )}

        {generating && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="card p-10 text-center space-y-4"
          >
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 bg-gradient-brand opacity-30 blur-xl rounded-full animate-pulse-soft" />
              <Loader2 className="animate-spin text-accent-primary w-16 h-16 relative" />
            </div>
            <motion.div
              key={loadingMsg}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-text-secondary"
            >
              {LOADING_MESSAGES[loadingMsg]}
            </motion.div>
          </motion.div>
        )}

        {plan && !generating && (
          <>
            <WeekStrip days={plan.plan_data.days} logs={logs} />

            <div className="space-y-3">
              {plan.plan_data.days.map((d, i) => (
                <DayCard
                  key={d.day}
                  day={d}
                  log={logs.find(l => l.day_of_week === d.day)}
                  isToday={d.day === today}
                  index={i}
                  onSkip={d.type !== 'rest' ? () => setSkipTarget(d) : undefined}
                />
              ))}
            </div>

            {plan.plan_data.weekendBonus && (
              <div className="card p-4 border-accent-yellow/30">
                <div className="text-xs uppercase tracking-wide text-accent-yellow font-semibold mb-1">
                  Weekend bonus
                </div>
                <div className="text-sm text-text-secondary">{plan.plan_data.weekendBonus}</div>
              </div>
            )}

            <div className="flex justify-center pt-2">
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="btn-ghost text-sm flex items-center gap-2"
              >
                <RefreshCw size={14} /> Regenerate this week
              </button>
            </div>
          </>
        )}
      </main>

      <SkipModal
        open={!!skipTarget}
        dayTitle={skipTarget?.title ?? ''}
        onClose={() => !reshuffling && setSkipTarget(null)}
        onSkip={async (reason) => {
          if (skipTarget) await handleSkip(skipTarget, reason)
        }}
      />
    </div>
  )
}
