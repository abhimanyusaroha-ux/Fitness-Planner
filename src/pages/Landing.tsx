import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Check, X, Zap, Heart, Brain, Sparkles, Calendar, Coffee } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

const COMPARISONS: { other: string; us: string }[] = [
  { other: '"Wake up at 5am!"', us: 'When do you actually wake up?' },
  { other: 'Skip a day = guilt trip', us: 'Skip a day = plan reshuffles' },
  { other: 'Need a full gym', us: '"No equipment" is a real option' },
  { other: '60-min sessions', us: '10 minutes counts' },
  { other: '"No excuses!"', us: "Life happens. Let's adapt." },
  { other: 'Cookie-cutter plans', us: 'AI reads your energy + schedule' },
]

const ENERGY_PREVIEW = [
  { emoji: '🧟', label: 'Zombie', text: '5-min gentle stretching on your bed. Yes, your bed.', color: 'text-energy-zombie', ring: 'ring-energy-zombie/30' },
  { emoji: '😴', label: 'Low', text: '10-min walk + basic mobility. Fresh air helps.', color: 'text-energy-low', ring: 'ring-energy-low/40' },
  { emoji: '😐', label: 'Medium', text: '20-min bodyweight circuit. Nothing crazy.', color: 'text-energy-medium', ring: 'ring-energy-medium/40' },
  { emoji: '⚡', label: 'High', text: "30-min strength session. Let's use that energy.", color: 'text-energy-high', ring: 'ring-energy-high/40' },
  { emoji: '🔥', label: 'Wired', text: '35-min HIIT. You asked for it.', color: 'text-energy-wired', ring: 'ring-energy-wired/40' },
]

const TICKER_ITEMS = [
  'The Bare Minimum', 'Netflix & Stretch', 'Desk Detox', 'Angry Email Burn',
  'Couch-to-Standing', 'The "Fine, I\'ll Move"', 'Operation Don\'t Be Stiff Tomorrow',
  'The Sunday Reset', 'Anti-Cubicle Mobility', 'The Slow Burn',
]

export default function Landing() {
  const { session } = useAuth()
  const ctaTo = session ? '/dashboard' : '/login'
  const ctaText = session ? 'Open Dashboard' : 'Build My Plan — Free'

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background blobs */}
      <div className="blob bg-accent-primary/30 w-[500px] h-[500px] -top-40 -left-40 float-slow" />
      <div className="blob bg-accent-blue/25 w-[600px] h-[600px] top-[40vh] -right-60 float-slow" style={{ animationDelay: '4s' }} />
      <div className="blob bg-accent-orange/15 w-[400px] h-[400px] top-[120vh] left-1/3 float-slow" style={{ animationDelay: '8s' }} />

      {/* Nav */}
      <nav className="relative px-6 py-5 max-w-6xl mx-auto flex items-center justify-between z-10">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-brand grid place-items-center text-bg-primary font-bold text-lg shadow-lg shadow-accent-primary/30 group-hover:scale-110 transition">L</div>
          <span className="font-bold text-lg tracking-tight">Lazy Fitness</span>
        </Link>
        <div className="flex items-center gap-2">
          <a href="#how" className="hidden sm:block btn-ghost text-sm">How it works</a>
          <a href="#pricing" className="hidden sm:block btn-ghost text-sm">Pricing</a>
          <Link to={ctaTo} className="btn-outline text-sm">
            {session ? 'Dashboard' : 'Sign in'}
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 pt-12 pb-20 max-w-5xl mx-auto text-center z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-7"
        >
          <motion.span
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="chip border-accent-primary/40 text-accent-primary bg-accent-primary-dim"
          >
            <Sparkles size={11} /> Honest fitness AI · Demo mode
          </motion.span>

          <h1 className="text-5xl sm:text-7xl font-bold leading-[0.95] tracking-tight text-balance">
            A fitness plan that<br />
            <span className="gradient-text">knows you're not</span><br />
            <span className="gradient-text">a morning person.</span>
          </h1>

          <p className="text-lg sm:text-xl text-text-secondary max-w-2xl mx-auto text-balance leading-relaxed">
            Tell us your real schedule, real energy, and real equipment (none is fine).
            Get a weekly plan you'll actually follow. Skip a day? We reshuffle. No guilt. No 5am alarms.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to={ctaTo} className="btn-primary inline-flex items-center gap-2 text-base px-6 py-3.5">
              {ctaText} <ArrowRight size={16} />
            </Link>
            <a href="#how" className="btn-outline inline-flex items-center gap-2 text-base px-6 py-3.5">
              See how it works
            </a>
          </div>

          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-text-muted">
            <span className="flex items-center gap-1.5"><Check size={12} className="text-accent-green" /> Free forever</span>
            <span className="flex items-center gap-1.5"><Check size={12} className="text-accent-green" /> No credit card</span>
            <span className="flex items-center gap-1.5"><Check size={12} className="text-accent-green" /> ~30 sec to first plan</span>
          </div>
        </motion.div>

        {/* Hero illustration: a "today" workout card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.7 }}
          className="mt-16 relative max-w-2xl mx-auto"
        >
          <div className="absolute inset-0 bg-gradient-brand opacity-20 blur-3xl rounded-3xl" />
          <div className="relative card p-6 sm:p-8 text-left">
            <div className="flex items-start gap-4">
              <div className="text-5xl shrink-0 leading-none">🛋️</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="chip border-accent-primary/40 text-accent-primary bg-accent-primary-dim">
                    Tuesday · Today
                  </span>
                  <span className="chip">10 min</span>
                  <span className="chip">no equipment</span>
                </div>
                <div className="text-2xl font-bold leading-tight">The Bare Minimum (But It Counts)</div>
                <div className="flex items-center gap-2 mt-3">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-green" />
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-green" />
                    <span className="w-1.5 h-1.5 rounded-full bg-bg-elevated" />
                    <span className="w-1.5 h-1.5 rounded-full bg-bg-elevated" />
                    <span className="w-1.5 h-1.5 rounded-full bg-bg-elevated" />
                  </div>
                  <span className="text-xs text-text-muted">light intensity</span>
                </div>
                <div className="mt-4 rounded-xl bg-bg-elevated/80 p-4 border border-border-subtle">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-accent-primary font-semibold mb-1.5">
                    <Sparkles size={11} /> Coach
                  </div>
                  <div className="text-sm text-text-secondary italic">
                    "10-minute stretch today? That counts. Let's go — you'll feel better in twenty minutes than you do right now."
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Workout name ticker */}
      <section className="relative overflow-hidden border-y border-border-subtle bg-bg-card/40 backdrop-blur py-4 z-10">
        <div className="flex gap-8 whitespace-nowrap" style={{ animation: 'scroll-x 40s linear infinite' }}>
          {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="text-sm font-medium text-text-secondary flex items-center gap-2 shrink-0">
              <Check size={12} className="text-accent-green" /> {item}
            </span>
          ))}
        </div>
        <style>{`@keyframes scroll-x { 0% { transform: translateX(0) } 100% { transform: translateX(-33.333%) } }`}</style>
      </section>

      {/* Comparison */}
      <section className="relative px-6 py-24 max-w-5xl mx-auto z-10">
        <div className="text-center mb-14">
          <span className="chip mb-4">vs. every other app</span>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            Built for the <span className="gradient-text">95% of us</span><br className="hidden sm:block" />
            who aren't fitness influencers.
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="card p-6">
            <div className="chip border-accent-red/30 bg-accent-red/10 text-accent-red mb-5">
              <X size={12} /> Other apps
            </div>
            <ul className="space-y-4">
              {COMPARISONS.map((c, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-text-secondary">
                  <X size={14} className="text-accent-red mt-0.5 shrink-0" />
                  <span className="line-through opacity-70">{c.other}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6 border-accent-primary/40 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-accent-primary/20 rounded-full blur-3xl pointer-events-none" />
            <div className="chip border-accent-primary/40 bg-accent-primary-dim text-accent-primary mb-5 relative">
              <Check size={12} /> Lazy Fitness
            </div>
            <ul className="space-y-4 relative">
              {COMPARISONS.map((c, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <Check size={14} className="text-accent-green mt-0.5 shrink-0" strokeWidth={3} />
                  <span className="text-text-primary font-medium">{c.us}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative px-6 py-24 max-w-6xl mx-auto z-10">
        <div className="text-center mb-14">
          <span className="chip mb-4">How it works</span>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">Four steps. Zero shame.</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { n: 1, icon: Coffee, title: 'Tell us about you', text: 'Quick onboarding — schedule, energy, equipment, goals. ~60 seconds.' },
            { n: 2, icon: Sparkles, title: 'Get your plan', text: 'AI generates a realistic weekly plan that fits your actual life.' },
            { n: 3, icon: Zap, title: 'Do the thing', text: 'Follow along at your pace. Log how it felt. 10 minutes counts.' },
            { n: 4, icon: Calendar, title: 'Skip, adjust, repeat', text: 'Skip guilt-free, plan reshuffles. Life happens — your plan adapts.' },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="card p-6 hover:border-border transition group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-gradient-brand text-bg-primary font-bold grid place-items-center shadow-lg shadow-accent-primary/20 group-hover:scale-110 transition">
                  {s.n}
                </div>
                <s.icon size={18} className="text-text-muted group-hover:text-accent-primary transition" />
              </div>
              <div className="font-bold text-lg mb-1.5">{s.title}</div>
              <div className="text-sm text-text-secondary leading-relaxed">{s.text}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Energy preview */}
      <section className="relative px-6 py-24 max-w-6xl mx-auto z-10">
        <div className="text-center mb-14">
          <span className="chip mb-4">Same week, five energy levels</span>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            Built around <span className="gradient-text">your energy.</span>
          </h2>
          <p className="text-text-secondary mt-4 text-lg max-w-2xl mx-auto">
            Quick energy check daily. Zombie days get gentle mobility, not burpees.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ENERGY_PREVIEW.map((e, i) => (
            <motion.div
              key={e.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className={`card p-5 hover:ring-2 ${e.ring} transition`}
            >
              <div className="text-4xl mb-3 leading-none">{e.emoji}</div>
              <div className={`font-bold ${e.color} text-lg`}>{e.label}</div>
              <div className="text-sm text-text-secondary mt-2 leading-relaxed">{e.text}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Stats / Social proof */}
      <section className="relative px-6 py-20 max-w-5xl mx-auto z-10">
        <div className="grid sm:grid-cols-3 gap-4">
          <Stat icon={<Heart className="text-accent-red" size={22} />} value="0" label="guilt trips, ever" />
          <Stat icon={<Brain className="text-accent-primary" size={22} />} value="100%" label="tuned to your energy" />
          <Stat icon={<Zap className="text-accent-yellow" size={22} />} value="10min" label="counts as a workout" />
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative px-6 py-24 max-w-5xl mx-auto z-10">
        <div className="text-center mb-14">
          <span className="chip mb-4">Pricing</span>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">Pick a plan you'll actually use.</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
          <div className="card p-7 space-y-4">
            <div className="text-sm text-text-muted uppercase tracking-wide font-semibold">Free</div>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-bold">$0</span>
              <span className="text-text-muted text-sm">/forever</span>
            </div>
            <ul className="text-sm space-y-3 pt-2">
              {['1 active weekly plan', 'Basic tracking', '5 reshuffles per week', 'Energy check-ins'].map(f => (
                <li key={f} className="flex items-center gap-2 text-text-secondary">
                  <Check size={14} className="text-accent-green shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <Link to={ctaTo} className="btn-outline w-full inline-flex items-center justify-center gap-2 mt-3">
              Start free <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card p-7 space-y-4 border-accent-primary/40 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-accent-primary/15 rounded-full blur-3xl pointer-events-none" />
            <div className="flex items-center justify-between relative">
              <div className="text-sm text-accent-primary uppercase tracking-wide font-semibold">Pro</div>
              <span className="chip border-accent-primary/40 bg-accent-primary-dim text-accent-primary">Most popular</span>
            </div>
            <div className="flex items-baseline gap-1 relative">
              <span className="text-5xl font-bold">$6</span>
              <span className="text-text-muted text-sm">/month</span>
            </div>
            <ul className="text-sm space-y-3 pt-2 relative">
              {[
                'Unlimited plans + reshuffles',
                'Progress analytics & charts',
                'PDF export',
                'AI post-workout coaching',
                'Achievement system',
              ].map(f => (
                <li key={f} className="flex items-center gap-2">
                  <Check size={14} className="text-accent-primary shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <Link to={ctaTo} className="btn-primary w-full inline-flex items-center justify-center gap-2 mt-3 relative">
              Get Pro <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative px-6 py-24 max-w-3xl mx-auto text-center z-10">
        <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-balance">
          Stop dreading workouts.<br />
          <span className="gradient-text">Start finishing them.</span>
        </h2>
        <Link to={ctaTo} className="btn-primary inline-flex items-center gap-2 mt-8 text-base px-7 py-4">
          {ctaText} <ArrowRight size={16} />
        </Link>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-border-subtle px-6 py-10 text-sm text-text-muted z-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-brand grid place-items-center text-bg-primary font-bold text-xs">L</div>
            © Lazy Fitness Planner
          </div>
          <div>Made for humans by a human (and Claude AI)</div>
        </div>
      </footer>
    </div>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="card p-6"
    >
      <div className="flex items-center gap-2 mb-3">{icon}</div>
      <div className="text-3xl font-bold tracking-tight">{value}</div>
      <div className="text-sm text-text-secondary mt-1">{label}</div>
    </motion.div>
  )
}
