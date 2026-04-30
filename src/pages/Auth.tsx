import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

type Mode = 'signin' | 'signup'

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('signin')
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
        toast.success('Account created. Welcome.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogle() {
    setSubmitting(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/dashboard` },
      })
      if (error) throw error
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OAuth failed'
      toast.error(msg)
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md card p-8 space-y-6"
      >
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block">
            <div className="w-10 h-10 rounded-xl bg-gradient-brand grid place-items-center font-bold text-bg-primary mx-auto mb-3">
              L
            </div>
          </Link>
          <h1 className="text-2xl font-bold">
            {mode === 'signin' ? 'Welcome back' : 'Build your first plan'}
          </h1>
          <p className="text-text-secondary text-sm">
            {mode === 'signin'
              ? "We've kept your couch warm."
              : 'No 5am alarms. Promise.'}
          </p>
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
            placeholder="something you'll forget"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="input"
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-text-muted">
          <div className="flex-1 h-px bg-border-subtle" />
          <span>or</span>
          <div className="flex-1 h-px bg-border-subtle" />
        </div>

        <button onClick={handleGoogle} disabled={submitting} className="btn-outline w-full">
          Continue with Google
        </button>

        <div className="text-center text-sm text-text-secondary">
          {mode === 'signin' ? (
            <>
              No account?{' '}
              <button onClick={() => setMode('signup')} className="text-accent-primary hover:underline">
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have one?{' '}
              <button onClick={() => setMode('signin')} className="text-accent-primary hover:underline">
                Sign in
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
