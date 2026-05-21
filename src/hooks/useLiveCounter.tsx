import { useState, useEffect } from 'react'

// ── useLiveCounter ────────────────────────────────────────
// Tujuan: animasikan angka counter yang terus bertambah secara acak
//         untuk menciptakan kesan "real-time" di HeroSection
// Alasan: interval dan increment dibuat acak agar terasa lebih organik
//         dibanding counter yang bertambah di interval tetap
export function useLiveCounter(initial: number) {
  const [count, setCount] = useState(initial)

  useEffect(() => {
    function tick() {
      const increment = Math.floor(Math.random() * 5) + 1
      setCount((prev) => prev + increment)
      const nextDelay = 3000 + Math.random() * 5000
      setTimeout(tick, nextDelay)
    }

    const timer = setTimeout(tick, 3000)
    return () => clearTimeout(timer)
  }, [])

  return count
}