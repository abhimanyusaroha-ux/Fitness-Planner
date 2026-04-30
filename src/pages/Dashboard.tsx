import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Loader2, RefreshCw, Sparkles, LogOut } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { generatePlan } from '@/lib/api'
import { getCurrentWeek, todayDayName } from '@/lib/utils'
import { levelForXp } from '@/lib/xp'
import type { WeeklyPlan, WorkoutLog } from '@/types'
import WeekStrip from '@/components/dashboard/WeekStrip'
import DayCard from '@/components/dashboard/DayCard'
import StreakCounter from '@/components/ui/StreakCounter'
import XPBar from '@/components/ui/XPBar'
import ProgressRing from '@/components/ui/ProgressRing'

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

  const lvl = profile ? levelForXp(profile.xp) : { level: 1, current: 0, nextNeeded: 100 }
  const completed = logs.filter(l => l.status === 'completed').length
  const totalWorkouts = plan?.plan_data.days.filter(d => d.type !== 'rest').length ?? 0
  const completionPct = totalWorkouts > 0 ? Math.round((completed / totalWorkouts) * 100) : 0
  const today = todayDayName()

  return (
    <div className="min-h-screen pb-24">
      {/* header */}
      <header className="px-6 pt-6 pb-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand grid place-items-center text-bg-primary font-bold">L</div>
          <span className="font-semibold">Lazy Fitness</span>
        </Link>
        <div className="flex items-center gap-2">
          <button onClick={signOut} className="btn-ghost text-sm flex items-center gap-1.5" aria-label="Sign out">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>

      <main className="px-6 max-w-2xl mx-auto space-y-5">
        {/* Top header */}
        <div className="card p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-mono text-text-muted uppercase tracking-wide">{week.label}</div>
              <h1 className="text-xl font-bold mt-1">
                Hey{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}.
              </h1>
              {plan && (
                <p className="text-sm text-text-secondary italic mt-1.5">
                  "{plan.plan_data.weeklyPhilosophy}"
                </p>
              )}
            </div>
            {plan && (
              <ProgressRing value={completionPct} label={`${completed}/${totalWorkouts}`} />
            )}
          </div>

          {profile && (
            <div className="mt-4 flex items-center justify-between gap-4">
              <StreakCounter count={profile.current_streak} />
              <div className="flex-1 max-w-[180px]">
                <XPBar current={lvl.current} max={lvl.nextNeeded} level={lvl.level} />
              </div>
            </div>
          )}

          {plan && (
            <div className="mt-4 pt-4 border-t border-border-subtle">
              <div className="text-xs text-text-muted uppercase tracking-wide mb-1">This week's goal</div>
              <div className="text-sm">{plan.plan_data.weeklyGoal}</div>
            </div>
          )}
        </div>

        {/* Loading / empty / generating states */}
        {loading && (
          <div className="card p-8 grid place-items-center text-text-muted">
            <Loader2 className="animate-spin" />
          </div>
        )}

        {!loading && !plan && !generating && (
          <div className="card p-8 text-center space-y-4">
            <div className="text-3xl">🛋️</div>
            <h2 className="text-lg font-bold">No plan for this week yet</h2>
            <p className="text-text-secondary text-sm">
              Tap the button. AI will build something realistic in about 10 seconds.
            </p>
            <button onClick={handleGenerate} className="btn-primary inline-flex items-center gap-2">
              <Sparkles size={16} /> Generate this week's plan
            </button>
          </div>
        )}

        {generating && (
          <div className="card p-8 text-center space-y-3">
            <Loader2 className="animate-spin mx-auto text-accent-primary" />
            <motion.div
              key={loadingMsg}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-text-secondary text-sm"
            >
              {LOADING_MESSAGES[loadingMsg]}
            </motion.div>
          </div>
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
    </div>
  )
}
