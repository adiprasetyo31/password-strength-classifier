import { useScrollReveal } from '@/features/password-checker/hooks/useScrollReveal'

interface RevealOnScrollProps {
  children: React.ReactNode
  delay?: number
  className?: string
}

// ── RevealOnScroll ────────────────────────────────────────
// Tujuan: wrapper komponen yang mengaktifkan animasi fade-in + slide-up
//         saat konten masuk viewport
export function RevealOnScroll({ children, delay = 0, className }: RevealOnScrollProps) {
  const ref = useScrollReveal(delay)

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}