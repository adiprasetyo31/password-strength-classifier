import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroSection from '@/features/password-checker/components/HeroSection'
import PasswordInput, { type PasswordInputHandle } from '@/features/password-checker/components/PasswordInput'
import ResultCard from '@/features/password-checker/components/ResultCard'
import SuccessOverlay from '@/features/password-checker/components/SuccessOverlay'
import { usePasswordStrength } from '@/features/password-checker/hooks/usePasswordStrength'
import ShareModal from '@/features/password-checker/components/ShareModal'

// ── Home ──────────────────────────────────────────────────
// Tujuan: halaman utama — orchestrator alur analisis password:
//         input → analisis → hasil → share
function Home() {
  const navigate = useNavigate()
  const [showSuccess, setShowSuccess] = useState(false)
  const [prevScore, setPrevScore] = useState(0)
  const [showShare, setShowShare] = useState(false)
  const { result, analyze, reset, isLoading } = usePasswordStrength()
  const passwordInputRef = useRef<PasswordInputHandle>(null)

  // ── handleAnalyze ──────────────────────────────────────
  // Tujuan: jalankan analisis dan deteksi upgrade weak→strong
  async function handleAnalyze(password: string) {
    const newResult = await analyze(password)
    if (!newResult) return

    // Trigger success overlay kalau upgrade weak → strong
    if (result?.state === 'weak' && newResult.state === 'strong') {
      setPrevScore(result.score)
      setShowSuccess(true)
    }
  }

  // ── handleReset ────────────────────────────────────────
  // Tujuan: bersihkan seluruh state dan kosongkan input field
  function handleReset() {
    reset()
    setShowSuccess(false)
    passwordInputRef.current?.clear()
  }

  return (
    <section className="mx-auto max-w-6xl px-8 py-24">
      <HeroSection />

      <PasswordInput
        ref={passwordInputRef}
        onAnalyze={handleAnalyze}
        isLoading={isLoading}
        onClear={handleReset}
      />

      {result && (
        <ResultCard
          result={result}
          onReset={handleReset}
          onOpenWorkshop={() =>
            navigate(`/technology?from=${encodeURIComponent(result.password)}`)
          }
          onShare={() => setShowShare(true)}
        />
      )}

      <SuccessOverlay
        show={showSuccess}
        fromScore={prevScore}
        toScore={result?.score ?? 0}
        onClose={() => setShowSuccess(false)}
      />

      {result && (
      <ShareModal
        show={showShare}
        result={result}
        onClose={() => setShowShare(false)}
      />
      )}
    </section>
  )
}

export default Home