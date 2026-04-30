import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { ArrowLeft, Loader2, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { getCurrentWeek, DAYS } from '@/lib/utils'
import type { DayName, Exercise, PlanDay, WeeklyPlan } from '@/types'
import ExerciseItem from '@/components/workout/ExerciseItem'
import RestTimer from '@/components/workout/RestTimer'

interface FlatExercise {
  id: string
  block: 'warmup' | 'main' | 'cooldown'
  ex: Exercise
}

function flatten(day: PlanDay): FlatExercise[] {
  const out: FlatExercise[] = []
  day.warmUp?.exercises.forEach((e, i) =>
    out.push({ id: `w${i}`, block: 'warmup', ex: { name: e.name, duration: e.duration, notes: e.notes } })
  )
  day.mainWorkout?.exercises.forEach((e, i) =>
    out.push({ id: `m${i}`, block: 'main', ex: e })
  )
  day.coolDown?.exercises.forEach((e, i) =>
    out.push({ id: `c${i}`, block: 'cooldown', ex: { name: e.name, duration: e.duration, notes: e.notes } })
  )
  return out
}

function fmtClock(secondsTotal: number) {
  const m = Math.floor(secondsTotal / 60)
  const s = secondsTotal % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function Workout() {
  const { dayId } = useParams<{ dayId: DayName }>()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [plan, setPlan] = useState<WeeklyPlan | null>(null)
  const [planDay, setPlanDay] = useState<PlanDay | null>(null)
  const [loading, setLoading] = useState(true)
  const [exiting, setExiting] = useState(false)
  const [confirmingExit, setConfirmingExit] = useState<null | 'exit' | 'partial' | 'bail'>(null)

  // Live workout state
  const [activeIdx, setActiveIdx] = useState(0)
  const [setsByEx, setSetsByEx] = useState<Record<string, number>>({})
  const [doneByEx, setDoneByEx] = useState<Record<string, boolean>>({})
  const [restingFor, setRestingFor] = useState<string | null>(null)
  const startedAt = useRef(Date.now())
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    async function load() {
      if (!user || !dayId) return
      const week = getCurrentWeek()
      const { data, error } = await supabase
        .from('weekly_plans')
        .select('*')
        .eq('user_id', user.id)
        .eq('week_start', week.startISO)
        .maybeSingle()
      if (error || !data) {
        toast.error('No plan for this week')
        navigate('/dashboard', { replace: true })
        return
      }
      const found = (data as WeeklyPlan).plan_data.days.find(d => d.day === dayId)
      if (!found) {
        toast.error("Couldn't find that day's workout")
        navigate('/dashboard', { replace: true })
        return
      }
      if (found.type === 'rest') {
        toast('That\'s a rest day. Recover proudly.')
        navigate('/dashboard', { replace: true })
        return
      }
      setPlan(data as WeeklyPlan)
      setPlanDay(found)
      setLoading(false)
    }
    void load()
  }, [user, dayId, navigate])

  const flat = useMemo<FlatExercise[]>(() => (planDay ? flatten(planDay) : []), [planDay])
  const totalUnits = flat.length || 1
  const completedCount = flat.filter(f => doneByEx[f.id]).length
  const completionPct = Math.round((completedCount / totalUnits) * 100)

  const advanceToNext = useCallback(() => {
    setActiveIdx(i => Math.min(i + 1, flat.length))
  }, [flat.length])

  const handleSetDone = useCallback((exId: string, totalSets: number, restSec?: number) => {
    setSetsByEx(prev => {
      const next = { ...prev, [exId]: (prev[exId] ?? 0) + 1 }
      if (next[exId] >= totalSets) {
        setDoneByEx(d => ({ ...d, [exId]: true }))
        // brief rest then advance
        if (restSec && restSec > 0) {
          setRestingFor(exId)
        } else {
          advanceToNext()
        }
      } else if (restSec && restSec > 0) {
        setRestingFor(exId)
      }
      return next
    })
  }, [advanceToNext])

  const handleSingleDone = useCallback((exId: string) => {
    setDoneByEx(d => ({ ...d, [exId]: true }))
    advanceToNext()
  }, [advanceToNext])

  const handleRestEnd = useCallback(() => {
    setRestingFor(null)
    setDoneByEx(prev => {
      // If sets fully complete, advance
      const exId = restingFor
      if (exId && prev[exId]) advanceToNext()
      return prev
    })
  }, [advanceToNext, restingFor])

  async function finishWorkout(kind: 'completed' | 'partial' | 'bail') {
    if (!user || !plan || !planDay || exiting) return
    setExiting(true)
    try {
      const dayIdx = DAYS.indexOf(planDay.day)
      const week = getCurrentWeek()
      const scheduledDate = new Date(week.start)
      scheduledDate.setDate(scheduledDate.getDate() + dayIdx)

      const status = kind === 'completed' ? 'completed' : 'partial'
      const minutes = Math.max(1, Math.round(elapsed / 60))

      const { data: log, error } = await supabase
        .from('workout_logs')
        .insert({
          user_id: user.id,
          plan_id: plan.id,
          day_of_week: planDay.day,
          scheduled_date: scheduledDate.toISOString().slice(0, 10),
          planned_workout: planDay,
          status,
          completion_percentage: completionPct,
          actual_duration_minutes: minutes,
          completed_at: new Date().toISOString(),
        })
        .select('*')
        .single()

      if (error) throw error
      navigate(`/workout/${planDay.day}/done?logId=${log.id}`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save'
      toast.error(msg)
      setExiting(false)
    }
  }

  if (loading || !planDay) {
    return (
      <div className="min-h-screen grid place-items-center text-text-muted">
        <Loader2 className="animate-spin" />
      </div>
    )
  }

  const canFinish = completedCount >= Math.ceil(totalUnits * 0.5)

  return (
    <div className="min-h-screen pb-32">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-bg-primary/80 backdrop-blur border-b border-border-subtle">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setConfirmingExit('exit')}
            className="btn-ghost p-2"
            aria-label="Exit"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-text-muted">{planDay.day} · {planDay.durationMinutes}m planned</div>
            <div className="font-bold truncate">{planDay.title}</div>
          </div>
          <div className="font-mono text-lg tabular-nums">{fmtClock(elapsed)}</div>
        </div>
        <div className="h-1 bg-bg-elevated">
          <div
            className="h-full bg-gradient-brand transition-[width] duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {/* Block headers + exercises */}
        {(['warmup', 'main', 'cooldown'] as const).map(block => {
          const items = flat.filter(f => f.block === block)
          if (items.length === 0) return null
          const blockLabel = block === 'warmup' ? 'Warm-up' : block === 'main' ? 'Main workout' : 'Cool-down'
          return (
            <div key={block} className="space-y-2">
              <div className="text-xs uppercase tracking-wide text-text-muted font-semibold mt-3 px-1">
                {blockLabel}
              </div>
              {items.map(item => {
                const flatIdx = flat.findIndex(f => f.id === item.id)
                const totalSets = item.ex.sets ?? 1
                const setsDone = setsByEx[item.id] ?? 0
                return (
                  <ExerciseItem
                    key={item.id}
                    exercise={item.ex}
                    active={flatIdx === activeIdx}
                    done={!!doneByEx[item.id]}
                    setsCompleted={setsDone}
                    onCompleteSet={() => handleSetDone(item.id, totalSets, item.ex.restSeconds)}
                    onMarkDone={() => handleSingleDone(item.id)}
                    showRest={restingFor === item.id}
                    restNode={
                      restingFor === item.id && item.ex.restSeconds ? (
                        <RestTimer
                          seconds={item.ex.restSeconds}
                          onComplete={handleRestEnd}
                          onSkip={handleRestEnd}
                        />
                      ) : null
                    }
                  />
                )
              })}
            </div>
          )
        })}
      </main>

      {/* Bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 bg-bg-primary/90 backdrop-blur border-t border-border-subtle">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-2">
          <button
            onClick={() => setConfirmingExit('bail')}
            className="btn-ghost text-xs"
          >
            Bail out
          </button>
          <div className="flex-1" />
          {!canFinish && (
            <button
              onClick={() => setConfirmingExit('partial')}
              className="btn-outline text-sm"
            >
              I'm done (partial)
            </button>
          )}
          {canFinish && (
            <button
              onClick={() => finishWorkout('completed')}
              disabled={exiting}
              className="btn-primary flex items-center gap-2"
            >
              {exiting && <Loader2 size={14} className="animate-spin" />}
              Finish workout
            </button>
          )}
        </div>
      </div>

      {/* Exit confirmation */}
      {confirmingExit && (
        <ConfirmExit
          kind={confirmingExit}
          onCancel={() => setConfirmingExit(null)}
          onConfirm={() => {
            const k = confirmingExit
            setConfirmingExit(null)
            if (k === 'exit') navigate('/dashboard')
            else if (k === 'partial') void finishWorkout('partial')
            else void finishWorkout('bail')
          }}
        />
      )}
    </div>
  )
}

function ConfirmExit({
  kind, onCancel, onConfirm,
}: { kind: 'exit' | 'partial' | 'bail'; onCancel: () => void; onConfirm: () => void }) {
  const copy = {
    exit: {
      title: 'Heading out?',
      body: "Your progress so far isn't saved. Sure you want to leave?",
      confirm: 'Yeah, leave',
    },
    partial: {
      title: 'Wrap up here?',
      body: "You'll get partial credit. Half a workout still beats no workout.",
      confirm: 'Save & wrap up',
    },
    bail: {
      title: 'Bail out?',
      body: "All good. Showing up still counts. We'll log this so the AI can adjust.",
      confirm: 'Bail',
    },
  }[kind]

  return (
    <>
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" onClick={onCancel} />
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-2rem)] max-w-sm card p-6 space-y-4"
      >
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-bold">{copy.title}</h3>
          <button onClick={onCancel} className="btn-ghost p-1.5"><X size={16} /></button>
        </div>
        <p className="text-sm text-text-secondary">{copy.body}</p>
        <div className="flex gap-2">
          <button onClick={onCancel} className="btn-outline flex-1">Cancel</button>
          <button onClick={onConfirm} className="btn-primary flex-1">{copy.confirm}</button>
        </div>
      </motion.div>
    </>
  )
}

