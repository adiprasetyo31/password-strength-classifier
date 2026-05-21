import { COMMON_PASSWORDS, KEYBOARD_PATTERNS } from './wordbank'
import { analyzeLocal } from '../services/checkPassword'

// ── PasswordWeaknesses ────────────────────────────────────
// Tujuan: deskripsi 15 kelemahan yang dapat dideteksi dari sebuah password
// Alasan: dipisah dari fungsi transformasi agar setiap fungsi bisa
//         memilih kelemahan mana yang relevan untuk diperbaiki
export interface PasswordWeaknesses {
  tooShort:        boolean
  isCommon:        boolean
  noUppercase:     boolean
  noSymbol:        boolean
  noDigit:         boolean
  hasKeyboardWalk: boolean
  hasYear:         boolean
  hasRepeated:     boolean
  lowDiversity:    boolean
  lowEntropy:      boolean
  isWordPlusDigit: boolean
  isAllDigits:     boolean
  isAllLetters:    boolean
  isNamePlusYear:  boolean
  hasShortRepeat:  boolean
}

// ── TransformLog ──────────────────────────────────────────
// Tujuan: catat transformasi apa saja yang diterapkan pada password
//         agar buildReason bisa menghasilkan alasan yang spesifik
export type TransformLog =
  | 'applied_leet'
  | 'added_symbol'
  | 'added_uppercase'
  | 'added_digit'
  | 'extended_length'
  | 'removed_year'
  | 'removed_repeat'
  | 'removed_keyboard'
  | 'added_prefix_suffix'
  | 'capitalized'
  | 'replaced_weak_base'

// ── detectWeaknesses ──────────────────────────────────────
// Tujuan: analisis password dan kembalikan 15 flag kelemahan
// Alasan: dipakai oleh transforms.ts untuk menentukan perbaikan
//         yang paling relevan untuk setiap tier rekomendasi
export function detectWeaknesses(password: string): PasswordWeaknesses {
  const lower  = password.toLowerCase()
  // Pakai analyzeLocal untuk mendapatkan metrik entropy
  const result = analyzeLocal(password)

  // Hitung jumlah tipe karakter yang berbeda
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
    hasKeyboardWalk: KEYBOARD_PATTERNS.some(p => lower.includes(p)),
    hasYear:         /19\d{2}|20[0-2]\d/.test(password),
    hasRepeated:     /(.)\1{2,}/.test(password),
    lowDiversity:    charTypes <= 2,
    lowEntropy:      result.metrics.entropy < 40,
    isWordPlusDigit: /^[a-zA-Z]+\d+$/.test(password) || /^\d+[a-zA-Z]+$/.test(password),
    isAllDigits:     /^\d+$/.test(password),
    isAllLetters:    /^[a-zA-Z]+$/.test(password),
    isNamePlusYear:  /^[a-zA-Z]+(?:19|20)\d{2}$/.test(password),
    hasShortRepeat:  /^(.{2,4})\1+$/.test(password),
  }
}

// ── buildReason ───────────────────────────────────────────
// Tujuan: ubah daftar TransformLog menjadi kalimat alasan yang
//         dapat dibaca pengguna untuk menjelaskan perubahan yang dibuat
export function buildReason(
  logs: TransformLog[],
  tier: 'minimal' | 'enhanced' | 'reimagined'
): string {
  // Reimagined tidak memiliki hubungan dengan password asli
  if (tier === 'reimagined') {
    return 'Passphrase baru berbasis kata acak. Tidak ada hubungan dengan password lama — kombinasi yang jauh lebih sulit diprediksi oleh penyerang.'
  }

  // Peta log ke deskripsi yang dapat dibaca pengguna
  const descriptions: Record<TransformLog, string> = {
    applied_leet:        'penggantian karakter dengan leetspeak',
    added_symbol:        'penambahan simbol',
    added_uppercase:     'penambahan huruf kapital',
    added_digit:         'penambahan angka',
    extended_length:     'perpanjangan panjang password',
    removed_year:        'penghapusan pola tahun',
    removed_repeat:      'penghapusan karakter berulang',
    removed_keyboard:    'penghapusan pola keyboard',
    added_prefix_suffix: 'penambahan simbol di awal dan akhir',
    capitalized:         'kapitalisasi huruf pertama',
    replaced_weak_base:  'penggantian base password yang terlalu lemah dengan kata yang lebih kuat',
  }

  // Hapus 'capitalized' dari deskripsi karena terlalu teknis untuk ditampilkan
  const actions = logs
    .filter(log => log !== 'capitalized')
    .map(log => descriptions[log])

  if (actions.length === 0) {
    return tier === 'minimal'
      ? 'Versi yang sedikit diperkuat dari password asli kamu.'
      : 'Versi yang diperkuat dengan simbol dan struktur yang lebih kompleks.'
  }

  const suffix = tier === 'minimal'
    ? ' Base word dipertahankan agar mudah diingat.'
    : ' Struktur berubah tapi masih bisa dikenali.'

  return `Perbaikan dengan ${actions.join(', ')}.${suffix}`
}
