// Tiga tingkat kekuatan password
export type StrengthLevel = 'weak' | 'medium' | 'strong'

// Kontribusi satu fitur terhadap prediksi SHAP (mendukung/melawan label)
export interface ShapContribution {
  feature: string
  feature_label: string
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
  score: number              // 0-100
  state: StrengthLevel
  levelText: string          // "WEAK SECURITY LEVEL" dll
}
