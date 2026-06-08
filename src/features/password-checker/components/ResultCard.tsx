import { cn } from '@/lib/utils'
import type { PasswordCheckResult } from '../types'
import { formatCrackTime, getCrackTimeState } from '../utils/crackTime'
import { motion } from 'motion/react'

// ── ResultCardProps ───────────────────────────────────────
// result: hasil analisis password dari ML/rule-based
// onReset: reset seluruh state ke kondisi awal
// onOpenWorkshop: toggle visibility breakdown detail (opsional)
// onShare: buka modal share (opsional)
// isBreakdownOpen: kontrol teks tombol View/Hide Breakdown
interface ResultCardProps {
  result: PasswordCheckResult
  onReset: () => void
  onOpenWorkshop?: () => void
  onShare?: () => void
  isBreakdownOpen?: boolean
}

// ── stateColors ───────────────────────────────────────────
// Tujuan: peta warna teks, background, dan ring SVG per label kekuatan
const stateColors = {
  weak:     { text: 'text-ov-red',    bg: 'bg-ov-red/10 border-ov-red/30',    ring: '#f87171' },
  moderate: { text: 'text-ov-yellow', bg: 'bg-ov-yellow/10 border-ov-yellow/30', ring: '#fbbf24' },
  strong:   { text: 'text-ov-green',  bg: 'bg-ov-green/10 border-ov-green/30',  ring: '#34d399' },
}

// ── crackColors ───────────────────────────────────────────
// Tujuan: peta warna teks untuk estimasi waktu crack per tier hardware
const crackColors = {
  weak:     'text-ov-red',
  moderate: 'text-ov-yellow',
  strong:   'text-ov-green',
}

// ── ResultCard ────────────────────────────────────────────
// Tujuan: tampilkan score ring animasi, verdict, daftar issues,
//         estimasi waktu crack, dan tombol aksi
function ResultCard({ result, onReset, onOpenWorkshop, onShare, isBreakdownOpen }: ResultCardProps) {
  const colors = stateColors[result.state]

  // Hitung posisi ring SVG
  const circumference = 2 * Math.PI * 80
  const offset = circumference - (result.score / 100) * circumference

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


      {/* Baris atas: Score Ring + Info */}
      <div className="flex items-center gap-8">

        {/* Score Ring */}
        <div className="relative shrink-0" style={{ width: 160, height: 160 }}>
          <svg
            width="160"
            height="160"
            viewBox="0 0 180 180"
            style={{ transform: 'rotate(-90deg)' }}
          >
            {/* Track (lingkaran background) */}
            <circle
              cx="90" cy="90" r="80"
              fill="none"
              stroke="#1a1a24"
              strokeWidth="12"
            />
            {/* Progress (lingkaran warna) */}
            <circle
              cx="90" cy="90" r="80"
              fill="none"
              stroke={colors.ring}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 1s ease' }}
            />
          </svg>

          {/* Angka di tengah ring */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn('font-serif text-5xl', colors.text)}>
              {result.score}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-white/30">
              Score
            </span>
          </div>
        </div>

        {/* Info kanan ring */}
        <div className="flex-1">
          {/* Verdict */}
          <div className="mb-3">
            <h2 className="font-serif text-3xl text-white">
              {result.state === 'strong' && 'Strong Password.'}
              {result.state === 'moderate' && 'Could Be Stronger.'}
              {result.state === 'weak' && 'Vulnerable.'}
            </h2>
            <span className={cn(
              'mt-1 inline-block rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-widest',
              colors.bg, colors.text
            )}>
              {result.levelText}
            </span>
          </div>

          {/* Issues */}
          <div className="flex flex-col gap-2">
            {result.issues.map((issue, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <span className={cn(
                  'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                  issue.type === 'bad'  && 'bg-ov-red/15 text-ov-red',
                  issue.type === 'warn' && 'bg-ov-yellow/15 text-ov-yellow',
                  issue.type === 'good' && 'bg-ov-green/15 text-ov-green',
                )}>
                  {issue.type === 'good' ? '✓' : issue.type === 'warn' ? '!' : '×'}
                </span>
                <span className="text-white/60">{issue.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Crack Time Timeline */}
      <div className="mt-6 rounded-xl border border-white/5 bg-ov-base p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-white/30">
            Estimated Time to Crack
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {[
            { label: 'Consumer GPU',      desc: 'RTX 4090',               time: result.crackTimes.consumer },
            { label: 'Enterprise Cluster', desc: '100-GPU farm',          time: result.crackTimes.enterprise },
            { label: 'Nation-State Actor', desc: 'Distributed botnet',    time: result.crackTimes.nationState },
          ].map((tier) => (
            <div key={tier.label} className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-white/70">{tier.label}</div>
                <div className="text-xs text-white/30">{tier.desc}</div>
              </div>
              <span className={cn(
                'font-mono text-sm font-semibold',
                crackColors[getCrackTimeState(tier.time)]
              )}>
                {formatCrackTime(tier.time)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Buttons */}
      <div className="mt-6 flex gap-3 flex-wrap">
        {onOpenWorkshop && (
          <button
            onClick={onOpenWorkshop}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-ov-elev-2 px-5 py-2.5 text-sm text-white/70 transition-colors hover:text-white"
          >
            {isBreakdownOpen ? 'Hide Breakdown ↑' : 'View Full Breakdown →'}
          </button>
        )}

        {/* Tombol Share — baru */}
        {onShare && (
          <button
            onClick={onShare}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-ov-elev-2 px-5 py-2.5 text-sm text-white/70 transition-colors hover:text-white"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
              <polyline points="16 6 12 2 8 6"/>
              <line x1="12" y1="2" x2="12" y2="15"/>
            </svg>
            Share result
          </button>
        )}

        <button
          onClick={onReset}
          className="rounded-full px-5 py-2.5 text-sm text-white/30 transition-colors hover:text-white"
        >
          Test another
        </button>
      </div>

    </motion.div>
  )
}

export default ResultCard