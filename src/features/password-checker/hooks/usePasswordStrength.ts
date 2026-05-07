import { useState, useCallback, useRef, useEffect } from 'react'  // tambah useEffect
import { analyzePassword } from '../services/checkPassword'
import type { PasswordCheckResult } from '../types'

export function usePasswordStrength() {
  const [result, setResult] = useState<PasswordCheckResult | null>(null)
  const [previousState, setPreviousState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const resultRef = useRef(result)

  // Pindahkan update ref ke useEffect — bukan di render body langsung
  useEffect(() => {
    resultRef.current = result
  }, [result])

  const isUpgrade = previousState === 'weak' && result?.state === 'strong'

  const analyze = useCallback(async (password: string) => {
    if (!password.trim()) return

    setIsLoading(true)
    setPreviousState(resultRef.current?.state ?? null)

    try {
      const newResult = await analyzePassword(password)
      setResult(newResult)
      return newResult
    } finally {
      setIsLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setResult(null)
    setPreviousState(null)
  }, [])

  return { result, isUpgrade, analyze, reset, isLoading }
}