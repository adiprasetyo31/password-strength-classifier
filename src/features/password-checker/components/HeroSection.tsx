import { useLiveCounter } from '@/hooks/useLiveCounter'

// ── HeroSection ───────────────────────────────────────────
// Tujuan: tampilkan judul halaman dengan live counter password lemah
//         sebagai social proof untuk mempersuasi pengguna melakukan pengecekan
function HeroSection() {
  const count = useLiveCounter(2000)
  return (
    <div className="text-center">
      <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/5 bg-ov-elev-1 px-4 py-2">
        <span className="h-2 w-2 rounded-full bg-ov-green animate-pulse" />
        <span className="text-xs text-white/50">
          <span className="font-mono font-semibold text-white">
            {count.toLocaleString('en-US')}
          </span>
          {' '}weak passwords detected today
        </span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-6xl leading-tight tracking-tight md:text-7xl">
        Test Your Password Strength
        <br />
        <span className="bg-gradient-to-r from-ov-purple to-ov-blue bg-clip-text text-transparent italic">
          with AI Precision
        </span>
      </h1>

      {/* Subtitle */}
      <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/50">
        Powered by a high-accuracy machine learning model trained on billions
        of patterns, Obsidian Vault provides deeper security insights than
        traditional entropy calculators.
      </p>

    </div>
  )
}

export default HeroSection