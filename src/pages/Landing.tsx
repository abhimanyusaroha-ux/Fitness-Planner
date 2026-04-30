import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Check, X, Zap, Heart, Brain } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

const COMPARISONS: { other: string; us: string }[] = [
  { other: '"Wake up at 5am!"', us: '"When do you actually wake up?"' },
  { other: 'Skip a day = guilt trip', us: 'Skip a day = plan reshuffles' },
  { other: 'Need a full gym', us: '"No equipment" is a real option' },
  { other: '60-min sessions', us: '10 minutes counts' },
  { other: '"No excuses!"', us: '"Life happens. Let\'s adapt."' },
  { other: 'Cookie-cutter plans', us: 'AI reads your energy + schedule' },
]

const ENERGY_PREVIEW = [
  { emoji: '🧟', label: 'Zombie', text: '5-min gentle stretching on your bed. Yes, your bed.', color: 'text-energy-zombie' },
  { emoji: '😴', label: 'Low', text: '10-min walk + basic mobility. Fresh air helps.', color: 'text-energy-low' },
  { emoji: '😐', label: 'Medium', text: '20-min bodyweight circuit. Nothing crazy.', color: 'text-energy-medium' },
  { emoji: '⚡', label: 'High', text: "30-min strength session. Let's use that energy.", color: 'text-energy-high' },
  { emoji: '🔥', label: 'Wired', text: '35-min HIIT. You asked for it.', color: 'text-energy-wired' },
]

const TICKER_ITEMS = [
  'The Bare Minimum', 'Netflix & Stretch', 'Desk Detox', 'Angry Email Burn',
  'Couch-to-Standing', 'The "Fine, I\'ll Move"', 'Operation Don\'t Be Stiff Tomorrow',
  'The Sunday Reset', 'Anti-Cubicle Mobility',
]

export default function Landing() {
  const { session } = useAuth()
  const ctaTo = session ? '/dashboard' : '/login'
  const ctaText = session ? 'Open Dashboard →' : 'Build My Plan (Free) →'

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="px-6 py-4 max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand grid place-items-center text-bg-primary font-bold">L</div>
          <span className="font-semibold">Lazy Fitness</span>
        </Link>
        <Link to={ctaTo} className="btn-outline text-sm">
          {session ? 'Dashboard' : 'Sign in'}
        </Link>
      </nav>

      {/* Hero */}
      <section className="px-6 pt-12 pb-16 max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <span className="chip">Finally honest fitness AI</span>
          <h1 className="text-4xl sm:text-6xl font-bold leading-[1.05] tracking-tight">
            A Fitness Plan That Knows<br />
            <span className="bg-gradient-brand bg-clip-text text-transparent">You're Not a Morning Person.</span>
          </h1>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            Tell us your real schedule, real energy, and real equipment (none is fine). Get a weekly plan
            you'll actually follow. Skip a day? We reshuffle. No guilt. No 5am alarms.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link to={ctaTo} className="btn-primary inline-flex items-center gap-2">
              {ctaText}
            </Link>
          </div>
          <div className="text-xs text-text-muted">Free forever · No credit card · ~30 sec to first plan</div>
        </motion.div>

        {/* Hero illustration card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="mt-12 card p-6 sm:p-8 max-w-2xl mx-auto text-left"
        >
          <div className="flex items-start gap-4">
            <div className="text-5xl shrink-0">🛋️</div>
            <div className="flex-1">
              <div className="chip mb-2">Tuesday · Today</div>
              <div className="font-bold text-lg">The Bare Minimum (But It Counts)</div>
              <div className="flex items-center gap-2 text-sm text-text-secondary mt-1">
                <span className="font-mono">10 min</span>
                <span>·</span>
                <span>gentle</span>
                <span>·</span>
                <span>no equipment</span>
              </div>
              <div className="mt-3 rounded-xl bg-bg-elevated p-3 text-sm text-text-secondary">
                <span className="text-accent-primary font-medium">AI:</span>{' '}
                "10-minute stretch today? That counts. Let's go."
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Workout name ticker */}
      <section className="overflow-hidden border-y border-border-subtle bg-bg-card py-3">
        <div className="flex gap-6 whitespace-nowrap animate-[scroll_30s_linear_infinite]" style={{ animation: 'scroll-x 30s linear infinite' }}>
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="text-sm text-text-secondary font-medium">
              {item} ✓
            </span>
          ))}
        </div>
        <style>{`@keyframes scroll-x { 0% { transform: translateX(0) } 100% { transform: translateX(-50%) } }`}</style>
      </section>

      {/* Comparison */}
      <section className="px-6 py-20 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">How it's different</h2>
          <p className="text-text-secondary mt-3">Other apps vs. Lazy Fitness Planner.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="card p-5">
            <div className="chip border-accent-red/30 bg-accent-red/10 text-accent-red mb-4">
              <X size={12} /> Other apps
            </div>
            <ul className="space-y-3">
              {COMPARISONS.map((c, i) => (
                <li key={i} className="text-sm text-text-secondary line-through opacity-70">
                  {c.other}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-5 border-accent-primary/40 bg-accent-primary-dim">
            <div className="chip border-accent-primary/30 bg-accent-primary-dim text-accent-primary mb-4">
              <Check size={12} /> Lazy Fitness
            </div>
            <ul className="space-y-3">
              {COMPARISONS.map((c, i) => (
                <li key={i} className="text-sm">{c.us}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-20 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">How it works</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { n: 1, title: 'Tell us about you', text: 'Quick onboarding — schedule, energy, equipment, goals. ~60 seconds.' },
            { n: 2, title: 'Get your plan', text: 'AI generates a realistic weekly plan that fits your actual life.' },
            { n: 3, title: 'Do the thing', text: 'Follow along at your pace. Log how it felt. 10 minutes counts.' },
            { n: 4, title: 'Skip, adjust, repeat', text: 'Skip guilt-free, plan reshuffles. Life happens — your plan adapts.' },
          ].map(s => (
            <div key={s.n} className="card p-5">
              <div className="w-9 h-9 rounded-lg bg-gradient-brand text-bg-primary font-bold grid place-items-center mb-3">
                {s.n}
              </div>
              <div className="font-semibold mb-1">{s.title}</div>
              <div className="text-sm text-text-secondary">{s.text}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Energy preview */}
      <section className="px-6 py-20 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Built around your energy</h2>
          <p className="text-text-secondary mt-3">Same week, different days. We adapt to what you've actually got today.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ENERGY_PREVIEW.map(e => (
            <div key={e.label} className="card p-4 hover:border-border transition">
              <div className="text-3xl mb-2">{e.emoji}</div>
              <div className={`font-semibold ${e.color}`}>{e.label}</div>
              <div className="text-sm text-text-secondary mt-2">{e.text}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Social proof */}
      <section className="px-6 py-20 max-w-3xl mx-auto text-center">
        <h2 className="text-2xl sm:text-3xl font-bold">
          Built for the 95% of us who aren't fitness influencers.
        </h2>
        <div className="grid sm:grid-cols-3 gap-3 mt-10">
          <Stat icon={<Heart className="text-accent-red" size={20} />} value="No guilt" label="ever, ever again" />
          <Stat icon={<Brain className="text-accent-primary" size={20} />} value="AI-tuned" label="to your energy" />
          <Stat icon={<Zap className="text-accent-yellow" size={20} />} value="10 min" label="counts as a workout" />
        </div>
      </section>

      {/* Pricing */}
      <section className="px-6 py-20 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Pricing</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="card p-6 space-y-3">
            <div className="text-sm text-text-muted uppercase tracking-wide">Free</div>
            <div className="text-3xl font-bold">$0</div>
            <ul className="text-sm text-text-secondary space-y-2 pt-2">
              <li>1 active weekly plan</li>
              <li>Basic tracking</li>
              <li>5 reshuffles per week</li>
            </ul>
            <Link to={ctaTo} className="btn-outline w-full mt-3 inline-flex items-center justify-center gap-2">
              Start free <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card p-6 space-y-3 border-accent-primary/40 bg-accent-primary-dim">
            <div className="flex items-center justify-between">
              <div className="text-sm text-accent-primary uppercase tracking-wide">Pro</div>
              <span className="chip border-accent-primary/30 bg-accent-primary-dim text-accent-primary">Recommended</span>
            </div>
            <div className="text-3xl font-bold">$6<span className="text-base font-normal text-text-muted">/mo</span></div>
            <ul className="text-sm text-text-secondary space-y-2 pt-2">
              <li>Unlimited plans + reshuffles</li>
              <li>Progress analytics</li>
              <li>PDF export</li>
              <li>AI post-workout coaching</li>
              <li>Achievement system</li>
            </ul>
            <Link to={ctaTo} className="btn-primary w-full mt-3 inline-flex items-center justify-center gap-2">
              Get Pro <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle px-6 py-10 text-sm text-text-muted">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>© Lazy Fitness Planner</div>
          <div>Made for humans by a human (and Claude AI)</div>
        </div>
      </footer>
    </div>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-2">{icon}</div>
      <div className="text-xl font-bold">{value}</div>
      <div className="text-sm text-text-secondary">{label}</div>
    </div>
  )
}
