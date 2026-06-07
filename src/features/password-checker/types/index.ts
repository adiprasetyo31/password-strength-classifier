// Tiga tingkat kekuatan password
export type StrengthLevel = 'weak' | 'moderate' | 'strong'

// Breakdown 3 metrik (masing-masing 0-100)
export interface SecurityMetrics {
  entropy: number      // seberapa banyak variasi karakter
  diversity: number    // seberapa beragam tipe karakter
  pattern: number      // seberapa bebas dari pola mudah ditebak
}

// Estimasi waktu crack untuk 3 tier hardware (dalam detik)
export interface CrackTimes {
  consumer: number      // RTX 4090 biasa
  enterprise: number    // cluster 100 GPU
  nationState: number   // botnet skala negara
}

// Satu temuan dari analisa (masalah atau pujian)
export interface SecurityIssue {
  type: 'bad' | 'warn' | 'good'
  text: string
}

// Kontribusi satu fitur terhadap prediksi SHAP (mendukung/melawan label)
export interface ShapContribution {
  feature: string
  value: number
  direction: 'supports' | 'opposes'
}

// Hasil penjelasan SHAP — label, confidence, dan breakdown kontribusi fitur
export interface ShapResult {
  label: StrengthLevel
  confidence: number
  probabilities: Record<StrengthLevel, number>
  contributions: ShapContribution[]
}

// Hasil lengkap analisa — ini yang dikembalikan ke UI
export interface PasswordCheckResult {
  password: string
  score: number              // 0-100
  state: StrengthLevel
  levelText: string          // "WEAK SECURITY LEVEL" dll
  metrics: SecurityMetrics
  crackTimes: CrackTimes
  issues: SecurityIssue[]
}
