import { useSearchParams } from 'react-router-dom'
import { useEffect } from 'react'
import { usePasswordStrength } from '@/features/password-checker/hooks/usePasswordStrength'
import WorkshopInput from '@/features/password-checker/components/WorkshopInput'
import ResultCard from '@/features/password-checker/components/ResultCard'
import SecurityBreakdown from '@/features/password-checker/components/SecurityBreakdown'

function Technology() {
  const [searchParams] = useSearchParams()
  const { result, analyze, reset } = usePasswordStrength()

  useEffect(() => {
    const incoming = searchParams.get('from')
    if (incoming) {
      analyze(decodeURIComponent(incoming))
    }
  }, [])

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
        onAnalyze={analyze}
        currentPassword={result?.password}
      />

      {result ? (
        <div className="mt-12">
          <ResultCard
            result={result}
            onReset={reset}
            onOpenWorkshop={() => {}}
          />

          {/* Security Breakdown — hanya di Workshop */}
          <SecurityBreakdown result={result} />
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