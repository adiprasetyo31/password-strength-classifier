import { useState, useCallback } from 'react'
import { analyzePassword } from '../services/checkPassword'
import type { PasswordCheckResult } from '../types'

export function usePasswordStrength() {
  // Hasil analisa saat ini
  const [result, setResult] = useState<PasswordCheckResult | null>(null)

  // Skor sebelumnya — untuk deteksi upgrade weak → strong
  const [previousState, setPreviousState] = useState<string | null>(null)

  // Apakah user baru saja upgrade dari weak ke strong?
  const isUpgrade =
    previousState === 'weak' &&
    result?.state === 'strong'

  // Fungsi analisa — useCallback agar tidak dibuat ulang setiap render
  const analyze = useCallback((password: string) => {
    if (!password.trim()) return

    // Simpan state sebelumnya sebelum di-update
    setPreviousState(result?.state ?? null)

    // Jalankan analisa dan simpan hasilnya
    const newResult = analyzePassword(password)
    setResult(newResult)

    return newResult
  }, [result?.state])

  // Reset semua ke kondisi awal
  const reset = useCallback(() => {
    setResult(null)
    setPreviousState(null)
  }, [])

  return { result, isUpgrade, analyze, reset }
}