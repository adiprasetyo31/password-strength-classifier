import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { cn } from '@/lib/utils'
import { fetchShapExplanation } from '../services/checkPassword'
import type { ShapResult, StrengthLevel } from '../types'

interface ShapExplainerProps {
  password: string
  className?: string
}

// ── FEATURE_LABELS ────────────────────────────────────────
// Tujuan: terjemahkan nama kolom fitur (bahasa training) ke label Bahasa Indonesia
// Alasan: nama mentah seperti "ix_length_entropy" tidak ramah-pengguna di UI
const FEATURE_LABELS: Record<string, string> = {
  length:                 'Panjang password',
  upper:                  'Jumlah huruf kapital',
  lower:                  'Jumlah huruf kecil',
  digit:                  'Jumlah angka',
  symbol:                 'Jumlah simbol',
  entropy:                'Entropi karakter',
  unique_chars:           'Jumlah karakter unik',
  unique_ratio:           'Rasio karakter unik',
  digit_ratio:            'Rasio angka',
  symbol_ratio:           'Rasio simbol',
  upper_ratio:            'Rasio huruf kapital',
  common_pattern:         'Mengandung pola umum',
  has_sequential:         'Karakter berurutan (mis. "1234")',
  has_repeated:           'Karakter berulang (mis. "aaa")',
  char_variety:           'Variasi tipe karakter',
  in_rockyou:             'Cocok persis di RockYou',
  rockyou_base_match:     'Mirip kata dasar di RockYou',
  ix_length_entropy:      'Interaksi panjang × entropi',
  ix_length_unique_ratio: 'Interaksi panjang × rasio unik',
  ix_entropy_unique:      'Interaksi entropi × keunikan',
}

// Label tampilan & warna untuk tiga kelas kekuatan
const LABEL_TEXT: Record<StrengthLevel, string> = { weak: 'Lemah', moderate: 'Sedang', strong: 'Kuat' }
const STATE_BAR: Record<StrengthLevel, string> = { weak: 'bg-ov-red', moderate: 'bg-ov-yellow', strong: 'bg-ov-green' }

// ── ShapExplainer ─────────────────────────────────────────
// Tujuan: tombol manual untuk memuat & menampilkan penjelasan SHAP —
//         probabilitas tiga kelas dan kontribusi top-6 fitur (diverging bar)
// Alasan: dipisah dari analisis utama (lazy, trigger manual) supaya
//         request /shap — yang lebih berat — hanya terjadi saat diminta
function ShapExplainer({ password, className }: ShapExplainerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [result, setResult] = useState<ShapResult | null>(null)

  // ── handleToggle ────────────────────────────────────────
  // Tujuan: buka/tutup panel; muat data SHAP hanya sekali (di-cache di state)
  // Alasan: hindari request berulang ke backend untuk password yang sama
  async function handleToggle() {
    setIsOpen((prev) => !prev)
    if (result || isLoading) return

    setIsLoading(true)
    setHasError(false)
    try {
      setResult(await fetchShapExplanation(password))
    } catch {
      // Backend / endpoint /shap tidak tersedia — tampilkan pesan graceful
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }

  // Skala lebar bar kontribusi relatif terhadap nilai absolut terbesar
  const maxAbs = result
    ? Math.max(...result.contributions.map((c) => Math.abs(c.value)), 1e-6)
    : 1

  return (
    <div className={cn('mx-auto max-w-2xl', className)}>
      <button
        onClick={handleToggle}
        className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-ov-elev-1 px-6 py-4 text-sm text-white/70 transition-colors hover:text-white"
      >
        <span>Lihat penjelasan fitur (SHAP)</span>
        <span className="text-xs text-white/30">{isOpen ? '▲ Sembunyikan' : '▼ Tampilkan'}</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-2xl border border-white/5 bg-ov-elev-1 p-6">

              {isLoading && (
                <p className="py-6 text-center text-sm text-white/40">Menghitung kontribusi fitur...</p>
              )}

              {hasError && (
                <p className="py-6 text-center text-sm text-white/40">
                  Penjelasan fitur tidak tersedia — backend ML sedang tidak aktif.
                </p>
              )}

              {result && (
                <>
                  {/* Probabilitas tiga kelas */}
                  <div className="mb-6">
                    <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/30">
                      Probabilitas Klasifikasi
                    </h4>
                    <div className="flex flex-col gap-3">
                      {(Object.keys(result.probabilities) as StrengthLevel[]).map((level) => (
                        <div key={level}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="text-white/60">{LABEL_TEXT[level]}</span>
                            <span className="font-mono text-white/80">
                              {Math.round(result.probabilities[level] * 100)}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-ov-card">
                            <div
                              className={cn('h-full rounded-full transition-all duration-700', STATE_BAR[level])}
                              style={{ width: `${result.probabilities[level] * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Diverging bar chart — kontribusi fitur teratas */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-xs font-semibold uppercase tracking-widest text-white/30">
                        Kontribusi Fitur Teratas
                      </h4>
                      <p className="text-xs text-white/30">
                        <span className="text-ov-blue">●</span> Mendukung{'  '}
                        <span className="text-ov-red">●</span> Melawan
                      </p>
                    </div>
                    <div className="flex flex-col gap-3">
                      {result.contributions.map((c) => {
                        const widthPct = (Math.abs(c.value) / maxAbs) * 50
                        const supports = c.direction === 'supports'
                        return (
                          <div key={c.feature} className="flex items-center gap-3">
                            <span className="w-40 shrink-0 text-right text-xs text-white/50">
                              {FEATURE_LABELS[c.feature] ?? c.feature}
                            </span>
                            <div className="relative h-4 flex-1">
                              <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
                              <div
                                className={cn(
                                  'absolute inset-y-0 rounded-sm',
                                  supports ? 'left-1/2 bg-ov-blue' : 'right-1/2 bg-ov-red'
                                )}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                            <span className="w-16 shrink-0 text-right font-mono text-xs text-white/40">
                              {c.value > 0 ? '+' : ''}{c.value.toFixed(3)}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ShapExplainer
