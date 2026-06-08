import { useState, useCallback } from 'react'
import { analyzePassword } from '../services/checkPassword'
import type { PasswordCheckResult } from '../types'

// ── usePasswordStrength ───────────────────────────────────
// Tujuan: kelola seluruh state yang berhubungan dengan analisis password
// Exposes: result, analyze (async), reset, isLoading, error, clearError
export function usePasswordStrength() {
  // Simpan hasil analisis terakhir
  const [result, setResult] = useState<PasswordCheckResult | null>(null)
  // Tandai saat request ke backend sedang berjalan
  const [isLoading, setIsLoading] = useState(false)
  // Simpan pesan error saat backend ML tidak bisa dihubungi
  const [error, setError] = useState<string | null>(null)

  // ── analyze ────────────────────────────────────────────────
  // Tujuan: Kirim password ke ML backend dan simpan hasilnya.
  // Alasan: Error ditampilkan ke UI secara eksplisit agar pengguna
  //         tahu backend tidak aktif, bukan mendapat hasil palsu.
  const analyze = useCallback(async (password: string) => {
    setIsLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await analyzePassword(password)
      setResult(data)
    } catch {
      setError('Backend ML tidak tersedia. Pastikan server berjalan.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // ── reset ─────────────────────────────────────────────
  // Tujuan: kembalikan semua state ke kondisi awal
  const reset = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  // ── clearError ─────────────────────────────────────────
  // Tujuan: hapus pesan error tanpa mereset hasil analisis
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return { result, analyze, reset, isLoading, error, clearError }
}
