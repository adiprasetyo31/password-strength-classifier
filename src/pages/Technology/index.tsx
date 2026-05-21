import { useSearchParams } from 'react-router-dom'
import { useEffect, useCallback, useState } from 'react'
import { usePasswordStrength } from '@/features/password-checker/hooks/usePasswordStrength'
import WorkshopInput from '@/features/password-checker/components/WorkshopInput'
import ResultCard from '@/features/password-checker/components/ResultCard'
import SecurityBreakdown from '@/features/password-checker/components/SecurityBreakdown'
import ComparisonPanel from '@/features/password-checker/components/ComparisonPanel'
import HardeningTiers from '@/features/password-checker/components/HardeningTiers'
import { generateHardenedAlternatives } from '@/features/password-checker/utils/harden'
import type { HardenedAlternatives } from '@/features/password-checker/types'
import { cn } from '@/lib/utils'

// ── Technology ────────────────────────────────────────────
// Tujuan: halaman Workshop — analisis mendalam, comparison panel,
//         security breakdown, dan rekomendasi password
function Technology() {
  const [searchParams] = useSearchParams()
  const { result, analyze, reset, isLoading } = usePasswordStrength()
  const [showComparison, setShowComparison] = useState(false)
  const [alternatives, setAlternatives] = useState<HardenedAlternatives | null>(null)
  const [showBreakdown, setShowBreakdown] = useState(false) 

  // ── handleAnalyze ──────────────────────────────────────
  // Tujuan: jalankan analisis dan reset breakdown visibility saat password baru masuk
  async function handleAnalyze(password: string) {
    const newResult = await analyze(password)
    if (!newResult) return
    setShowBreakdown(false)

    if (newResult.state !== 'strong') {
      generateHardenedAlternatives(password).then(setAlternatives)
    } else {
      setAlternatives(null)
    }
  }

  // ── handleRegenerate ───────────────────────────────────
  // Tujuan: buat ulang rekomendasi dengan password yang sedang aktif
  const handleRegenerate = useCallback(() => {
    if (!result) return
    generateHardenedAlternatives(result.password).then(setAlternatives)
  }, [result])

  // ── handleTestPassword ─────────────────────────────────
  // Tujuan: analisis password rekomendasi langsung dari kartu tier
  function handleTestPassword(password: string) {
    handleAnalyze(password)
  }

  // Baca password dari URL param ?from= saat navigasi dari Home page
  useEffect(() => {
    const incoming = searchParams.get('from')
    if (incoming) {
      analyze(decodeURIComponent(incoming))
    }
  }, [searchParams, analyze])

  return (
    <section className="mx-auto max-w-6xl px-8 py-24">

      {/* Header */}
      <div className="mb-16 text-center">
        <h1 className="font-serif text-5xl md:text-6xl">
          The{' '}
          <span className="bg-gradient-to-r from-ov-purple to-ov-blue bg-clip-text text-transparent italic">
            Workshop
          </span>
        </h1>
        <p className="mt-4 text-white/50">
          Experiment with different passwords. Test variations. Generate hardened alternatives.
        </p>
      </div>

      {/* Workshop Input */}
      <WorkshopInput
        onAnalyze={handleAnalyze}
        currentPassword={result?.password}
        isLoading={isLoading}
      />

      {/* Comparison panel */}
      <div className="mt-4 flex justify-center">
        <button
          onClick={() => setShowComparison(!showComparison)}
          className={cn(
            'flex items-center gap-2 rounded-full border px-5 py-2 text-xs transition-all',
            showComparison
            ? 'border-ov-purple/30 bg-ov-purple/10 text-ov-purple'
            : 'border-white/10 bg-ov-card text-white/50 hover:text-white'
          )}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 3v18M16 3v18M3 8h5M16 8h5M3 16h5M16 16h5"/>
          </svg>
          {showComparison ? 'Hide Comparison' : ' Compare two passwords'}
        </button>
      </div>

      {/* Comparison Panel */}
      {showComparison && (
        <ComparisonPanel />
      )}

      {result ? (
        <div className="mt-12">
          <ResultCard
            result={result}
            onReset={() => { reset(); setAlternatives(null); setShowBreakdown(false) }}
            onOpenWorkshop={() => setShowBreakdown(!showBreakdown)}
            isBreakdownOpen={showBreakdown}
          />

          {showBreakdown && (
            <SecurityBreakdown result={result} />
          )}

          {alternatives && (
            <HardeningTiers
              alternatives={alternatives}
              onRegenerate={handleRegenerate}
              onTestPassword={handleTestPassword}
            />
          )}
        </div>
      ) : (
        <div className="mx-auto mt-12 max-w-2xl rounded-2xl border border-dashed border-white/10 p-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ov-elev-2 text-white/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
            </svg>
          </div>
          <h3 className="font-serif text-2xl text-white">Test any password, anytime.</h3>
          <p className="mt-2 text-sm text-white/40">
            Ketik password di atas atau pilih salah satu contoh untuk mulai menganalisa.
          </p>
        </div>
      )}

    </section>
  )
}

export default Technology