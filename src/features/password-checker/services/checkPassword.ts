import type { PasswordCheckResult, SecurityIssue, ShapResult, StrengthLevel } from '../types'
import { calculateEntropy, calculateDiversity } from '../utils/entropy'
import { calculatePatternScore, isCommonPassword } from '../utils/patterns'
import { calculateCrackTimes } from '../utils/crackTime'
import { api } from '@/services/api'

// ── Rule-based Engine (Fallback) ───────────────────────────
// Tujuan: implementasi analisis password berbasis aturan sebagai
//         fallback ketika ML backend tidak tersedia

// ── getStrengthLevel ──────────────────────────────────────
// Tujuan: konversi skor numerik (0-100) menjadi label kekuatan
// Alasan: threshold 40 dan 70 dipilih berdasarkan distribusi skor
//         yang menghasilkan pembagian weak/moderate/strong yang merata
function getStrengthLevel(score: number): StrengthLevel {
  if (score < 40) return 'weak'
  if (score < 70) return 'moderate'
  return 'strong'
}

// ── generateIssues ────────────────────────────────────────
// Tujuan: hasilkan daftar temuan keamanan yang konsisten dengan label ML
// Alasan: tipe issue (bad/warn/good) dibatasi per state agar tidak
//         ada kontradiksi antara label ML dan pesan yang ditampilkan
function generateIssues(password: string, _score: number, state: string): SecurityIssue[] {
  // Untuk password strong — hanya tampilkan hal positif
  if (state === 'strong') {
    const notes: SecurityIssue[] = []
    if (password.length >= 16) {
      notes.push({ type: 'good', text: `Panjang sangat baik (${password.length} karakter)` })
    } else {
      notes.push({ type: 'good', text: 'Panjang memenuhi syarat minimum. Password lebih panjang tetap lebih disarankan untuk keamanan ekstra.' })
    }
    if (/[^a-zA-Z0-9]/.test(password))
      notes.push({ type: 'good', text: 'Karakter spesial terdeteksi' })
    if (/[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password))
      notes.push({ type: 'good', text: 'Kombinasi huruf besar, kecil, dan angka bagus' })
    return notes.slice(0, 3)
  }

  // Untuk password moderate — tampilkan peringatan saja, tanpa bad
  if (state === 'moderate') {
    const notes: SecurityIssue[] = []
    if (password.length < 12)
      notes.push({ type: 'warn', text: `Panjang sedang (${password.length} karakter) — idealnya 16+` })
    if (!/[^a-zA-Z0-9]/.test(password))
      notes.push({ type: 'warn', text: 'Tidak ada karakter spesial — tambahkan simbol untuk keamanan ekstra' })
    if (/19\d{2}|20[0-2]\d/.test(password))
      notes.push({ type: 'warn', text: 'Mengandung pola tahun — mudah ditebak penyerang' })
    if (!/[A-Z]/.test(password))
      notes.push({ type: 'warn', text: 'Tidak ada huruf kapital — tambahkan untuk keamanan ekstra' })
    return notes.slice(0, 3)
  }

  // Untuk password weak — semua tipe issue boleh muncul
  const notes: SecurityIssue[] = []
  const lower = password.toLowerCase()
  if (isCommonPassword(password))
    notes.push({ type: 'bad', text: 'Password ini ada di daftar password yang paling sering bocor' })
  if (password.length < 8)
    notes.push({ type: 'bad', text: `Terlalu pendek (${password.length} karakter) — minimal 8` })
  if (/qwerty|asdf|1234/.test(lower))
    notes.push({ type: 'bad', text: 'Mengandung pola keyboard yang mudah ditebak' })
  if (password.length >= 8 && password.length < 12)
    notes.push({ type: 'warn', text: `Panjang sedang (${password.length} karakter) — idealnya 16+` })
  if (/19\d{2}|20[0-2]\d/.test(password))
    notes.push({ type: 'warn', text: 'Mengandung pola tahun — mudah ditebak penyerang' })
  if (!/[^a-zA-Z0-9]/.test(password))
    notes.push({ type: 'warn', text: 'Tidak ada karakter spesial — tambahkan simbol untuk keamanan ekstra' })
  return notes.slice(0, 3)
}

// ── analyzeLocal ──────────────────────────────────────────
// Tujuan: analisis password sepenuhnya di sisi klien tanpa network request
// Alasan: dipakai sebagai fallback saat backend tidak tersedia
export function analyzeLocal(password: string): PasswordCheckResult {
  // Hitung ketiga metrik utama
  const entropyRaw   = calculateEntropy(password)
  // Normalisasi entropy ke skala 0-100 (80 bit dianggap maksimum)
  const entropyScore = Math.min(100, (entropyRaw / 80) * 100)
  const diversity    = calculateDiversity(password)
  const pattern      = calculatePatternScore(password)
  // Skor gabungan dengan bobot: entropy 40%, diversity 25%, pattern 35%
  const score        = Math.round(entropyScore * 0.40 + diversity * 0.25 + pattern * 0.35)
  const state        = getStrengthLevel(score)

  // Teks label untuk tampilan UI
  const levelText = {
    weak:     'WEAK SECURITY LEVEL',
    moderate: 'MODERATE SECURITY LEVEL',
    strong:   'STRONG SECURITY LEVEL',
  }[state]

  return {
    password,
    score,
    state,
    levelText,
    metrics: {
      entropy:   Math.round(entropyScore),
      diversity: Math.round(diversity),
      pattern:   Math.round(pattern),
    },
    crackTimes: calculateCrackTimes(password),
    issues:     generateIssues(password, score, state),
  }
}

// ── ML API ─────────────────────────────────────────────────

// ── analyzeFromAPI ────────────────────────────────────────
// Tujuan: kirim password ke ML backend dan terima hasil analisis
// Alasan: backend menggunakan XGBoost dengan 28 fitur untuk
//         klasifikasi yang lebih akurat dari rule-based lokal
async function analyzeFromAPI(password: string): Promise<PasswordCheckResult> {
  const { data } = await api.post('/analyze', { password })

  return {
    password,
    score:     data.score,
    state:     data.state,       // sudah di-map jadi 'moderate' di backend
    levelText: data.levelText,
    metrics:   data.metrics,
    crackTimes: data.crackTimes,
    issues:    data.issues,
  }
}

// ── analyzePassword ───────────────────────────────────────
// Tujuan: analisis kekuatan password — ML backend sebagai sumber utama,
//         rule-based sebagai fallback otomatis jika backend tidak tersedia
export async function analyzePassword(password: string): Promise<PasswordCheckResult> {
  try {
    // Coba ML backend dulu sebagai sumber utama
    return await analyzeFromAPI(password)
  } catch {
    // Backend mati atau timeout — pakai rule-based lokal
    console.warn('[analyzePassword] Backend tidak tersedia, pakai rule-based fallback')
    return analyzeLocal(password)
  }
}

// ── SHAP explanation ──────────────────────────────────────
// Tujuan: Kirim request ke /shap dan kembalikan kontribusi fitur.
// Alasan: Dipisah dari analyzePassword agar analisis utama tetap cepat.
export async function fetchShapExplanation(password: string): Promise<ShapResult> {
  const { data } = await api.post<ShapResult>('/shap', { password })
  return data
}
