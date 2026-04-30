import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useAuth } from './context/AuthContext'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Workout from './pages/Workout'
import PostWorkout from './pages/PostWorkout'
import CheckIn from './pages/CheckIn'
import ComingSoon from './pages/ComingSoon'
import type { JSX } from 'react'

function RequireAuth({ children }: { children: JSX.Element }) {
  const { session, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!session) return <Navigate to="/login" replace />
  return children
}

function RequireOnboarding({ children }: { children: JSX.Element }) {
  const { profile, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (profile && !profile.onboarding_completed) return <Navigate to="/onboarding" replace />
  return children
}

function FullPageLoader() {
  return (
    <div className="min-h-screen grid place-items-center text-text-muted">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 bg-accent-primary rounded-full animate-pulse-soft" />
        <span className="font-mono text-sm">loading…</span>
      </div>
    </div>
  )
}

export default function App() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth />} />
        <Route
          path="/onboarding"
          element={
            <RequireAuth>
              <Onboarding />
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <RequireOnboarding>
                <Dashboard />
              </RequireOnboarding>
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard/history"
          element={
            <RequireAuth>
              <RequireOnboarding>
                <ComingSoon title="Progress & History" />
              </RequireOnboarding>
            </RequireAuth>
          }
        />
        <Route
          path="/workout/:dayId"
          element={
            <RequireAuth>
              <RequireOnboarding>
                <Workout />
              </RequireOnboarding>
            </RequireAuth>
          }
        />
        <Route
          path="/workout/:dayId/done"
          element={
            <RequireAuth>
              <RequireOnboarding>
                <PostWorkout />
              </RequireOnboarding>
            </RequireAuth>
          }
        />
        <Route
          path="/check-in"
          element={
            <RequireAuth>
              <RequireOnboarding>
                <CheckIn />
              </RequireOnboarding>
            </RequireAuth>
          }
        />
        <Route
          path="/achievements"
          element={
            <RequireAuth>
              <RequireOnboarding>
                <ComingSoon title="Achievements" />
              </RequireOnboarding>
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ComingSoon title="Profile & Settings" />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}
