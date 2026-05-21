// ── SYMBOLS ───────────────────────────────────────────────
// Tujuan: kumpulan simbol yang aman dipakai dalam password rekomendasi
// Alasan: dipilih simbol yang ada di keyboard standar dan mudah diketik
export const SYMBOLS = '!@#$%^&*'

// ── WORD_BANK ─────────────────────────────────────────────
// Tujuan: daftar kata Indonesia yang dipakai untuk membuat passphrase
// Alasan: kata-kata natural lebih mudah diingat dibanding karakter acak,
//         dikategorikan agar distribusinya beragam dan tidak terlalu teknis
export const WORD_BANK = [
  // Alam
  'Hujan', 'Langit', 'Bintang', 'Bulan', 'Angin', 'Laut',
  'Gunung', 'Hutan', 'Sungai', 'Matahari',
  // Warna
  'Merah', 'Biru', 'Hijau', 'Emas', 'Perak',
  // Hewan
  'Elang', 'Harimau', 'Singa', 'Kuda', 'Naga',
  // Umum konkret
  'Kunci', 'Pintu', 'Jalan', 'Pohon', 'Api',
  'Buku', 'Cahya', 'Badai', 'Kilat', 'Fajar',
]

// ── LEET_MAP ──────────────────────────────────────────────
// Tujuan: peta substitusi karakter untuk transformasi leetspeak
// Alasan: hanya karakter yang memiliki substitusi visual yang jelas
//         agar hasil tetap terbaca oleh pengguna
export const LEET_MAP: Record<string, string> = {
  a: '@', e: '3', i: '1', o: '0', s: '$', t: '7',
}

// ── KEYBOARD_PATTERNS ─────────────────────────────────────
// Tujuan: daftar pola keyboard yang sering dipakai sebagai password
//         dan harus dideteksi sebagai kelemahan
export const KEYBOARD_PATTERNS = [
  'qwerty', 'asdf', 'zxcv', '1234', 'abcd',
  'qazwsx', 'zxcvbn', '123456', '12345678',
  'poiuyt', 'mnbvcx', '09876', 'qwert',
]

// ── COMMON_PASSWORDS ──────────────────────────────────────
// Tujuan: daftar password yang paling sering bocor dalam data breach
//         dan harus langsung ditandai sebagai weak
export const COMMON_PASSWORDS = [
  'password', '123456', 'qwerty', 'admin', 'letmein',
  'welcome', 'monkey', 'dragon', 'iloveyou', 'abc123',
  'password1', 'password123', 'sunshine', 'princess',
]

// ── randomFrom ────────────────────────────────────────────
// Tujuan: pilih satu elemen acak dari array
export function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// ── randomInt ─────────────────────────────────────────────
// Tujuan: hasilkan angka bulat acak dalam rentang min-max (inklusif)
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// ── randomSymbol ──────────────────────────────────────────
// Tujuan: pilih satu simbol acak dari SYMBOLS
export function randomSymbol(): string {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
}
