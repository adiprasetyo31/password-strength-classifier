import type { PasswordCheckResult, SecurityIssue, StrengthLevel } from '../types'
import { calculateEntropy, calculateDiversity } from '../utils/entropy'
import { calculatePatternScore, isCommonPassword } from '../utils/patterns'
import { calculateCrackTimes } from '../utils/crackTime'
import { api } from '@/services/api'

// ── Rule-based (fallback) ──────────────────────────────────

function getStrengthLevel(score: number): StrengthLevel {
  if (score < 40) return 'weak'
  if (score < 70) return 'moderate'
  return 'strong'
}

function generateIssues(password: string, score: number): SecurityIssue[] {
  const issues: SecurityIssue[] = []
  const lower = password.toLowerCase()

  if (isCommonPassword(password))
    issues.push({ type: 'bad', text: 'Password ini ada di daftar password yang paling sering bocor' })
  if (password.length < 8)
    issues.push({ type: 'bad', text: `Terlalu pendek (${password.length} karakter) — minimal 8` })
  if (/qwerty|asdf|1234/.test(lower))
    issues.push({ type: 'bad', text: 'Mengandung pola keyboard yang mudah ditebak' })
  if (password.length >= 8 && password.length < 12)
    issues.push({ type: 'warn', text: `Panjang sedang (${password.length} karakter) — idealnya 16+` })
  if (/19\d{2}|20[0-2]\d/.test(password))
    issues.push({ type: 'warn', text: 'Mengandung pola tahun — mudah ditebak penyerang' })
  if (!/[^a-zA-Z0-9]/.test(password))
    issues.push({ type: 'warn', text: 'Tidak ada karakter spesial — tambahkan simbol untuk keamanan ekstra' })
  if (score >= 70) {
    if (password.length >= 16)
      issues.push({ type: 'good', text: `Panjang sangat baik (${password.length} karakter)` })
    if (/[^a-zA-Z0-9]/.test(password))
      issues.push({ type: 'good', text: 'Karakter spesial terdeteksi' })
    if (/[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password))
      issues.push({ type: 'good', text: 'Kombinasi huruf besar, kecil, dan angka bagus' })
  }

  return issues.slice(0, 3)
}

export function analyzeLocal(password: string): PasswordCheckResult {
  const entropyRaw   = calculateEntropy(password)
  const entropyScore = Math.min(100, (entropyRaw / 80) * 100)
  const diversity    = calculateDiversity(password)
  const pattern      = calculatePatternScore(password)
  const score        = Math.round(entropyScore * 0.40 + diversity * 0.25 + pattern * 0.35)
  const state        = getStrengthLevel(score)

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
    issues:     generateIssues(password, score),
  }
}

// ── ML API ─────────────────────────────────────────────────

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

// ── Fungsi utama — dipanggil dari UI ───────────────────────
// Coba API dulu, kalau gagal pakai rule-based
export async function analyzePassword(password: string): Promise<PasswordCheckResult> {
  try {
    return await analyzeFromAPI(password)
  } catch {
    console.warn('[analyzePassword] Backend tidak tersedia, pakai rule-based fallback')
    return analyzeLocal(password)
  }
}