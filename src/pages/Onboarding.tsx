import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Loader2, Sparkles } from 'lucide-react'
import OnboardingShell from '@/components/onboarding/OnboardingShell'
import OptionCard from '@/components/onboarding/OptionCard'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { generatePlan } from '@/lib/api'
import { getCurrentWeek, dayLabel, formatTime12 } from '@/lib/utils'
import type {
  FitnessGoal, ExperienceLevel, Equipment, WorkoutWindow,
  EnergyLevel, HonestyLevel, DayName, Profile,
} from '@/types'

const TOTAL = 7

interface Form {
  goal: FitnessGoal | null
  experience: ExperienceLevel | null
  equipment: Equipment[]
  injuries: string
  wakeUp: string
  sleep: string
  workStart: string
  workEnd: string
  window: WorkoutWindow | null
  days: DayName[]
  maxMinutes: number
  energy: EnergyLevel | null
  tone: HonestyLevel | null
}

const DEFAULT_FORM: Form = {
  goal: null,
  experience: null,
  equipment: ['none'],
  injuries: '',
  wakeUp: '08:00',
  sleep: '23:00',
  workStart: '09:00',
  workEnd: '18:00',
  window: null,
  days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  maxMinutes: 30,
  energy: null,
  tone: null,
}

const ALL_DAYS: DayName[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const MIN_OPTIONS = [10, 15, 20, 25, 30, 45, 60]

export default function Onboarding() {
  const navigate = useNavigate()
  const { user, refreshProfile } = useAuth()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<Form>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)

  const update = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm(f => ({ ...f, [key]: value }))

  const next = () => setStep(s => Math.min(s + 1, TOTAL + 1))
  const back = () => setStep(s => Math.max(s - 1, 1))

  const canAdvance = (() => {
    switch (step) {
      case 1: return !!form.goal
      case 2: return !!form.experience
      case 3: return form.equipment.length > 0
      case 4: return true
      case 5: return !!form.window && form.days.length > 0
      case 6: return !!form.energy
      case 7: return !!form.tone
      default: return true
    }
  })()

  async function finish() {
    if (!user) {
      toast.error('Not signed in')
      return
    }
    setSaving(true)
    try {
      const payload: Partial<Profile> = {
        fitness_goal: form.goal!,
        experience_level: form.experience!,
        equipment: form.equipment,
        injuries_limitations: form.injuries.trim() || null,
        wake_up_time: form.wakeUp,
        sleep_time: form.sleep,
        work_start: form.workStart,
        work_end: form.workEnd,
        preferred_workout_window: form.window!,
        available_days: form.days,
        max_workout_minutes: form.maxMinutes,
        default_energy: form.energy!,
        honesty_level: form.tone!,
        onboarding_completed: true,
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id)
        .select('*')
        .single()
      if (error) throw error

      await refreshProfile()

      // Generate first plan
      const week = getCurrentWeek()
      try {
        const plan = await generatePlan({
          user_profile: profile as Profile,
          current_energy: form.energy!,
          week_start: week.startISO,
        })
        const { error: planErr } = await supabase.from('weekly_plans').insert({
          user_id: user.id,
          week_start: week.startISO,
          week_end: week.endISO,
          plan_data: plan,
          original_plan_data: plan,
        })
        if (planErr) throw planErr
      } catch (genErr) {
        console.error(genErr)
        toast.error("AI is having a lazy day. You can try generating from the dashboard.")
      }

      navigate('/dashboard', { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save profile'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const titles: Record<number, { title: string; subtitle?: string }> = {
    1: { title: "What's your goal?", subtitle: 'Pick the one that hits closest.' },
    2: { title: "What's your experience?" },
    3: { title: 'What equipment do you have?', subtitle: 'Multi-select. "Nothing" is a valid answer.' },
    4: { title: 'Any injuries or limitations?', subtitle: "We'll always work around them. No exercise is worth pain." },
    5: { title: 'Your real schedule', subtitle: "The honest one. Not the aspirational one." },
    6: { title: "How's your energy usually?" },
    7: { title: 'Pick your vibe', subtitle: 'How should the AI talk to you?' },
  }

  const meta = titles[step] ?? { title: '' }

  if (step === TOTAL + 1) {
    return (
      <div className="min-h-screen grid place-items-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md card p-8 space-y-6 text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-brand grid place-items-center mx-auto">
            <Sparkles className="text-bg-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Let's build your first week</h1>
            <p className="text-text-secondary text-sm">
              This usually takes about 10 seconds.
            </p>
          </div>
          <div className="text-left text-sm space-y-2 bg-bg-elevated rounded-xl p-4">
            <Row label="Goal" value={readableGoal(form.goal)} />
            <Row label="Experience" value={readableExp(form.experience)} />
            <Row label="Equipment" value={form.equipment.join(', ')} />
            <Row label="Window" value={readableWindow(form.window)} />
            <Row label="Days" value={form.days.map(d => dayLabel(d, true)).join(' · ')} />
            <Row label="Per session" value={`${form.maxMinutes} min`} />
            <Row label="Energy" value={form.energy ?? ''} />
            <Row label="Tone" value={form.tone ?? ''} />
          </div>
          <button onClick={finish} disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {saving ? 'Generating your plan…' : 'Generate My Plan 🚀'}
          </button>
          <button onClick={() => setStep(TOTAL)} disabled={saving} className="btn-ghost text-sm">
            Go back
          </button>
        </motion.div>
      </div>
    )
  }

  return (
    <OnboardingShell
      step={step}
      total={TOTAL}
      title={meta.title}
      subtitle={meta.subtitle}
      onBack={step > 1 ? back : undefined}
      footer={
        <button onClick={next} disabled={!canAdvance} className="btn-primary w-full">
          {step === TOTAL ? 'Review' : 'Continue'}
        </button>
      }
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="space-y-2.5"
        >
          {step === 1 && <GoalStep value={form.goal} onChange={v => update('goal', v)} />}
          {step === 2 && <ExperienceStep value={form.experience} onChange={v => update('experience', v)} />}
          {step === 3 && <EquipmentStep value={form.equipment} onChange={v => update('equipment', v)} />}
          {step === 4 && (
            <InjuriesStep
              value={form.injuries}
              onChange={v => update('injuries', v)}
              onSkip={next}
            />
          )}
          {step === 5 && <ScheduleStep form={form} update={update} />}
          {step === 6 && <EnergyStep value={form.energy} onChange={v => update('energy', v)} />}
          {step === 7 && <ToneStep value={form.tone} onChange={v => update('tone', v)} />}
        </motion.div>
      </AnimatePresence>
    </OnboardingShell>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-text-muted">{label}</span>
      <span className="text-text-primary text-right truncate">{value}</span>
    </div>
  )
}

function readableGoal(g: FitnessGoal | null) {
  if (!g) return ''
  return ({
    lose_weight: 'Lose Weight',
    build_muscle: 'Build Muscle',
    stay_active: 'Stay Active',
    reduce_stress: 'Reduce Stress',
    improve_energy: 'Improve Energy',
    just_move: 'Just Move More',
  } as const)[g]
}

function readableExp(e: ExperienceLevel | null) {
  if (!e) return ''
  return ({
    total_beginner: 'Total Beginner',
    some_experience: 'Some Experience',
    regular_exerciser: 'Regular Exerciser',
    gym_rat: 'Gym Rat',
  } as const)[e]
}

function readableWindow(w: WorkoutWindow | null) {
  if (!w) return ''
  return ({
    morning_before_work: 'Before work',
    lunch_break: 'Lunch break',
    after_work: 'After work',
    evening: 'Evening',
    whenever: 'Whenever I can',
    weekends_only: 'Weekends only',
  } as const)[w]
}

// ===== STEP COMPONENTS =====

function GoalStep({ value, onChange }: { value: FitnessGoal | null; onChange: (v: FitnessGoal) => void }) {
  const opts: { v: FitnessGoal; emoji: string; title: string; sub: string }[] = [
    { v: 'build_muscle', emoji: '🏋️', title: 'Build Muscle', sub: 'Get stronger, look better, feel powerful' },
    { v: 'lose_weight', emoji: '⚖️', title: 'Lose Weight', sub: 'Sustainable fat loss, no crash diets' },
    { v: 'stay_active', emoji: '🏃', title: 'Stay Active', sub: 'Just keep moving regularly' },
    { v: 'reduce_stress', emoji: '🧘', title: 'Reduce Stress', sub: 'Unwind, decompress, breathe' },
    { v: 'improve_energy', emoji: '⚡', title: 'Improve Energy', sub: 'Stop feeling tired all the time' },
    { v: 'just_move', emoji: '🤷', title: 'Just Move More', sub: 'Honestly, anything is better than nothing' },
  ]
  return (
    <>
      {opts.map(o => (
        <OptionCard key={o.v} emoji={o.emoji} title={o.title} subtitle={o.sub}
          selected={value === o.v} onClick={() => onChange(o.v)} />
      ))}
    </>
  )
}

function ExperienceStep({ value, onChange }: { value: ExperienceLevel | null; onChange: (v: ExperienceLevel) => void }) {
  const opts: { v: ExperienceLevel; emoji: string; title: string; sub: string }[] = [
    { v: 'total_beginner', emoji: '🐣', title: 'Total Beginner', sub: 'I get winded climbing stairs' },
    { v: 'some_experience', emoji: '🚶', title: 'Some Experience', sub: "I've worked out before… in 2019" },
    { v: 'regular_exerciser', emoji: '🏋️', title: 'Regular Exerciser', sub: "I'm active but inconsistent" },
    { v: 'gym_rat', emoji: '💪', title: 'Gym Rat', sub: 'I know my way around, just need planning' },
  ]
  return (
    <>
      {opts.map(o => (
        <OptionCard key={o.v} emoji={o.emoji} title={o.title} subtitle={o.sub}
          selected={value === o.v} onClick={() => onChange(o.v)} />
      ))}
    </>
  )
}

function EquipmentStep({ value, onChange }: { value: Equipment[]; onChange: (v: Equipment[]) => void }) {
  const opts: { v: Equipment; emoji: string; title: string }[] = [
    { v: 'none', emoji: '🚫', title: 'Nothing (just my body)' },
    { v: 'dumbbells', emoji: '🏋️', title: 'Dumbbells' },
    { v: 'resistance_bands', emoji: '🟡', title: 'Resistance Bands' },
    { v: 'pull_up_bar', emoji: '🧱', title: 'Pull-up Bar' },
    { v: 'kettlebell', emoji: '☕', title: 'Kettlebell' },
    { v: 'yoga_mat', emoji: '🧘', title: 'Yoga Mat' },
    { v: 'full_gym', emoji: '🏢', title: 'Full Gym Access' },
  ]
  function toggle(v: Equipment) {
    if (v === 'none') {
      onChange(['none'])
      return
    }
    const without = value.filter(x => x !== 'none')
    const next = without.includes(v) ? without.filter(x => x !== v) : [...without, v]
    onChange(next.length === 0 ? ['none'] : next)
  }
  const noneOnly = value.length === 1 && value[0] === 'none'
  return (
    <>
      {opts.map(o => (
        <OptionCard key={o.v} emoji={o.emoji} title={o.title}
          selected={value.includes(o.v)} onClick={() => toggle(o.v)} />
      ))}
      {noneOnly && (
        <p className="text-sm text-accent-primary px-1 pt-1">
          No equipment? No problem. Your body is the gym.
        </p>
      )}
    </>
  )
}

function InjuriesStep({ value, onChange, onSkip }: { value: string; onChange: (v: string) => void; onSkip: () => void }) {
  return (
    <div className="space-y-3">
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Bad knees, lower back issues, can't do push-ups, etc."
        rows={5}
        className="input resize-none"
      />
      <button onClick={onSkip} className="btn-ghost text-sm w-full">
        Skip — nothing to mention
      </button>
    </div>
  )
}

function ScheduleStep({ form, update }: { form: Form; update: <K extends keyof Form>(k: K, v: Form[K]) => void }) {
  const windows: { v: WorkoutWindow; emoji: string; title: string }[] = [
    { v: 'morning_before_work', emoji: '🌅', title: 'Before work (but not at 5am, relax)' },
    { v: 'lunch_break', emoji: '🍱', title: 'Lunch break' },
    { v: 'after_work', emoji: '🌆', title: 'Right after work' },
    { v: 'evening', emoji: '🌙', title: 'Evening' },
    { v: 'whenever', emoji: '🤷', title: 'Whenever I can' },
    { v: 'weekends_only', emoji: '📅', title: 'Weekends only' },
  ]
  function toggleDay(d: DayName) {
    const has = form.days.includes(d)
    update('days', has ? form.days.filter(x => x !== d) : [...form.days, d])
  }
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <TimeField label="Wake up" value={form.wakeUp} onChange={v => update('wakeUp', v)} />
        <TimeField label="Bed" value={form.sleep} onChange={v => update('sleep', v)} />
        <TimeField label="Work start" value={form.workStart} onChange={v => update('workStart', v)} />
        <TimeField label="Work end" value={form.workEnd} onChange={v => update('workEnd', v)} />
      </div>

      <div>
        <div className="text-sm text-text-secondary mb-2">Best time to exercise?</div>
        <div className="space-y-2">
          {windows.map(w => (
            <OptionCard key={w.v} emoji={w.emoji} title={w.title}
              selected={form.window === w.v} onClick={() => update('window', w.v)} />
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm text-text-secondary mb-2">Realistic days?</div>
        <div className="flex flex-wrap gap-2">
          {ALL_DAYS.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => toggleDay(d)}
              className={
                'px-3 py-2 rounded-full text-sm font-medium border transition ' +
                (form.days.includes(d)
                  ? 'border-accent-primary bg-accent-primary-dim text-text-primary'
                  : 'border-border-subtle bg-bg-card text-text-secondary')
              }
            >
              {dayLabel(d, true)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm text-text-secondary mb-2">
          Max minutes per workout: <span className="text-text-primary font-mono">{form.maxMinutes}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {MIN_OPTIONS.map(m => (
            <button
              key={m}
              type="button"
              onClick={() => update('maxMinutes', m)}
              className={
                'px-3 py-2 rounded-full text-sm font-medium border transition ' +
                (form.maxMinutes === m
                  ? 'border-accent-primary bg-accent-primary-dim text-text-primary'
                  : 'border-border-subtle bg-bg-card text-text-secondary')
              }
            >
              {m}m
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <div className="text-xs text-text-muted mb-1">{label}</div>
      <input
        type="time"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="input font-mono"
      />
      <div className="text-xs text-text-muted mt-1">{formatTime12(value)}</div>
    </label>
  )
}

function EnergyStep({ value, onChange }: { value: EnergyLevel | null; onChange: (v: EnergyLevel) => void }) {
  const opts: { v: EnergyLevel; emoji: string; title: string; sub: string }[] = [
    { v: 'zombie', emoji: '🧟', title: 'Zombie', sub: "I'm running on caffeine and spite" },
    { v: 'low', emoji: '😴', title: 'Low', sub: 'Functional but not thriving' },
    { v: 'medium', emoji: '😐', title: 'Medium', sub: 'Normal human energy' },
    { v: 'high', emoji: '⚡', title: 'High', sub: "I've got energy to spare" },
    { v: 'wired', emoji: '🔥', title: 'Wired', sub: "I literally can't sit still" },
  ]
  return (
    <>
      {opts.map(o => (
        <OptionCard key={o.v} emoji={o.emoji} title={o.title} subtitle={o.sub}
          selected={value === o.v} onClick={() => onChange(o.v)} />
      ))}
    </>
  )
}

function ToneStep({ value, onChange }: { value: HonestyLevel | null; onChange: (v: HonestyLevel) => void }) {
  const opts: { v: HonestyLevel; emoji: string; title: string; sub: string }[] = [
    { v: 'gentle', emoji: '🤗', title: 'Gentle', sub: "Be nice to me, I'm fragile" },
    { v: 'real', emoji: '😏', title: 'Keep It Real', sub: "Honest but don't destroy me" },
    { v: 'drill_sergeant', emoji: '🫡', title: 'Drill Sergeant', sub: 'I need tough love (with humor)' },
  ]
  return (
    <>
      {opts.map(o => (
        <OptionCard key={o.v} emoji={o.emoji} title={o.title} subtitle={o.sub}
          selected={value === o.v} onClick={() => onChange(o.v)} />
      ))}
    </>
  )
}
