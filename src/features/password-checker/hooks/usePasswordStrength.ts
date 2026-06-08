import { useState, useCallback } from 'react'
import { analyzePassword } from '../services/checkPassword'
import type { PasswordCheckResult } from '../types'

// ── usePasswordStrength ───────────────────────────────────
// Tujuan: kelola seluruh state yang berhubungan dengan analisis password
// Exposes: result, analyze (async), reset, isLoading
export function usePasswordStrength() {
  // Simpan hasil analisis terakhir
  const [result, setResult] = useState<PasswordCheckResult | null>(null)
  // Tandai saat request ke backend sedang berjalan
  const [isLoading, setIsLoading] = useState(false)

  // ── analyze ───────────────────────────────────────────
  // Tujuan: jalankan analisis password via ML backend (atau fallback)
  const analyze = useCallback(async (password: string) => {
    if (!password.trim()) return

    setIsLoading(true)
    try {
      const newResult = await analyzePassword(password)
      setResult(newResult)
      return newResult
    } finally {
      // Matikan loading state apapun hasilnya (sukses maupun error)
      setIsLoading(false)
    }
  }, [])

  // ── reset ─────────────────────────────────────────────
  // Tujuan: kembalikan semua state ke kondisi awal
  const reset = useCallback(() => {
    setResult(null)
  }, [])

  return { result, analyze, reset, isLoading }
}
