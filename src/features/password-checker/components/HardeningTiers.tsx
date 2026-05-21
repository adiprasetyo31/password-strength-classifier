import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { HardenedAlternatives } from '../types'

// ── HardeningTiersProps ───────────────────────────────────
// alternatives: tiga rekomendasi password dari ML backend
// onRegenerate: callback untuk membuat ulang rekomendasi
// onTestPassword: callback untuk menganalisis password rekomendasi
interface HardeningTiersProps {
  alternatives: HardenedAlternatives
  onRegenerate: () => void
  onTestPassword: (password: string) => void
}

// ── TIER_CONFIG ───────────────────────────────────────────
// Tujuan: konfigurasi warna dan label untuk tiap tier rekomendasi
const TIER_CONFIG = {
  minimal: {
    label: 'Minimal Fix',
    color: 'text-ov-yellow',
    border: 'border-ov-yellow/20',
    topBar: 'bg-ov-yellow',
  },
  enhanced: {
    label: 'Enhanced',
    color: 'text-ov-blue',
    border: 'border-ov-blue/20',
    topBar: 'bg-ov-blue',
  },
  reimagined: {
    label: 'Reimagined',
    color: 'text-ov-purple',
    border: 'border-ov-purple/20',
    topBar: 'bg-ov-purple',
  },
} as const

type TierKey = keyof typeof TIER_CONFIG

// ── getLabelStyle ─────────────────────────────────────────
// Tujuan: kembalikan teks dan warna Tailwind sesuai label ML
function getLabelStyle(label: string): { text: string; color: string } {
  switch (label) {
    case 'weak':     return { text: 'Weak',     color: 'text-ov-red' }
    case 'moderate': return { text: 'Moderate', color: 'text-ov-yellow' }
    case 'strong':   return { text: 'Strong',   color: 'text-ov-green' }
    default:         return { text: label,       color: 'text-white/50' }
  }
}

// ── LabelChange ───────────────────────────────────────────
// Tujuan: tampilkan perubahan label ML dari password asli ke rekomendasi
function LabelChange({ from, to }: { from: string; to: string }) {
  const fromStyle = getLabelStyle(from)
  const toStyle   = getLabelStyle(to)

  return (
    <div className="mb-3 flex items-center gap-2 text-xs">
      <span className={fromStyle.color}>{fromStyle.text}</span>
      <span className="text-white/30">→</span>
      <span className={cn(toStyle.color, 'font-semibold')}>
        {toStyle.text}
      </span>
    </div>
  )
}

// ── HardeningTiers ────────────────────────────────────────
// Tujuan: tampilkan tiga kartu rekomendasi password dengan perubahan label ML,
//         tombol copy, dan tombol "Test it" untuk analisis ulang
function HardeningTiers({
  alternatives,
  onRegenerate,
  onTestPassword,
}: HardeningTiersProps) {
  // Track tombol copy mana yang baru diklik (untuk feedback visual)
  const [copiedKey, setCopiedKey] = useState<TierKey | null>(null)

  // ── handleCopy ─────────────────────────────────────────
  // Tujuan: salin password ke clipboard dan tampilkan feedback visual selama 1.8 detik
  async function handleCopy(key: TierKey, password: string) {
    try {
      await navigator.clipboard.writeText(password)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      // Fallback kalau clipboard API tidak tersedia
      console.warn('Clipboard not available')
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-2xl">

      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg
            width="14" height="14" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2"
            className="text-ov-purple"
          >
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-widest text-white/30">
            Recommendation Password
          </span>
        </div>

        {/* Regenerate button */}
        <button
          onClick={onRegenerate}
          className="flex items-center gap-1.5 text-xs text-ov-blue transition-opacity hover:opacity-70"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
          Regenerate
        </button>
      </div>

      {/* 3 Tier Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {(Object.keys(TIER_CONFIG) as TierKey[]).map((key) => {
          const config = TIER_CONFIG[key]
          const alt = alternatives[key]
          const isCopied = copiedKey === key

          return (
            <div
              key={key}
              className={cn(
                'relative overflow-hidden rounded-2xl border bg-ov-elev-1 p-4',
                config.border
              )}
            >
              {/* Colored top bar */}
              <div className={cn('absolute left-0 right-0 top-0 h-0.5', config.topBar)} />

              <div className="mb-3">
                <span className={cn('text-[10px] font-semibold uppercase tracking-widest', config.color)}>
                  {config.label}
                </span>
              </div>

              <LabelChange
                from={alt.originalLabel}
                to={alt.recommendedLabel}
              />

              {/* Password display */}
              <div className="mb-3 rounded-lg border border-white/5 bg-ov-base px-3 py-2">
                <span className="break-all font-mono text-sm leading-relaxed text-white">
                  {alt.password}
                </span>
              </div>

              {/* Why explanation */}
              <p className="mb-4 text-xs leading-relaxed text-white/30">
                {alt.why}
              </p>

              {/* Action buttons */}
              <div className="flex gap-2">
                {/* Copy button */}
                <button
                  onClick={() => handleCopy(key, alt.password)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-all',
                    isCopied
                      ? 'border-ov-green/30 bg-ov-green/10 text-ov-green'
                      : 'border-white/10 bg-ov-card text-white/50 hover:text-white'
                  )}
                >
                  {isCopied ? (
                    <><Check size={11} /> Copied!</>
                  ) : (
                    <><Copy size={11} /> Copy</>
                  )}
                </button>

                {/* Test it button */}
                <button
                  onClick={() => onTestPassword(alt.password)}
                  className={cn(
                    'flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    'border-ov-purple/20 bg-ov-purple/10 text-ov-purple',
                    'hover:bg-ov-purple/15'
                  )}
                >
                  Test it
                </button>
              </div>
            </div>
          )
        })}
      </div>

    </div>
  )
}

export default HardeningTiers