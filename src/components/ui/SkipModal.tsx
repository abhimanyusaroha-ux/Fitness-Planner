import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const REASONS: { v: string; emoji: string; label: string }[] = [
  { v: 'tired', emoji: '😴', label: 'Just tired' },
  { v: 'busy', emoji: '⏰', label: 'Too busy' },
  { v: 'sick', emoji: '🤒', label: 'Sick / feeling off' },
  { v: 'forgot', emoji: '🤷', label: 'Forgot, honestly' },
  { v: 'not_feeling_it', emoji: '🫥', label: 'Not feeling it' },
  { v: 'life_happened', emoji: '🌪️', label: 'Life happened' },
]

interface Props {
  open: boolean
  dayTitle: string
  onClose: () => void
  onSkip: (reason: string) => Promise<void> | void
}

export default function SkipModal({ open, dayTitle, onClose, onSkip }: Props) {
  const [reason, setReason] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    if (!reason || submitting) return
    setSubmitting(true)
    try {
      await onSkip(reason)
      setReason(null)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 top-1/2 -translate-y-1/2 z-50 w-auto sm:w-full sm:max-w-md card p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Skip "{dayTitle}"?</h2>
                <p className="text-sm text-text-secondary mt-1">
                  No guilt. We'll reshuffle the rest of the week to fit.
                </p>
              </div>
              <button onClick={onClose} className="btn-ghost p-1.5" aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs uppercase tracking-wide text-text-muted">What's the deal?</div>
              <div className="grid grid-cols-2 gap-2">
                {REASONS.map(r => (
                  <button
                    key={r.v}
                    type="button"
                    onClick={() => setReason(r.v)}
                    className={cn(
                      'rounded-xl px-3 py-2.5 border text-left flex items-center gap-2 transition',
                      reason === r.v
                        ? 'border-accent-primary bg-accent-primary-dim'
                        : 'border-border-subtle bg-bg-card hover:border-border'
                    )}
                  >
                    <span className="text-lg">{r.emoji}</span>
                    <span className="text-sm">{r.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={onClose} className="btn-outline flex-1">Cancel</button>
              <button
                onClick={handleSubmit}
                disabled={!reason || submitting}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                Skip & reshuffle
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
