import { cn } from '@/lib/utils'
import type { PasswordCheckResult } from '../types'

interface SecurityBreakdownProps {
  result: PasswordCheckResult
}

// ── metrics ───────────────────────────────────────────────
// Tujuan: konfigurasi tiga metrik yang ditampilkan sebagai progress bar
const metrics = [
  { key: 'entropy',   label: 'Entropy Length',      desc: 'Seberapa banyak variasi karakter dan panjang password' },
  { key: 'diversity', label: 'Character Diversity',  desc: 'Keberagaman tipe karakter (huruf, angka, simbol)' },
  { key: 'pattern',   label: 'Pattern Avoidance',    desc: 'Seberapa bebas dari pola yang mudah ditebak' },
] as const

// ── SecurityBreakdown ─────────────────────────────────────
// Tujuan: tampilkan detail tiga metrik keamanan (entropy, diversity, pattern)
//         sebagai progress bar, plus indikator risiko kebocoran data
function SecurityBreakdown({ result }: SecurityBreakdownProps) {
  const barColor = {
    weak:     'bg-ov-red',
    moderate: 'bg-ov-yellow',
    strong:   'bg-ov-green',
  }[result.state]

  return (
    <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-white/5 bg-ov-elev-1 p-6">
      <h3 className="mb-6 text-lg font-medium text-white">Security Breakdown</h3>

      <div className="flex flex-col gap-5">
        {metrics.map(({ key, label, desc }) => {
          const value = result.metrics[key]
          return (
            <div key={key}>
              {/* Label + value */}
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-white/80">{label}</span>
                  <p className="text-xs text-white/30">{desc}</p>
                </div>
                <span className="font-mono text-sm font-semibold text-white">
                  {value}%
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 w-full rounded-full bg-ov-card">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', barColor)}
                  style={{ width: `${value}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Leak risk row */}
      <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4">
        <span className="text-xs uppercase tracking-widest text-white/30">
          Leak Database Risk
        </span>
        <span className={cn(
          'text-xs font-semibold uppercase tracking-wider',
          result.state === 'weak'     && 'text-ov-red',
          result.state === 'moderate' && 'text-ov-yellow',
          result.state === 'strong'   && 'text-ov-green',
        )}>
          {result.state === 'weak'     && 'HIGH RISK'}
          {result.state === 'moderate' && 'ELEVATED RISK'}
          {result.state === 'strong'   && 'LOW RISK'}
        </span>
      </div>
    </div>
  )
}

export default SecurityBreakdown