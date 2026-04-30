import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types'

interface MockUser {
  id: string
  email: string
  user_metadata: { full_name?: string; avatar_url?: string }
}
interface MockSession {
  user: MockUser
  access_token: string
}

interface AuthValue {
  session: MockSession | null
  user: MockUser | null
  profile: Profile | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<MockSession | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) {
      console.error('[auth] failed to load profile', error)
      return null
    }
    return data as Profile | null
  }

  async function ensureProfile(user: MockUser) {
    const existing = await loadProfile(user.id)
    if (existing) return existing
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        full_name: user.user_metadata?.full_name ?? null,
        avatar_url: user.user_metadata?.avatar_url ?? null,
        // Default profile values so onboarding has something to write over
        equipment: [],
        available_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        wake_up_time: '08:00',
        sleep_time: '23:00',
        work_start: '09:00',
        work_end: '18:00',
        max_workout_minutes: 30,
        default_energy: 'medium',
        honesty_level: 'real',
        current_streak: 0,
        longest_streak: 0,
        total_workouts_completed: 0,
        total_minutes_exercised: 0,
        xp: 0,
        level: 1,
        plan: 'free',
        onboarding_completed: false,
      })
      .select('*')
      .single()
    if (error) {
      console.error('[auth] failed to create profile', error)
      return null
    }
    return data as Profile
  }

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      const { data } = await supabase.auth.getSession()
      if (cancelled) return
      setSession(data.session as MockSession | null)
      if (data.session?.user) {
        const p = await ensureProfile(data.session.user as MockUser)
        if (!cancelled) setProfile(p)
      }
      setLoading(false)
    }
    bootstrap()

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession as MockSession | null)
      if (newSession?.user) {
        const p = await ensureProfile(newSession.user as MockUser)
        setProfile(p)
      } else {
        setProfile(null)
      }
    })

    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [])

  async function refreshProfile() {
    if (!session?.user) return
    const p = await loadProfile(session.user.id)
    setProfile(p)
  }

  async function signOut() {
    await supabase.auth.signOut()
    setProfile(null)
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
