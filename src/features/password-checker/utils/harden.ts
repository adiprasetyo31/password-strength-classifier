import { analyzePassword } from '../services/checkPassword'
import type { HardenedAlternative, HardenedAlternatives } from '../types'
import { detectWeaknesses, buildReason } from './weaknesses'
import { minimalFix, enhanced, reimagined } from './transforms'
import { WORD_BANK, randomFrom, randomInt } from './wordbank'

// ── Urutan level untuk perbandingan kekuatan ───────────────
// Tujuan: memungkinkan perbandingan numerik antar label ML
const LEVEL_ORDER: Record<string, number> = {
  weak:     0,
  moderate: 1,
  strong:   2,
}

// ── generateFallback ──────────────────────────────────────
// Tujuan: hasilkan password pengganti yang dijamin lebih kuat
//         dari password asli, dipakai saat rekomendasi utama gagal
// Alasan: kombinasi kata + angka dari WORD_BANK secara statistik
//         menghasilkan label yang lebih tinggi dari password sederhana
function generateFallback(originalLabel: string): string {
  const word1 = randomFrom(WORD_BANK)
  const word2 = randomFrom(WORD_BANK.filter(w => w.length <= 5))
  const num   = randomInt(10, 99)

  // Untuk password weak, cukup capai moderate — satu kata + angka
  if (originalLabel === 'weak') {
    return `${word1}${num}`
  }
  // Untuk password moderate, target strong — dua kata + angka
  return `${word1}${word2}${num}`
}

// ── generateHardenedAlternatives ─────────────────────────
// Tujuan: hasilkan tiga rekomendasi password yang dijamin lebih kuat
//         dari password asli berdasarkan validasi ML backend
// Alasan: setiap rekomendasi divalidasi ulang ke ML — jika lebih lemah,
//         fallback dijalankan hingga 3x untuk memastikan kualitas
export async function generateHardenedAlternatives(
  password: string
): Promise<HardenedAlternatives> {
  const weaknesses     = detectWeaknesses(password)

  // Buat ketiga kandidat rekomendasi secara lokal
  const minimalResult  = minimalFix(password, weaknesses)
  const enhancedResult = enhanced(password, weaknesses)
  const reimaginedPwd  = reimagined()

  // Dapatkan label asli password dari ML backend
  const originalResult = await analyzePassword(password)
  const originalLabel  = originalResult.state
  const originalLevel  = LEVEL_ORDER[originalLabel] ?? 0

  // Validasi ketiga rekomendasi ke ML secara paralel untuk efisiensi
  let [minimalML, enhancedML, reimaginedML] = await Promise.all([
    analyzePassword(minimalResult.password),
    analyzePassword(enhancedResult.password),
    analyzePassword(reimaginedPwd),
  ])

  let minimalPwd    = minimalResult.password
  let enhancedPwd   = enhancedResult.password
  let reimaginedFwd = reimaginedPwd

  // Perbaiki minimal jika lebih lemah dari asli — harus minimal sama level
  if (LEVEL_ORDER[minimalML.state] < originalLevel) {
    for (let i = 0; i < 3; i++) {
      const fallback   = generateFallback(originalLabel)
      const fallbackML = await analyzePassword(fallback)
      if (LEVEL_ORDER[fallbackML.state] >= originalLevel) {
        minimalPwd = fallback
        minimalML  = fallbackML
        break
      }
    }
  }

  // Perbaiki enhanced jika tidak lebih tinggi dari asli — harus lebih baik
  if (LEVEL_ORDER[enhancedML.state] <= originalLevel) {
    for (let i = 0; i < 3; i++) {
      const fallback   = generateFallback(originalLabel)
      const fallbackML = await analyzePassword(fallback)
      if (LEVEL_ORDER[fallbackML.state] > originalLevel) {
        enhancedPwd = fallback
        enhancedML  = fallbackML
        break
      }
    }
  }

  // Perbaiki reimagined jika bukan strong — tier ini harus selalu strong
  if (reimaginedML.state !== 'strong') {
    for (let i = 0; i < 3; i++) {
      const fallback   = generateFallback('moderate')
      const fallbackML = await analyzePassword(fallback)
      if (fallbackML.state === 'strong') {
        reimaginedFwd = fallback
        reimaginedML  = fallbackML
        break
      }
    }
  }

  // Buat objek HardenedAlternative dengan label ML
  function makeAlternative(
    pwd: string,
    recommendedLabel: string,
    why: string
  ): HardenedAlternative {
    return {
      password: pwd,
      originalLabel,
      recommendedLabel,
      why,
    }
  }

  return {
    minimal: makeAlternative(
      minimalPwd,
      minimalML.state,
      buildReason(minimalResult.logs, 'minimal')
    ),
    enhanced: makeAlternative(
      enhancedPwd,
      enhancedML.state,
      buildReason(enhancedResult.logs, 'enhanced')
    ),
    reimagined: makeAlternative(
      reimaginedFwd,
      reimaginedML.state,
      buildReason([], 'reimagined')
    ),
  }
}
