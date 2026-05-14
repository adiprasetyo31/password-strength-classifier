import { analyzeLocal } from '../services/checkPassword'
import type { HardenedAlternative, HardenedAlternatives } from '../types'

// ── Konstanta ──────────────────────────────────────────────
const SYMBOLS = '!@#$%^&*'
const WORD_BANK = [
  'Quantum', 'Crystal', 'Phoenix', 'Vortex', 'Nebula', 'Cipher',
  'Kinetic', 'Prism', 'Ember', 'Frost', 'Solar', 'Nova',
  'Thunder', 'Velvet', 'Mirror', 'Orbit', 'Summit', 'Harbor',
]
const LEET_MAP: Record<string, string> = {
  a: '@', e: '3', i: '1', o: '0', s: '$', t: '7',
}

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function randomSymbol(): string {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
}

// ── Deteksi kelemahan ──────────────────────────────────────
interface PasswordWeaknesses {
  tooShort: boolean
  isCommon: boolean
  noUppercase: boolean
  noSymbol: boolean
  noDigit: boolean
  hasKeyboardWalk: boolean
  hasYear: boolean
  hasRepeated: boolean
  lowDiversity: boolean
  lowEntropy: boolean
}

const COMMON_PASSWORDS = [
  'password', '123456', 'qwerty', 'admin', 'letmein',
  'welcome', 'monkey', 'dragon', 'iloveyou', 'abc123',
  'password1', 'password123', 'sunshine', 'princess',
]

function detectWeaknesses(password: string): PasswordWeaknesses {
  const lower = password.toLowerCase()
  const result = analyzeLocal(password)

  const charTypes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length

  return {
    tooShort:        password.length < 8,
    isCommon:        COMMON_PASSWORDS.some(p =>
                       lower === p || lower === p + '123' || lower === p + '1'
                     ),
    noUppercase:     !/[A-Z]/.test(password),
    noSymbol:        !/[^a-zA-Z0-9]/.test(password),
    noDigit:         !/[0-9]/.test(password),
    hasKeyboardWalk: /qwerty|asdf|zxcv|1234|abcd/.test(lower),
    hasYear:         /19\d{2}|20[0-2]\d/.test(password),
    hasRepeated:     /(.)\1{2,}/.test(password),
    lowDiversity:    charTypes <= 2,
    lowEntropy:      result.metrics.entropy < 40,
  }
}

// ── Buat alasan spesifik per password ─────────────────────
function buildReason(weaknesses: PasswordWeaknesses, tier: 'minimal' | 'enhanced' | 'reimagined'): string {
  const fixed: string[] = []

  if (tier === 'minimal') {
    if (weaknesses.isCommon)        fixed.push('mengganti karakter dengan leetspeak')
    if (weaknesses.noSymbol)        fixed.push('menambahkan simbol')
    if (weaknesses.noUppercase)     fixed.push('menambahkan huruf kapital')
    if (weaknesses.tooShort)        fixed.push('memperpanjang password')
    if (weaknesses.hasYear)         fixed.push('menghapus pola tahun')
    return fixed.length > 0
      ? `Perbaikan minimal dengan ${fixed.join(', ')}. Base word dipertahankan agar mudah diingat.`
      : 'Versi yang sedikit diperkuat dari password asli kamu.'
  }

  if (tier === 'enhanced') {
    if (weaknesses.hasKeyboardWalk) fixed.push('menghilangkan pola keyboard')
    if (weaknesses.hasRepeated)     fixed.push('menghilangkan karakter berulang')
    if (weaknesses.lowDiversity)    fixed.push('menambah keberagaman karakter')
    if (weaknesses.noSymbol)        fixed.push('simbol di awal dan akhir')
    if (weaknesses.noUppercase)     fixed.push('kapitalisasi')
    return fixed.length > 0
      ? `Perbaikan menyeluruh: ${fixed.join(', ')}. Struktur berubah tapi masih bisa dikenali.`
      : 'Versi yang diperkuat dengan simbol dan struktur yang lebih kompleks.'
  }

  // reimagined
  return 'Passphrase baru berbasis kata acak. Tidak ada hubungan dengan password lama — entropy tertinggi dan sangat sulit ditebak.'
}

// ── Tier 1: Minimal Fix ────────────────────────────────────
// Perbaiki kelemahan paling kritis, pertahankan base word
function minimalFix(password: string, weaknesses: PasswordWeaknesses): string {
  let result = password

  // Kalau common password, paksa leetspeak di semua karakter yang bisa
  if (weaknesses.isCommon || weaknesses.lowEntropy) {
    result = ''
    for (const char of password) {
      const lower = char.toLowerCase()
      result += LEET_MAP[lower] ?? char
    }
  }

  // Hapus pola tahun dan ganti dengan angka acak
  if (weaknesses.hasYear) {
    result = result.replace(/19\d{2}|20[0-2]\d/, String(randomInt(10, 99)))
  }

  // Tambah uppercase kalau tidak ada
  if (weaknesses.noUppercase) {
    result = result.charAt(0).toUpperCase() + result.slice(1)
  }

  if (!/[^a-zA-Z0-9]/.test(result)) {
    result = result + randomSymbol()
  }

  // Perpanjang kalau terlalu pendek
  if (weaknesses.tooShort) {
    result = result + randomSymbol() + randomInt(10, 99)
  }

  return result
}

// ── Tier 2: Enhanced ──────────────────────────────────────
// Perbaiki semua kelemahan, struktur berubah tapi masih dikenali
function enhanced(password: string, weaknesses: PasswordWeaknesses): string {
  let base = password

  // Hapus pola keyboard walk — ganti dengan leetspeak
  if (weaknesses.hasKeyboardWalk) {
    base = ''
    for (const char of password) {
      const lower = char.toLowerCase()
      base += LEET_MAP[lower] ?? char
    }
  }

  // Hapus karakter berulang — ambil unique
  if (weaknesses.hasRepeated) {
    base = base.replace(/(.)\1{2,}/g, '$1$1')
  }

  // Hapus pola tahun
  if (weaknesses.hasYear) {
    base = base.replace(/19\d{2}|20[0-2]\d/, '')
  }

  base = base.replace(/^[^a-zA-Z0-9]+/, '')
  base = base.replace(/[^a-zA-Z0-9]+$/, '')
  base = base.charAt(0).toUpperCase() + base.slice(1).toLowerCase()

  // Tambah simbol dan angka di awal dan akhir
  const prefix = randomSymbol()
  const suffix = `${randomSymbol()}${randomInt(10, 99)}`

  return `${prefix}${base}${suffix}`
}

// ── Tier 3: Reimagined ────────────────────────────────────
// Passphrase baru — tidak ada hubungan dengan password lama
function reimagined(): string {
  const shortWords = WORD_BANK.filter(w => w.length <= 6)
  const word1 = randomFrom(shortWords)
  const word2 = randomFrom(shortWords)
  const word3 = randomFrom(shortWords)
  const sep   = randomSymbol()
  const num   = randomInt(10, 99)

  return `${word1}${sep}${word2}${sep}${word3}${sep}${num}`
}

// ── Main function ──────────────────────────────────────────
export function generateHardenedAlternatives(
  password: string
): HardenedAlternatives {
  const originalScore = analyzeLocal(password).score
  const weaknesses    = detectWeaknesses(password)

  function makeAlternative(
    pwd: string,
    tier: 'minimal' | 'enhanced' | 'reimagined'
  ): HardenedAlternative {
    const score = analyzeLocal(pwd).score
    return {
      password: pwd,
      score,
      boost: Math.max(0, score - originalScore),
      why: buildReason(weaknesses, tier),
    }
  }

  return {
    minimal:    makeAlternative(minimalFix(password, weaknesses),  'minimal'),
    enhanced:   makeAlternative(enhanced(password, weaknesses),    'enhanced'),
    reimagined: makeAlternative(reimagined(),                      'reimagined'),
  }
}