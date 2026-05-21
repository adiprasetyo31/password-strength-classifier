import { useState } from 'react'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { analyzePassword } from '../services/checkPassword'
import { formatCrackTime } from '../utils/crackTime'
import type { PasswordCheckResult } from '../types'

// ── MiniRing ──────────────────────────────────────────────
// Tujuan: tampilkan score ring kecil (70×70px) untuk kartu comparison
function MiniRing({ score, state }: { score: number; state: string }) {
  const color = { weak: '#f87171', moderate: '#fbbf24', strong: '#34d399' }[state] ?? '#f87171'
  const circumference = 2 * Math.PI * 28
  const offset = circumference - (score / 100) * circumference

  return (
    <div style={{ position: 'relative', width: 70, height: 70, flexShrink: 0 }}>
      <svg width="70" height="70" viewBox="0 0 70 70" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="35" cy="35" r="28" fill="none" stroke="#1a1a24" strokeWidth="6" />
        <circle
          cx="35" cy="35" r="28"
          fill="none" stroke={color} strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span className={cn(
          'font-serif text-xl font-normal',
          state === 'weak' && 'text-ov-red',
          state === 'moderate' && 'text-ov-yellow',
          state === 'strong' && 'text-ov-green',
        )}>
          {score}
        </span>
      </div>
    </div>
  )
}

// ── ComparisonCol ─────────────────────────────────────────
// Tujuan: tampilkan satu kolom perbandingan: input password, score ring,
//         verdict, dan metrik detail
function ComparisonCol({
  side,
  result,
  onInput,
}: {
  side: 'A' | 'B'
  result: PasswordCheckResult | null
  onInput: (value: string) => void
}) {
  const sideColor = side === 'A' ? 'text-ov-purple' : 'text-ov-blue'

  return (
    <div className="rounded-2xl border border-white/5 bg-ov-base p-5">

      {/* Label */}
      <div className={cn('mb-3 text-[10px] font-semibold uppercase tracking-widest', sideColor)}>
        Password {side}
      </div>

      {/* Input */}
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/10 bg-ov-elev-2 px-3 py-2">
        <Lock size={13} className="shrink-0 text-white/30" />
        <input
          type="text"
          placeholder={`Enter password ${side}...`}
          onChange={(e) => onInput(e.target.value)}
          className="flex-1 bg-transparent font-mono text-sm text-white outline-none placeholder:font-sans placeholder:text-white/20"
        />
      </div>

      {/* Result */}
      {result ? (
        <>
          {/* Score + Verdict */}
          <div className="mb-4 flex items-center gap-3">
            <MiniRing score={result.score} state={result.state} />
            <div>
              <div className={cn(
                'text-sm font-medium',
                result.state === 'weak' && 'text-ov-red',
                result.state === 'moderate' && 'text-ov-yellow',
                result.state === 'strong' && 'text-ov-green',
              )}>
                {result.state === 'weak' && 'Weak'}
                {result.state === 'moderate' && 'Moderate'}
                {result.state === 'strong' && 'Strong'}
              </div>
              <div className="font-mono text-xs text-white/30">
                GPU: {formatCrackTime(result.crackTimes.consumer)}
              </div>
            </div>
          </div>

          {/* Metrics */}
          <div className="flex flex-col gap-2">
            {[
              { label: 'Length',    value: `${result.password.length} chars` },
              { label: 'Entropy',   value: `${result.metrics.entropy}%` },
              { label: 'Diversity', value: `${result.metrics.diversity}%` },
              { label: 'Pattern',   value: `${result.metrics.pattern}%` },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-xs">
                <span className="text-white/30 uppercase tracking-wider">{label}</span>
                <span className="font-mono text-white/70">{value}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex h-24 items-center justify-center text-xs text-white/20">
          Ketik password untuk analisa
        </div>
      )}
    </div>
  )
}

// ── explainWinner ─────────────────────────────────────────
// Tujuan: hasilkan kalimat penjelasan mengapa satu password lebih unggul
function explainWinner(
  winner: PasswordCheckResult,
  loser: PasswordCheckResult
): string {
  const reasons: string[] = []

  const lenDiff = winner.password.length - loser.password.length
  if (lenDiff > 2) reasons.push(`${lenDiff} karakter lebih panjang`)

  if (winner.metrics.entropy > loser.metrics.entropy + 15)
    reasons.push('entropy lebih tinggi')

  if (winner.metrics.diversity > loser.metrics.diversity + 15)
    reasons.push('keberagaman karakter lebih baik')

  if (winner.metrics.pattern > loser.metrics.pattern + 20)
    reasons.push('lebih sedikit pola mudah ditebak')

  if (reasons.length === 0) return 'Skor lebih tinggi secara keseluruhan.'
  return `Faktor utama: ${reasons.join(', ')}.`
}

// ── ComparisonPanel ───────────────────────────────────────
// Tujuan: panel perbandingan dua password side-by-side dengan
//         winner determination dan penjelasan faktor keunggulan
function ComparisonPanel() {
  const [resultA, setResultA] = useState<PasswordCheckResult | null>(null)
  const [resultB, setResultB] = useState<PasswordCheckResult | null>(null)

  async function handleInputA(value: string) {
    if (value.trim()) setResultA(await analyzePassword(value))
    else setResultA(null)
  }

  async function handleInputB(value: string) {
    if (value.trim()) setResultB(await analyzePassword(value))
    else setResultB(null)
  }

  // Tentukan winner berdasarkan selisih skor — selisih <5 dianggap tie
  const bothReady = resultA && resultB
  const scoreDiff = bothReady ? Math.abs(resultB.score - resultA.score) : 0
  const isTie = bothReady && scoreDiff < 5
  const winnerResult = bothReady && !isTie
    ? (resultA.score > resultB.score ? resultA : resultB)
    : null
  const loserResult = bothReady && !isTie
    ? (resultA.score > resultB.score ? resultB : resultA)
    : null
  const winnerLabel = bothReady && !isTie
    ? (resultA.score > resultB.score ? 'A' : 'B')
    : null

  return (
    <div className="mx-auto mt-8 max-w-2xl">

      {/* Title */}
      <h3 className="mb-4 text-lg font-medium text-white">
        Side-by-Side Comparison
      </h3>
      <p className="mb-6 text-sm text-white/40">
        Bandingkan dua password dan lihat mana yang lebih kuat secara detail.
      </p>

      {/* Two columns */}
      <div className="grid grid-cols-2 gap-4">
        <ComparisonCol side="A" result={resultA} onInput={handleInputA} />
        <ComparisonCol side="B" result={resultB} onInput={handleInputB} />
      </div>

      {/* Winner banner */}
      {bothReady && (
        <div className={cn(
          'mt-4 rounded-2xl border p-5 text-center',
          isTie
            ? 'border-white/10 bg-ov-elev-1'
            : 'border-ov-purple/20 bg-ov-purple/5'
        )}>
          {isTie ? (
            <>
              <div className="font-serif text-xl text-white">
                Keduanya hampir setara
              </div>
              <div className="mt-1 text-sm text-white/40">
                Perbedaan hanya {scoreDiff} poin — tidak ada yang jelas lebih unggul.
              </div>
            </>
          ) : (
            <>
              <div className="font-serif text-xl text-white">
                Password{' '}
                <span className={winnerLabel === 'A' ? 'text-ov-purple' : 'text-ov-blue'}>
                  {winnerLabel}
                </span>{' '}
                lebih kuat
              </div>
              <div className="mt-1 text-sm font-medium text-ov-green">
                +{scoreDiff} poin lebih tinggi
              </div>
              <div className="mt-2 text-xs text-white/40">
                {explainWinner(winnerResult!, loserResult!)}
              </div>
            </>
          )}
        </div>
      )}

    </div>
  )
}

export default ComparisonPanel