import { useState, useRef } from 'react'
import HeroSection from '@/features/password-checker/components/HeroSection'
import PasswordInput, { type PasswordInputHandle } from '@/features/password-checker/components/PasswordInput'
import ResultCard from '@/features/password-checker/components/ResultCard'
import ShapExplainer from '@/features/password-checker/components/ShapExplainer'
import { usePasswordStrength } from '@/features/password-checker/hooks/usePasswordStrength'
import ShareModal from '@/features/password-checker/components/ShareModal'

// ── Home ──────────────────────────────────────────────────
// Tujuan: halaman utama — orchestrator alur analisis password:
//         input → analisis → hasil → share
function Home() {
  const [showShare, setShowShare] = useState(false)
  // Nilai password yang sedang diketik — dipakai ShapExplainer agar penjelasan
  // selalu mengikuti isi input, bukan password terakhir yang dianalisis
  const [currentPassword, setCurrentPassword] = useState('')
  const { result, analyze, reset, isLoading } = usePasswordStrength()
  const passwordInputRef = useRef<PasswordInputHandle>(null)

  // ── handleAnalyze ──────────────────────────────────────
  // Tujuan: jalankan analisis password baru
  async function handleAnalyze(password: string) {
    await analyze(password)
  }

  // ── handleReset ────────────────────────────────────────
  // Tujuan: bersihkan seluruh state dan kosongkan input field
  function handleReset() {
    reset()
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
        onValueChange={setCurrentPassword}
      />

      {result && (
        <>
          <ResultCard
            result={result}
            onReset={handleReset}
            onShare={() => setShowShare(true)}
          />
          <ShapExplainer password={currentPassword} className="mt-4" />
        </>
      )}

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