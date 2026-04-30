import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Loader2, Sparkles, ArrowLeft, Wand2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

type Mode = 'signin' | 'signup'

const DEMO_EMAIL = 'you@lazy.fit'
const DEMO_PASSWORD = 'demo123'

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const { session, profile } = useAuth()

  useEffect(() => {
    if (session) {
      if (profile && !profile.onboarding_completed) navigate('/onboarding', { replace: true })
      else navigate('/dashboard', { replace: true })
    }
  }, [session, profile, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        toast.success("Account created. Welcome.")
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err: any) {
      toast.error(err?.message ?? 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDemoLogin() {
    if (submitting) return
    setSubmitting(true)
    try {
      // Try sign in; if no account, create one.
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: DEMO_EMAIL, password: DEMO_PASSWORD,
      })
      if (signInErr) {
        const { error: signUpErr } = await supabase.auth.signUp({
          email: DEMO_EMAIL, password: DEMO_PASSWORD,
        })
        if (signUpErr) throw signUpErr
      }
      toast.success("Demo account ready. Let's go.")
    } catch (err: any) {
      toast.error(err?.message ?? 'Could not start demo')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden grid place-items-center px-6 py-12">
      {/* Background blobs */}
      <div className="blob bg-accent-primary/30 w-[400px] h-[400px] -top-20 -left-20 float-slow" />
      <div className="blob bg-accent-blue/20 w-[500px] h-[500px] -bottom-40 -right-40 float-slow" style={{ animationDelay: '6s' }} />

      <Link to="/" className="absolute top-6 left-6 btn-ghost text-sm flex items-center gap-1.5 z-10">
        <ArrowLeft size={14} /> Back
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md card p-8 space-y-6 z-10"
      >
        <div className="text-center space-y-3">
          <Link to="/" className="inline-block group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-brand grid place-items-center font-bold text-bg-primary text-xl mx-auto shadow-lg shadow-accent-primary/40 group-hover:scale-110 transition">
              L
            </div>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">
              {mode === 'signin' ? 'Welcome back' : 'Build your first plan'}
            </h1>
            <p className="text-text-secondary text-sm mt-1">
              {mode === 'signin' ? "We've kept your couch warm." : "No 5am alarms. Promise."}
            </p>
          </div>
        </div>

        {/* Demo hint */}
        <div className="rounded-xl bg-accent-primary-dim border border-accent-primary/30 p-3 text-sm">
          <div className="flex items-center gap-2 text-accent-primary font-semibold mb-1">
            <Sparkles size={13} /> Demo mode
          </div>
          <p className="text-text-secondary text-xs leading-relaxed">
            Any email and 6+ character password will work. Your data lives in this browser only — no server.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex bg-bg-elevated rounded-xl p-1 text-sm">
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={
              'flex-1 py-2 rounded-lg font-medium transition ' +
              (mode === 'signup' ? 'bg-bg-card text-text-primary shadow-sm' : 'text-text-muted')
            }
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={
              'flex-1 py-2 rounded-lg font-medium transition ' +
              (mode === 'signin' ? 'bg-bg-card text-text-primary shadow-sm' : 'text-text-muted')
            }
          >
            Sign in
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="your@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="input"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder={mode === 'signup' ? 'make it 6+ characters' : "the password you used"}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="input"
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2 text-base py-3.5">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-text-muted">
          <div className="flex-1 h-px bg-border-subtle" />
          <span>or skip the typing</span>
          <div className="flex-1 h-px bg-border-subtle" />
        </div>

        <button
          onClick={handleDemoLogin}
          disabled={submitting}
          className="btn-outline w-full flex items-center justify-center gap-2"
        >
          <Wand2 size={14} className="text-accent-primary" />
          One-tap demo account
        </button>

        <p className="text-center text-xs text-text-muted">
          By continuing, you agree to absolutely nothing. It's a demo.
        </p>
      </motion.div>
    </div>
  )
}
