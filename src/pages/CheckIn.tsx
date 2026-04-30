import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { EnergyLevel, SleepQuality, StressLevel } from '@/types'
import FeedbackEmojis from '@/components/ui/FeedbackEmojis'

const ENERGY: { value: EnergyLevel; emoji: string; label: string }[] = [
  { value: 'zombie', emoji: '🧟', label: 'zombie' },
  { value: 'low', emoji: '😴', label: 'low' },
  { value: 'medium', emoji: '😐', label: 'medium' },
  { value: 'high', emoji: '⚡', label: 'high' },
  { value: 'wired', emoji: '🔥', label: 'wired' },
]

const SLEEP: { value: SleepQuality; emoji: string; label: string }[] = [
  { value: 'terrible', emoji: '🥴', label: 'terrible' },
  { value: 'poor', emoji: '😵', label: 'poor' },
  { value: 'okay', emoji: '😐', label: 'okay' },
  { value: 'good', emoji: '😌', label: 'good' },
  { value: 'amazing', emoji: '🌟', label: 'amazing' },
]

const STRESS: { value: StressLevel; emoji: string; label: string }[] = [
  { value: 'zen', emoji: '🧘', label: 'zen' },
  { value: 'low', emoji: '🙂', label: 'low' },
  { value: 'moderate', emoji: '😐', label: 'moderate' },
  { value: 'high', emoji: '😰', label: 'high' },
  { value: 'maxed_out', emoji: '🤯', label: 'maxed' },
]

export default function CheckIn() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [energy, setEnergy] = useState<EnergyLevel | null>(null)
  const [sleep, setSleep] = useState<SleepQuality | null>(null)
  const [stress, setStress] = useState<StressLevel | null>(null)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadToday() {
      if (!user) return
      const today = new Date().toISOString().slice(0, 10)
      const { data } = await supabase
        .from('energy_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', today)
        .maybeSingle()
      if (data) {
        setEnergy(data.energy_level)
        setSleep(data.sleep_quality)
        setStress(data.stress_level)
        setNotes(data.notes ?? '')
      }
      setLoading(false)
    }
    void loadToday()
  }, [user])

  async function submit() {
    if (!user || !energy || submitting) return
    setSubmitting(true)
    try {
      const today = new Date().toISOString().slice(0, 10)
      const { error } = await supabase
        .from('energy_logs')
        .upsert(
          {
            user_id: user.id,
            log_date: today,
            energy_level: energy,
            sleep_quality: sleep,
            stress_level: stress,
            notes: notes.trim() || null,
          },
          { onConflict: 'user_id,log_date' },
        )
      if (error) throw error
      toast.success("Logged. This helps me plan better.")
      navigate('/dashboard')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <header className="px-6 pt-6 pb-4 max-w-xl mx-auto flex items-center gap-3">
        <Link to="/dashboard" className="btn-ghost p-2"><ArrowLeft size={18} /></Link>
        <div>
          <h1 className="text-xl font-bold">How are you feeling?</h1>
          <p className="text-sm text-text-secondary">Quick, daily, no pressure.</p>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-6">
        {loading ? (
          <div className="card p-8 grid place-items-center text-text-muted">
            <Loader2 className="animate-spin" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="card p-5 space-y-5"
          >
            <FeedbackEmojis question="Energy?" options={ENERGY} value={energy} onChange={setEnergy} />
            <FeedbackEmojis question="Sleep last night?" options={SLEEP} value={sleep} onChange={setSleep} />
            <FeedbackEmojis question="Stress level?" options={STRESS} value={stress} onChange={setStress} />
            <div>
              <div className="text-sm text-text-secondary mb-2">Notes (optional)</div>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Big day at work, didn't sleep, etc."
                className="input resize-none text-sm"
              />
            </div>
            <button
              onClick={submit}
              disabled={!energy || submitting}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              Log it
            </button>
          </motion.div>
        )}
      </main>
    </div>
  )
}
