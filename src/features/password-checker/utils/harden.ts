import { analyzePassword } from '../services/checkPassword'
import type { HardenedAlternative, HardenedAlternatives } from '../types'

// Leetspeak substitution map
const LEET_MAP: Record<string, string> = {
  a: '@', e: '3', i: '1', o: '0', s: '$', t: '7',
}

// Word bank untuk reimagined passphrase
const WORD_BANK = [
  'Quantum', 'Crystal', 'Phoenix', 'Vortex', 'Nebula', 'Cipher',
  'Kinetic', 'Prism', 'Ember', 'Frost', 'Solar', 'Nova',
  'Thunder', 'Velvet', 'Mirror', 'Orbit', 'Summit', 'Harbor',
]

const SYMBOLS = '!@#$%^&*'

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomSymbol(): string {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
}

// ── Tier 1: Minimal Fix ──
// Terapkan leetspeak ke ~50% karakter yang applicable
// Tambah simbol dan tahun di akhir kalau belum ada
function minimalFix(password: string): string {
  let result = ''

  for (const char of password) {
    const lower = char.toLowerCase()
    if (LEET_MAP[lower] && Math.random() > 0.5) {
      result += LEET_MAP[lower]
    } else if (char === lower && /[a-z]/.test(char) && Math.random() > 0.7) {
      result += char.toUpperCase()
    } else {
      result += char
    }
  }

  // Tambah simbol kalau belum ada
  if (!/[!@#$%^&*]/.test(result)) result += randomSymbol()

  // Tambah tahun kalau belum ada angka 4 digit
  if (!/\d{4}/.test(result)) result += '2026'

  return result
}

// ── Tier 2: Enhanced ──
// Capitalize base word + tambah simbol acak di awal dan akhir
function enhanced(password: string): string {
  const base =
    password.charAt(0).toUpperCase() + password.slice(1).toLowerCase()

  const prefix = randomSymbol()
  const suffix = `${randomSymbol()}${randomInt(10, 99)}${randomSymbol()}`

  return `${prefix}${base}${suffix}`
}

// ── Tier 3: Reimagined ──
// Diceware-style passphrase: 3 kata + simbol + angka
function reimagined(): string {
  const word1 = randomFrom(WORD_BANK)
  const word2 = randomFrom(WORD_BANK)
  const sep   = randomSymbol()
  const num   = randomInt(10, 99)

  return `${word1}${sep}${word2}${sep}${num}`
}

// ── Main function ──
export function generateHardenedAlternatives(
  password: string
): HardenedAlternatives {
  const originalScore = analyzePassword(password).score

  const minimalPwd    = minimalFix(password)
  const enhancedPwd   = enhanced(password)
  const reimaginedPwd = reimagined()

  function makeAlternative(
    pwd: string,
    why: string
  ): HardenedAlternative {
    const score = analyzePassword(pwd).score
    return {
      password: pwd,
      score,
      boost: Math.max(0, score - originalScore),
      why,
    }
  }

  return {
    minimal: makeAlternative(
      minimalPwd,
      'Leetspeak substitution + simbol. Perubahan minimal, masih mudah diingat.'
    ),
    enhanced: makeAlternative(
      enhancedPwd,
      'Simbol acak di awal dan akhir. Keseimbangan antara kekuatan dan kemudahan.'
    ),
    reimagined: makeAlternative(
      reimaginedPwd,
      'Diceware passphrase — kombinasi kata tak terduga. Entropy tertinggi.'
    ),
  }
}