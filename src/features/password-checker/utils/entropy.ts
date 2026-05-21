// ── calculateEntropy ──────────────────────────────────────
// Tujuan: hitung entropi Shannon password dalam bit
// Hitung berapa "bit" entropy sebuah password — semakin tinggi semakin sulit ditebak
export function calculateEntropy(password: string): number {
  if (!password) return 0

  // Hitung ukuran "alfabet" yang digunakan
  let charsetSize = 0
  if (/[a-z]/.test(password)) charsetSize += 26  // huruf kecil
  if (/[A-Z]/.test(password)) charsetSize += 26  // huruf besar
  if (/[0-9]/.test(password)) charsetSize += 10  // angka
  if (/[^a-zA-Z0-9]/.test(password)) charsetSize += 32  // simbol

  if (charsetSize === 0) return 0

  // Rumus Shannon entropy: panjang × log2(ukuran alfabet)
  return password.length * Math.log2(charsetSize)
}

// ── calculateDiversity ────────────────────────────────────
// Tujuan: ukur keberagaman tipe karakter dan keunikan karakter (0-100)
export function calculateDiversity(password: string): number {
  if (!password) return 0

  let types = 0
  if (/[a-z]/.test(password)) types++
  if (/[A-Z]/.test(password)) types++
  if (/[0-9]/.test(password)) types++
  if (/[^a-zA-Z0-9]/.test(password)) types++

  // Bonus untuk karakter yang benar-benar unik
  const uniqueChars = new Set(password).size
  const uniquenessRatio = uniqueChars / password.length

  return Math.min(100, (types / 4) * 70 + uniquenessRatio * 30)
}