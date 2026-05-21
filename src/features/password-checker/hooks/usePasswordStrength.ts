import { useState, useCallback, useRef, useEffect } from 'react'
import { analyzePassword } from '../services/checkPassword'
import type { PasswordCheckResult } from '../types'

// ── usePasswordStrength ───────────────────────────────────
// Tujuan: kelola seluruh state yang berhubungan dengan analisis password
// Exposes: result, isUpgrade, analyze (async), reset, isLoading
export function usePasswordStrength() {
  // Simpan hasil analisis terakhir
  const [result, setResult] = useState<PasswordCheckResult | null>(null)
  // Simpan state sebelumnya untuk deteksi upgrade weak → strong
  const [previousState, setPreviousState] = useState<string | null>(null)
  // Tandai saat request ke backend sedang berjalan
  const [isLoading, setIsLoading] = useState(false)

  // useRef agar analyze bisa membaca state terkini tanpa masuk dependency array
  const resultRef = useRef(result)

  // Sinkronkan ref setiap kali result berubah
  useEffect(() => {
    resultRef.current = result
  }, [result])

  // Deteksi apakah user baru saja berhasil upgrade dari weak ke strong
  const isUpgrade = previousState === 'weak' && result?.state === 'strong'

  // ── analyze ───────────────────────────────────────────
  // Tujuan: jalankan analisis password via ML backend (atau fallback)
  // Alasan: useCallback dengan deps kosong karena membaca state via ref,
  //         sehingga identity fungsi stabil dan aman sebagai dependency
  const analyze = useCallback(async (password: string) => {
    if (!password.trim()) return

    setIsLoading(true)
    // Simpan state sebelumnya sebelum hasil baru masuk
    setPreviousState(resultRef.current?.state ?? null)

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
    setPreviousState(null)
  }, [])

  return { result, isUpgrade, analyze, reset, isLoading }
}
