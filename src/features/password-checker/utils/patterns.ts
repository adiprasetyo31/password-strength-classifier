// ── COMMON_PASSWORDS ──────────────────────────────────────
// Tujuan: blacklist password yang paling sering bocor dalam data breach
const COMMON_PASSWORDS = [
  'password', '123456', 'qwerty', 'admin', 'letmein',
  'welcome', 'monkey', 'dragon', 'iloveyou', 'abc123',
  'password1', 'password123', 'sunshine', 'princess',
]

// ── KEYBOARD_PATTERNS ─────────────────────────────────────
// Tujuan: pola keyboard yang mudah ditebak dan harus dikenali sebagai kelemahan
const KEYBOARD_PATTERNS = [
  'qwerty', 'asdf', 'zxcv', '1234', 'abcd', 'qwertyuiop',
]

// ── calculatePatternScore ─────────────────────────────────
// Tujuan: beri penalti pada skor berdasarkan pola yang mudah ditebak (0-100)
export function calculatePatternScore(password: string): number {
  if (!password) return 0

  const lower = password.toLowerCase()
  let score = 100

  // Penalti: mengandung password umum
  for (const common of COMMON_PASSWORDS) {
    if (lower.includes(common)) { score -= 50; break }
  }

  // Penalti: pola keyboard (qwerty, asdf, dll)
  for (const pattern of KEYBOARD_PATTERNS) {
    if (lower.includes(pattern)) { score -= 30; break }
  }

  // Penalti: karakter berurutan (abc, 123)
  for (let i = 0; i < password.length - 2; i++) {
    const a = password.charCodeAt(i)
    const b = password.charCodeAt(i + 1)
    const c = password.charCodeAt(i + 2)
    if (b - a === 1 && c - b === 1) score -= 10
  }

  // Penalti: karakter berulang (aaa, 111)
  for (let i = 0; i < password.length - 2; i++) {
    if (password[i] === password[i + 1] &&
        password[i + 1] === password[i + 2]) score -= 15
  }

  // Penalti: mengandung tahun (1990-2029)
  if (/19\d{2}|20[0-2]\d/.test(password)) score -= 15

  return Math.max(0, score)
}

// ── isCommonPassword ──────────────────────────────────────
// Tujuan: cek apakah password termasuk dalam blacklist password umum
export function isCommonPassword(password: string): boolean {
  const lower = password.toLowerCase()
  return COMMON_PASSWORDS.some(
    (p) => lower === p || lower === p + '123' || lower === p + '1'
  )
}