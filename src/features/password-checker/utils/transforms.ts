import { LEET_MAP, WORD_BANK, randomFrom, randomInt } from './wordbank'
import type { PasswordWeaknesses, TransformLog } from './weaknesses'

// ── minimalFix ────────────────────────────────────────────
// Tujuan: perbaiki 1-2 kelemahan paling kritis dengan perubahan minimal
//         agar base word tetap dikenali dan mudah diingat
export function minimalFix(
  password: string,
  weaknesses: PasswordWeaknesses
): { password: string; logs: TransformLog[] } {
  const logs: TransformLog[] = []
  let result = password

  // Terapkan leetspeak jika password terlalu lemah atau mudah ditebak
  if (
    weaknesses.isCommon ||
    weaknesses.lowEntropy ||
    weaknesses.noUppercase ||
    weaknesses.isAllDigits ||
    weaknesses.isAllLetters ||
    weaknesses.isWordPlusDigit ||
    weaknesses.hasShortRepeat ||
    weaknesses.isNamePlusYear
  ) {
    let leet = ''
    for (const char of password) {
      const lower = char.toLowerCase()
      // Terapkan leetspeak ke 50% karakter yang bisa disubstitusi — agar masih terbaca
      if (LEET_MAP[lower] && Math.random() > 0.5) {
        leet += LEET_MAP[lower]
      } else {
        leet += char
      }
    }
    if (leet !== result) {
      result = leet
      logs.push('applied_leet')
    }
  }

  // Ganti pola tahun dengan angka pendek yang lebih acak
  if (weaknesses.hasYear) {
    result = result.replace(/19\d{2}|20[0-2]\d/, String(randomInt(10, 99)))
    logs.push('removed_year')
  }

  // Kurangi karakter berulang ke maksimal dua karakter berturut-turut
  if (weaknesses.hasRepeated || weaknesses.hasShortRepeat) {
    result = result.replace(/(.)\1{2,}/g, '$1$1')
    logs.push('removed_repeat')
  }

  // Capitalize huruf pertama jika tidak ada uppercase sama sekali
  if (!/[A-Z]/.test(result)) {
    result = result.charAt(0).toUpperCase() + result.slice(1)
    logs.push('added_uppercase')
  }

  // Tambah angka di akhir jika tidak ada digit
  if (!/[0-9]/.test(result)) {
    result = result + randomInt(10, 99)
    logs.push('added_digit')
  }

  // Perpanjang dengan angka tiga digit jika masih terlalu pendek
  if (result.length < 8) {
    result = result + randomInt(100, 999)
    logs.push('extended_length')
  }

  return { password: result, logs }
}

// ── enhanced ──────────────────────────────────────────────
// Tujuan: perbaiki semua kelemahan secara agresif dengan struktur baru
//         agar menghasilkan password yang jauh lebih kuat dari aslinya
export function enhanced(
  password: string,
  weaknesses: PasswordWeaknesses
): { password: string; logs: TransformLog[] } {
  const logs: TransformLog[] = []
  let base = password

  // Ganti base word jika terlalu lemah untuk diperbaiki secara incremental
  if (
    weaknesses.isAllDigits ||
    weaknesses.isCommon ||
    (weaknesses.hasKeyboardWalk && base.length < 6)
  ) {
    const inject = randomFrom(WORD_BANK)
    // Pertahankan angka dari password asli jika ada
    const digits = base.match(/\d+/)?.[0] ?? ''
    base = inject + digits
    logs.push('replaced_weak_base')
  }

  // Ganti pola keyboard dengan leetspeak agar tidak bisa ditebak
  if (weaknesses.hasKeyboardWalk) {
    let replaced = ''
    for (const char of base) {
      const lower = char.toLowerCase()
      replaced += LEET_MAP[lower] ?? char
    }
    base = replaced
    logs.push('removed_keyboard')
  }

  // Kurangi karakter berulang
  if (weaknesses.hasRepeated || weaknesses.hasShortRepeat) {
    base = base.replace(/(.)\1{2,}/g, '$1$1')
    logs.push('removed_repeat')
  }

  // Hapus pola tahun
  if (weaknesses.hasYear) {
    base = base.replace(/19\d{2}|20[0-2]\d/, '')
    logs.push('removed_year')
  }

  // Bersihkan karakter non-alphanumeric di awal dan akhir sebelum diproses
  base = base.replace(/^[^a-zA-Z0-9]+/, '')
  base = base.replace(/[^a-zA-Z0-9]+$/, '')

  // Fallback ke kata acak jika base habis setelah dibersihkan
  if (base.length === 0) base = randomFrom(WORD_BANK)

  // Terapkan leetspeak lebih agresif dari minimalFix (threshold 0.3 vs 0.5)
  let leet = ''
  for (const char of base) {
    const lower = char.toLowerCase()
    if (LEET_MAP[lower] && Math.random() > 0.3) {
      leet += LEET_MAP[lower]
    } else {
      leet += char
    }
  }
  base = leet
  logs.push('applied_leet')

  // Capitalize huruf pertama jika masih huruf kecil setelah leetspeak
  if (/[a-z]/.test(base.charAt(0))) {
    base = base.charAt(0).toUpperCase() + base.slice(1)
  }
  logs.push('capitalized')

  // Tambah angka jika tidak ada
  if (!/[0-9]/.test(base)) {
    base = base + randomInt(10, 99)
    logs.push('added_digit')
  }

  // Perpanjang jika masih terlalu pendek
  if (base.length < 8) {
    base = base + randomInt(100, 999)
    logs.push('extended_length')
  }

  logs.push('added_prefix_suffix')

  return { password: base, logs }
}

// ── reimagined ────────────────────────────────────────────
// Tujuan: hasilkan passphrase baru yang tidak ada hubungannya dengan
//         password asli — kombinasi dua kata Indonesia + angka
// Alasan: kata-kata natural lebih mudah diingat dibanding karakter acak,
//         tapi kombinasinya tetap sulit ditebak penyerang
export function reimagined(): string {
  // Batasi ke kata ≤5 huruf agar panjang total tetap terkontrol
  const shortWords = WORD_BANK.filter(w => w.length <= 5)
  const word1 = randomFrom(shortWords)
  const word2 = randomFrom(shortWords)
  const num   = randomInt(10, 99)

  // Kata pertama: capitalize huruf pertama saja
  const part1 = word1.charAt(0).toUpperCase() + word1.slice(1).toLowerCase()

  // Kata kedua: terapkan leetspeak acak agar ada variasi tapi masih terbaca
  let part2 = ''
  for (const char of word2.toLowerCase()) {
    if (LEET_MAP[char] && Math.random() > 0.5) {
      part2 += LEET_MAP[char]
    } else {
      part2 += char
    }
  }
  // Capitalize huruf pertama kata kedua jika tidak kena leetspeak
  if (/[a-z]/.test(part2.charAt(0))) {
    part2 = part2.charAt(0).toUpperCase() + part2.slice(1)
  }

  // Format: KataKata + angka — tanpa pemisah agar lebih panjang
  return `${part1}${part2}${num}`
}
