import { useImperativeHandle, useState, forwardRef, useRef } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

// ── PasswordInputHandle ───────────────────────────────────
// Tujuan: interface untuk mengontrol input dari komponen induk via ref
// Alasan: forwardRef diperlukan agar Home page bisa clear() dan setValue()
//         saat user klik "Test it" di HardeningTiers
export interface PasswordInputHandle {
  clear: () => void
  setValue: (value: string) => void
}

type PasswordInputProps = {
  onAnalyze: (password: string) => void
  isLoading?: boolean
  onClear?: () => void
  onValueChange?: (value: string) => void
}

// ── PasswordInput ─────────────────────────────────────────
// Tujuan: input utama dengan show/hide toggle, tombol Check dan Clear,
//         serta forwardRef agar induk bisa set/clear nilai secara programatik
const PasswordInput = forwardRef<PasswordInputHandle, PasswordInputProps>(
function PasswordInput({ onAnalyze, isLoading = false, onClear, onValueChange }, ref) {
  const [password, setPassword] = useState('')
  const [isVisible, setIsVisible] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // ── setPasswordValue ───────────────────────────────────
  // Tujuan: ubah nilai input sekaligus beri tahu induk via onValueChange
  // Alasan: induk (Home) butuh nilai input live untuk ShapExplainer —
  //         bukan hanya password yang sudah dianalisis
  function setPasswordValue(value: string) {
    setPassword(value)
    onValueChange?.(value)
  }

  useImperativeHandle(ref, () => ({
    clear: () => setPasswordValue(''),
    setValue: (value: string) => setPasswordValue(value),
  }))

  // Dipanggil saat user klik "Check Strength" atau tekan Enter
  function handleSubmit() {
    if (!password.trim()) return   // jangan proses kalau kosong
    onAnalyze(password)
  }

  // ── handleClear ────────────────────────────────────────
  // Tujuan: kosongkan input dan panggil callback onClear jika ada
  function handleClear() {
    setPasswordValue('')
    if (onClear) onClear()
  }

  // Dipanggil saat user tekan tombol di keyboard
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <div className="mx-auto mt-10 max-w-lg">

      {/* Input wrapper */}
      <div className={cn(
        'flex items-center gap-3 rounded-2xl border bg-ov-elev-1 px-5 py-4',
        'border-white/10 transition-all duration-200',
        'focus-within:border-ov-purple focus-within:shadow-[0_0_0_4px_rgba(167,139,250,0.1)]'
      )}>

        {/* Lock icon */}
        <Lock size={18} className="shrink-0 text-white/30" />

        {/* Input field */}
        <input
          ref={inputRef}
          type={isVisible ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPasswordValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter password to analyze..."
          autoComplete="off"
          className="flex-1 bg-transparent font-mono text-sm text-white outline-none placeholder:font-sans placeholder:text-white/30"
        />

        {/* Toggle visibility button */}
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          className="shrink-0 text-white/30 transition-colors hover:text-white"
        >
          {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>

      </div>

      {/* Action buttons */}
      <div className="mt-4 flex justify-center gap-3">
        <button
          onClick={handleSubmit}
          disabled={!password.trim() || isLoading}
          className={cn(
            'rounded-full px-8 py-3 text-sm font-medium text-white transition-all',
            'bg-gradient-to-r from-ov-purple to-ov-blue',
            'hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ov-purple/30',
            'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0'
          )}
        >
          {isLoading ? 'Analyzing...' : 'Check Strength'}
        </button>

        <button
          onClick={handleClear}
          className="rounded-full border border-white/10 bg-ov-elev-2 px-6 py-3 text-sm text-white/60 transition-colors hover:text-white"
        >
          Clear
        </button>
      </div>

    </div>
  )
})

export default PasswordInput