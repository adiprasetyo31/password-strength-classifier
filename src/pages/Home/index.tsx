import { useState, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroSection from '@/features/password-checker/components/HeroSection'
import PasswordInput, { type PasswordInputHandle } from '@/features/password-checker/components/PasswordInput'
import ResultCard from '@/features/password-checker/components/ResultCard'
import SuccessOverlay from '@/features/password-checker/components/SuccessOverlay'
import HardeningTiers from '@/features/password-checker/components/HardeningTiers'
import { usePasswordStrength } from '@/features/password-checker/hooks/usePasswordStrength'
import { generateHardenedAlternatives } from '@/features/password-checker/utils/harden'
import type { HardenedAlternatives } from '@/features/password-checker/types'
import ShareModal from '@/features/password-checker/components/ShareModal'

// ── Home ──────────────────────────────────────────────────
// Tujuan: halaman utama — orchestrator alur analisis password:
//         input → analisis → hasil → rekomendasi → share
function Home() {
  const navigate = useNavigate()
  const [showSuccess, setShowSuccess] = useState(false)
  const [prevScore, setPrevScore] = useState(0)
  const [alternatives, setAlternatives] = useState<HardenedAlternatives | null>(null)
  const [showShare, setShowShare] = useState(false)
  const { result, analyze, reset, isLoading } = usePasswordStrength()
  const passwordInputRef = useRef<PasswordInputHandle>(null)

  // ── handleAnalyze ──────────────────────────────────────
  // Tujuan: jalankan analisis, deteksi upgrade weak→strong, dan
  //         generate rekomendasi jika password bukan strong
  async function handleAnalyze(password: string) {
    const newResult = await analyze(password)
    if (!newResult) return

    // Trigger success overlay kalau upgrade weak → strong
    if (result?.state === 'weak' && newResult.state === 'strong') {
      setPrevScore(result.score)
      setShowSuccess(true)
    }

    // Generate hardening alternatives
    // Hanya tampilkan kalau password tidak strong
    if (newResult.state !== 'strong') {
      generateHardenedAlternatives(password).then(setAlternatives)
    } else {
      setAlternatives(null)
    }
  }

  // ── handleRegenerate ───────────────────────────────────
  // Tujuan: buat ulang rekomendasi dengan password yang sama
  const handleRegenerate = useCallback(() => {
    if (!result) return
    generateHardenedAlternatives(result.password).then(setAlternatives)
  }, [result])

  // ── handleTestPassword ─────────────────────────────────
  // Tujuan: isi input dengan password rekomendasi, analisis, dan scroll ke atas
  function handleTestPassword(password: string) {
    passwordInputRef.current?.setValue(password)
    handleAnalyze(password)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── handleReset ────────────────────────────────────────
  // Tujuan: bersihkan seluruh state dan kosongkan input field
  function handleReset() {
    reset()
    setAlternatives(null)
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
        <>
          <ResultCard
            result={result}
            onReset={handleReset}
            onOpenWorkshop={() =>
              navigate(`/technology?from=${encodeURIComponent(result.password)}`)
            }
            onShare={() => setShowShare(true)}
          />

          {/* Hardening tiers — hanya muncul kalau password tidak strong */}
          {alternatives && (
            <HardeningTiers
              alternatives={alternatives}
              onRegenerate={handleRegenerate}
              onTestPassword={handleTestPassword}
            />
          )}
        </>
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