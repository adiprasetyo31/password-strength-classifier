import { useState } from 'react'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

interface WorkshopInputProps {
  onAnalyze: (password: string) => void
  currentPassword?: string
  isLoading?: boolean
}

// ── QUICK_TESTS ───────────────────────────────────────────
// Tujuan: empat contoh password yang mewakili berbagai tingkat keamanan
//         untuk demo cepat di halaman Workshop
const QUICK_TESTS = [
  '123456',
  'password123',
  'Summer2026!',
  'K1n3t!c_V@ult_X9#mz',
]

// ── WorkshopInput ─────────────────────────────────────────
// Tujuan: input khusus halaman Workshop dengan pill "Currently testing"
//         dan empat chip quick-test untuk pengujian cepat
function WorkshopInput({ onAnalyze, currentPassword, isLoading }: WorkshopInputProps) {
  const [value, setValue] = useState('')

  function handleSubmit() {
    const pwd = value.trim()
    if (!pwd) return
    onAnalyze(pwd)
    setValue('')
  }

  return (
    <div className="mx-auto max-w-2xl">

      {/* Currently testing pill — hanya tampil kalau ada password aktif */}
      {currentPassword && (
        <div className="mb-6 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-full border border-white/5 bg-ov-elev-1 pl-4 pr-2 py-1.5">
            <span className="text-xs uppercase tracking-widest text-white/30">
              Currently testing
            </span>
            <code className="rounded-full bg-ov-card px-3 py-1 font-mono text-sm text-white">
              {currentPassword}
            </code>
          </div>
        </div>
      )}

      {/* Input + button */}
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ov-elev-1 px-5 py-3">
        <Lock size={16} className="shrink-0 text-white/30" />
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Try a different password..."
          className="flex-1 bg-transparent font-mono text-sm text-white outline-none placeholder:font-sans placeholder:text-white/30"
        />
        <button
          onClick={handleSubmit}
          disabled={!value.trim() || isLoading}
          className={cn(
            'rounded-xl px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all',
            'bg-ov-purple/10 text-ov-purple border border-ov-purple/20',
            'hover:bg-ov-purple/15 disabled:opacity-30 disabled:cursor-not-allowed'
          )}
        >
           {isLoading ? 'Analyzing...' : 'Analyze →'}
        </button>
      </div>

      {/* Quick test chips */}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {QUICK_TESTS.map((pwd) => (
          <button
            key={pwd}
            onClick={() => onAnalyze(pwd)}
            className="rounded-full border border-white/10 bg-ov-card px-4 py-1.5 font-mono text-xs text-white/50 transition-all hover:border-ov-purple/30 hover:text-white"
          >
            {pwd}
          </button>
        ))}
      </div>

    </div>
  )
}

export default WorkshopInput