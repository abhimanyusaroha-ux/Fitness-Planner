import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function ComingSoon({ title }: { title: string }) {
  return (
    <div className="min-h-screen grid place-items-center px-6">
      <div className="card p-8 max-w-md text-center space-y-4">
        <div className="text-4xl">🚧</div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-text-secondary">
          This screen is on the roadmap. The dashboard, plan generation, and onboarding work
          today — the rest is being built next.
        </p>
        <Link to="/dashboard" className="btn-outline inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Plan
        </Link>
      </div>
    </div>
  )
}
