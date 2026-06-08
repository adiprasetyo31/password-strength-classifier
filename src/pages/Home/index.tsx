import { useState, useRef } from 'react'
import HeroSection from '@/features/password-checker/components/HeroSection'
import PasswordInput, { type PasswordInputHandle } from '@/features/password-checker/components/PasswordInput'
import ResultCard from '@/features/password-checker/components/ResultCard'
import ShapExplainer from '@/features/password-checker/components/ShapExplainer'
import { usePasswordStrength } from '@/features/password-checker/hooks/usePasswordStrength'

// ── Home ──────────────────────────────────────────────────
// Tujuan: halaman utama — orchestrator alur analisis password:
//         input → analisis → hasil
function Home() {
  // Nilai password yang sedang diketik — dipakai ShapExplainer agar penjelasan
  // selalu mengikuti isi input, bukan password terakhir yang dianalisis
  const [currentPassword, setCurrentPassword] = useState('')
  const { result, analyze, reset, isLoading, error } = usePasswordStrength()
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

      {/* Error state — backend tidak aktif */}
      {error && !result && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-400">
          <p className="font-medium">Backend ML tidak aktif</p>
          <p className="mt-1 text-red-400/70">
            Jalankan: <code className="font-mono text-red-300">cd backend &amp;&amp; uvicorn main:app --reload --port 8000</code>
          </p>
        </div>
      )}

      {result && (
        <>
          <ResultCard result={result} />
          <ShapExplainer password={currentPassword} className="mt-4" />
        </>
      )}
    </section>
  )
}

export default Home