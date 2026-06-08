import { cn } from '@/lib/utils'
import type { PasswordCheckResult } from '../types'
import { motion } from 'motion/react'

// ── ResultCardProps ───────────────────────────────────────
// result: hasil analisis password dari ML/rule-based
interface ResultCardProps {
  result: PasswordCheckResult
}

// ── Posisi arc tetap per kelas ─────────────────────────────
// Alasan: model adalah 3-class classifier; arc proporsional ke angka kontinu
// menyesatkan. Tiga posisi tetap lebih jujur secara akademis.
const ARC_FILL  = { weak: 1 / 3, moderate: 2 / 3, strong: 1 } as const
const ARC_COLOR = {
  weak:     '#EF4444',
  moderate: '#EAB308',
  strong:   '#22C55E',
} as const

// ── STATE_CONFIG ──────────────────────────────────────────
// Tujuan: label, teks badge, dan warna track ring per kelas password
const STATE_CONFIG = {
  weak:     { label: 'WEAK',   badge: 'VULNERABLE',        trackColor: 'rgba(239,68,68,0.12)'  },
  moderate: { label: 'MEDIUM', badge: 'MODERATE SECURITY', trackColor: 'rgba(245,158,11,0.12)' },
  strong:   { label: 'STRONG', badge: 'BULLETPROOF',       trackColor: 'rgba(16,185,129,0.12)' },
} as const

// ── ShieldIcon — ikon perisai per kelas password ──────────────────────────
// Tujuan: Representasi visual intuitif kekuatan password.
// Weak = perisai retak (merah), Moderate = solid (kuning), Strong = bintang (hijau).
function ShieldIcon({ state }: { state: 'weak' | 'moderate' | 'strong' }) {
  if (state === 'weak') return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L3 6v5.5c0 5.3 3.8 10.3 9 11.5 5.2-1.2 9-6.2 9-11.5V6L12 2z"
            fill="#DC2626"/>
      <path d="M12 2L3 6v5.5c0 5.3 3.8 10.3 9 11.5 5.2-1.2 9-6.2 9-11.5V6L12 2z"
            fill="#7F1D1D" opacity="0.45"/>
      <path d="M13 6.5L10.8 10L13.5 11.5L10 16.5"
            stroke="rgba(255,255,255,0.88)" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
  if (state === 'moderate') return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L3 6v5.5c0 5.3 3.8 10.3 9 11.5 5.2-1.2 9-6.2 9-11.5V6L12 2z"
            fill="#D97706"/>
      <path d="M12 5L6 7.8V11c0 3.4 2.5 6.5 6 7.7 3.5-1.2 6-4.3 6-7.7V7.8L12 5z"
            fill="#FCD34D" opacity="0.4"/>
    </svg>
  )
  return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L3 6v5.5c0 5.3 3.8 10.3 9 11.5 5.2-1.2 9-6.2 9-11.5V6L12 2z"
            fill="#059669"/>
      <path d="M12 2L3 6v5.5c0 5.3 3.8 10.3 9 11.5 5.2-1.2 9-6.2 9-11.5V6L12 2z"
            fill="#34D399" opacity="0.35"/>
      <path d="M12 7L13.2 10.5H17L14.2 12.4L15.2 16L12 14L8.8 16L9.8 12.4L7 10.5H10.8L12 7Z"
            fill="white" opacity="0.95"/>
    </svg>
  )
}

// ── ResultCard ────────────────────────────────────────────
// Tujuan: tampilkan ring kekuatan (posisi arc per kelas) dengan ikon perisai,
//         label, dan badge status
function ResultCard({ result }: ResultCardProps) {
  const config = STATE_CONFIG[result.state]

  // Hitung dari state, bukan score numerik
  const RADIUS  = 80
  const CIRC    = 2 * Math.PI * RADIUS
  const arcFill = ARC_FILL[result.state] * CIRC

  return (
    <motion.div
    className={cn(
        'relative mx-auto mt-8 max-w-2xl overflow-hidden rounded-2xl border bg-ov-elev-1 p-8',
        result.state === 'weak' && 'border-ov-red/20',
        result.state === 'moderate' && 'border-ov-yellow/20',
        result.state === 'strong' && 'border-ov-green/20',
    )}
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: 'easeOut' }}
    >
        {/* Threat scanning line — hanya muncul saat weak */}
        {result.state === 'weak' && (
            <motion.div
                className="pointer-events-none absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-ov-red to-transparent"
                style={{ boxShadow: '0 0 12px rgba(248,113,113,0.8)' }}
                initial={{ top: 0, opacity: 0 }}
                animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />
        )}

        {/* Red vignette background — hanya saat weak */}
        {result.state === 'weak' && (
            <motion.div
                className="pointer-events-none absolute inset-0 rounded-2xl"
                style={{
                background: 'radial-gradient(ellipse at center, transparent 40%, rgba(248,113,113,0.04) 100%)'
            }}
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
        )}


      {/* Ring + label + badge — layout vertikal terpusat */}
      <div className="flex flex-col items-center gap-4 text-center">

        {/* Ring + Shield overlay */}
        <div className="relative flex items-center justify-center">
          <div className="relative shrink-0" style={{ width: 160, height: 160 }}>
            <svg
              width="160"
              height="160"
              viewBox="0 0 180 180"
              style={{ transform: 'rotate(-90deg)' }}
            >
              {/* Track (lingkaran background) */}
              <circle
                cx="90" cy="90" r={RADIUS}
                fill="none"
                stroke={config.trackColor}
                strokeWidth="12"
              />
              {/* Progress (arc tetap — posisi mencerminkan kelas, bukan skor kontinu) */}
              <motion.circle
                cx="90" cy="90" r={RADIUS}
                fill="none"
                stroke={ARC_COLOR[result.state]}
                strokeWidth="12"
                strokeLinecap="round"
                initial={{ strokeDasharray: `0 ${CIRC}` }}
                animate={{ strokeDasharray: `${arcFill} ${CIRC}` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </svg>
          </div>

          {/* Shield centered inside ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldIcon state={result.state} />
          </div>
        </div>

        {/* Label */}
        <h2 className="text-2xl font-bold tracking-[0.14em] text-white">
          {config.label}
        </h2>

        {/* Badge */}
        <span className={cn(
          'rounded-full border px-4 py-1 text-[10px] font-semibold tracking-widest',
          result.state === 'weak'     && 'border-red-500/30 bg-red-500/15 text-red-300',
          result.state === 'moderate' && 'border-amber-500/30 bg-amber-500/15 text-amber-300',
          result.state === 'strong'   && 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
        )}>
          {config.badge}
        </span>
      </div>

    </motion.div>
  )
}

export default ResultCard
