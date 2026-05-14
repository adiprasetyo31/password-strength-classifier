export const SYMBOLS = '!@#$%^&*'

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

export const LEET_MAP: Record<string, string> = {
  a: '@', e: '3', i: '1', o: '0', s: '$', t: '7',
}

export const KEYBOARD_PATTERNS = [
  'qwerty', 'asdf', 'zxcv', '1234', 'abcd',
  'qazwsx', 'zxcvbn', '123456', '12345678',
  'poiuyt', 'mnbvcx', '09876', 'qwert',
]

export const COMMON_PASSWORDS = [
  'password', '123456', 'qwerty', 'admin', 'letmein',
  'welcome', 'monkey', 'dragon', 'iloveyou', 'abc123',
  'password1', 'password123', 'sunshine', 'princess',
]

export function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function randomSymbol(): string {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
}
