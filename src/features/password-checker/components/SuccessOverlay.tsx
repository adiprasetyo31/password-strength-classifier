import { useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import confetti from 'canvas-confetti'

interface SuccessOverlayProps {
  show: boolean
  fromScore: number
  toScore: number
  onClose: () => void
}

// ── SuccessOverlay ────────────────────────────────────────
// Tujuan: tampilkan modal perayaan dengan animasi centang dan confetti
//         saat user berhasil upgrade password dari weak ke strong
function SuccessOverlay({ show, fromScore, toScore, onClose }: SuccessOverlayProps) {

  // Jalankan confetti saat overlay muncul
  useEffect(() => {
    if (!show) return

    const colors = ['#a78bfa', '#60a5fa', '#22d3ee', '#34d399', '#fbbf24', '#f472b6']
    const end = Date.now() + 2500

    const interval = setInterval(() => {
      if (Date.now() > end) return clearInterval(interval)

      // Confetti dari kiri
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.65 },
        colors,
      })
      // Confetti dari kanan
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.65 },
        colors,
      })
    }, 80)

    return () => clearInterval(interval)
  }, [show])

  return (
    <AnimatePresence>
      {show && (
        // Overlay background
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop blur */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Card */}
          <motion.div
            className="relative z-10 w-full max-w-sm rounded-3xl border border-ov-green/20 bg-ov-elev-1 p-10 text-center shadow-2xl"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', damping: 15, stiffness: 200 }}
          >
            {/* Animated checkmark */}
            <div className="mx-auto mb-6 h-20 w-20">
              <svg viewBox="0 0 100 100" className="h-full w-full">
                {/* Circle */}
                <motion.circle
                  cx="50" cy="50" r="40"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
                {/* Checkmark */}
                <motion.path
                  d="M 30 52 L 45 67 L 72 38"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.4, delay: 0.5, ease: 'easeOut' }}
                />
              </svg>
            </div>

            <h2 className="font-serif text-3xl text-white">Vault Secured!</h2>
            <p className="mt-3 text-sm text-white/50">
              Password Anda berhasil diupgrade dari rentan menjadi fortress-grade.
            </p>

            {/* Score jump */}
            <div className="mx-auto mt-4 inline-flex items-center gap-3 rounded-full border border-ov-green/20 bg-ov-green/5 px-5 py-2">
              <span className="font-mono text-sm font-bold text-ov-red line-through opacity-60">
                {fromScore}
              </span>
              <span className="text-white/30">→</span>
              <span className="font-mono text-xl font-bold text-ov-green">
                {toScore}
              </span>
            </div>

            <button
              onClick={onClose}
              className="mt-6 rounded-full border border-white/10 bg-ov-elev-2 px-8 py-2.5 text-sm text-white/60 transition-colors hover:text-white"
            >
              Continue
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default SuccessOverlay