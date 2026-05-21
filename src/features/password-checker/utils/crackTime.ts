import type { CrackTimes, StrengthLevel } from '../types'
import { calculateEntropy } from './entropy'
import { isCommonPassword } from './patterns'

// ── HARDWARE_SPEEDS ───────────────────────────────────────
// Tujuan: kecepatan tebak per detik untuk tiga tier hardware representatif
const HARDWARE_SPEEDS = {
  consumer: 1e10,       // RTX 4090: 10 miliar/detik
  enterprise: 1e12,     // 100 GPU: 1 triliun/detik
  nationState: 1e15,    // Botnet: 1 kuadriliun/detik
}

// ── formatCrackTime ───────────────────────────────────────
// Tujuan: konversi waktu dalam detik ke format singkat yang mudah dibaca
export function formatCrackTime(seconds: number): string {
  if (seconds < 0.001) return 'Instant'
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)}ms`
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`
  if (seconds < 2592000) return `${Math.round(seconds / 86400)}d`
  if (seconds < 31536000) return `${Math.round(seconds / 2592000)}mo`
  if (seconds < 31536000 * 100) return `${Math.round(seconds / 31536000)}y`
  return 'Centuries+'
}

// ── getCrackTimeState ─────────────────────────────────────
// Tujuan: konversi waktu crack ke label kekuatan untuk pewarnaan UI
export function getCrackTimeState(seconds: number): StrengthLevel {
  if (seconds < 3600) return 'weak'          // < 1 jam
  if (seconds < 31536000) return 'moderate'  // < 1 tahun
  return 'strong'
}

// ── calculateCrackTimes ───────────────────────────────────
// Tujuan: estimasi waktu brute-force untuk tiga tier hardware berbeda
export function calculateCrackTimes(password: string): CrackTimes {
  const entropyBits = calculateEntropy(password)
  // Rata-rata kasus = setengah search space
  const totalGuesses = Math.pow(2, entropyBits - 1)

  // Password umum langsung bisa di-crack
  const isDictionary = isCommonPassword(password)

  return {
    consumer:    isDictionary ? 0.001   : totalGuesses / HARDWARE_SPEEDS.consumer,
    enterprise:  isDictionary ? 0.0001  : totalGuesses / HARDWARE_SPEEDS.enterprise,
    nationState: isDictionary ? 0.00001 : totalGuesses / HARDWARE_SPEEDS.nationState,
  }
}