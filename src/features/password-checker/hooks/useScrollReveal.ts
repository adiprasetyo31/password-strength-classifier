import { useEffect, useRef } from 'react'

// ── useScrollReveal ───────────────────────────────────────
// Tujuan: animasikan elemen fade-in + slide-up saat masuk viewport
// Alasan: pakai IntersectionObserver (bukan library) agar ringan —
//         unobserve setelah animasi pertama agar tidak jalan berulang
export function useScrollReveal(delay = 0) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            el.style.opacity = '1'
            el.style.transform = 'translateY(0)'
          }, delay)
          observer.unobserve(el)
        }
      },
      { threshold: 0.15 }
    )

    // Set initial state
    el.style.opacity = '0'
    el.style.transform = 'translateY(24px)'
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease'

    observer.observe(el)
    return () => observer.disconnect()
  }, [delay])

  return ref
}