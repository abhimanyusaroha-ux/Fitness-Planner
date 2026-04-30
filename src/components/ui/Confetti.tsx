import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const COLORS = ['#A78BFA', '#60A5FA', '#34D399', '#FBBF24', '#FB923C', '#F87171']

export default function Confetti({ count = 40, durationMs = 2000 }: { count?: number; durationMs?: number }) {
  const [pieces, setPieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 600,
      y: -(Math.random() * 200 + 100),
      rotate: Math.random() * 720 - 360,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: 6 + Math.random() * 8,
    }))
  )

  useEffect(() => {
    const t = setTimeout(() => setPieces([]), durationMs)
    return () => clearTimeout(t)
  }, [durationMs])

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map(p => (
        <motion.div
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y + 600, opacity: 0, rotate: p.rotate }}
          transition={{ duration: durationMs / 1000, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            top: '40%',
            left: '50%',
            width: p.size,
            height: p.size,
            background: p.color,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  )
}
