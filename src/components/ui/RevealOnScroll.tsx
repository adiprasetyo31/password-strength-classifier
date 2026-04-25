import { useScrollReveal } from '@/features/password-checker/hooks/useScrollReveal'

interface RevealOnScrollProps {
  children: React.ReactNode
  delay?: number
  className?: string
}

export function RevealOnScroll({ children, delay = 0, className }: RevealOnScrollProps) {
  const ref = useScrollReveal(delay)

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}