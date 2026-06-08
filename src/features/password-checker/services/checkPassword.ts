import type { PasswordCheckResult, ShapResult } from '../types'
import { api } from '@/services/api'

// ── analyzePassword ────────────────────────────────────────
// Tujuan: Klasifikasikan password menggunakan ML backend.
// Alasan: Sistem hanya mengandalkan model ML — tidak ada fallback
//         rule-based karena fokus penelitian ada pada model itu sendiri.
//         Jika backend mati, error dilempar ke pemanggil untuk ditangani
//         dengan pesan yang jelas, bukan hasil dari sistem yang berbeda.
export async function analyzePassword(password: string): Promise<PasswordCheckResult> {
  const { data } = await api.post<PasswordCheckResult>('/analyze', { password })
  return data
}

// ── SHAP explanation ──────────────────────────────────────
// Tujuan: Kirim request ke /shap dan kembalikan kontribusi fitur.
// Alasan: Dipisah dari analyzePassword agar analisis utama tetap cepat.
export async function fetchShapExplanation(password: string): Promise<ShapResult> {
  const { data } = await api.post<ShapResult>('/shap', { password })
  return data
}
