import { useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

// Definisi props yang diterima component ini
interface PasswordInputProps {
  onAnalyze: (password: string) => void
  isLoading?: boolean
}

function PasswordInput({ onAnalyze, isLoading = false }: PasswordInputProps) {
  // State 1: nilai password yang sedang diketik
  const [password, setPassword] = useState('')

  // State 2: apakah password ditampilkan atau disembunyikan
  const [isVisible, setIsVisible] = useState(false)

  // Dipanggil saat user klik "Check Strength" atau tekan Enter
  function handleSubmit() {
    if (!password.trim()) return   // jangan proses kalau kosong
    onAnalyze(password)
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
          type={isVisible ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
          onClick={() => setPassword('')}
          className="rounded-full border border-white/10 bg-ov-elev-2 px-6 py-3 text-sm text-white/60 transition-colors hover:text-white"
        >
          Clear
        </button>
      </div>

    </div>
  )
}

export default PasswordInput