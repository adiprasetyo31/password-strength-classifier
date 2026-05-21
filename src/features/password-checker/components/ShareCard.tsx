import { forwardRef } from 'react'
import type { PasswordCheckResult } from '../types'
import { formatCrackTime } from '../utils/crackTime'

interface ShareCardProps {
  result: PasswordCheckResult
}

// ── ShareCard ─────────────────────────────────────────────
// Tujuan: kartu 480×280px yang dapat di-render ke PNG oleh html-to-image
// Alasan: menggunakan inline styles (bukan Tailwind) karena html-to-image
//         tidak dapat membaca CSS class — hanya inline styles yang terbaca
const ShareCard = forwardRef<HTMLDivElement, ShareCardProps>(
  ({ result }, ref) => {
    const ringColor = {
      weak:     '#f87171',
      moderate: '#fbbf24',
      strong:   '#34d399',
    }[result.state]

    const circumference = 2 * Math.PI * 45
    const offset = circumference - (result.score / 100) * circumference

    const verdictText = {
      weak:     'Vulnerable.',
      moderate: 'Could Be Stronger.',
      strong:   'Strong Password.',
    }[result.state]

    return (
      <div
        ref={ref}
        style={{
          width: '480px',
          height: '280px',
          background: 'linear-gradient(135deg, #0f0f18 0%, #0a0a0f 100%)',
          borderRadius: '20px',
          padding: '32px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* Subtle gradient overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at top left, rgba(167,139,250,0.12), transparent 60%)',
          pointerEvents: 'none',
        }} />

        {/* Top: Brand */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.2em', color: '#f5f5f7' }}>
            OBSIDIAN <span style={{ color: '#60a5fa' }}>VAULT</span>
          </div>
          <div style={{ fontSize: '9px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase' }}>
            Security Audit
          </div>
        </div>

        {/* Middle: Score + Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', position: 'relative' }}>

          {/* Score Ring */}
          <div style={{ position: 'relative', width: '110px', height: '110px', flexShrink: 0 }}>
            <svg
              width="110" height="110"
              viewBox="0 0 110 110"
              style={{ transform: 'rotate(-90deg)' }}
            >
              <circle cx="55" cy="55" r="45" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
              <circle
                cx="55" cy="55" r="45"
                fill="none"
                stroke={ringColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontFamily: 'Georgia, serif', fontSize: '32px', color: ringColor, lineHeight: 1 }}>
                {result.score}
              </span>
              <span style={{ fontSize: '8px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.3)', marginTop: '2px' }}>
                OF 100
              </span>
            </div>
          </div>

          {/* Verdict + Level */}
          <div>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: '28px', color: '#f5f5f7', lineHeight: 1.1, marginBottom: '8px' }}>
              {verdictText}
            </div>
            <div style={{
              display: 'inline-block',
              fontSize: '9px',
              fontWeight: 600,
              letterSpacing: '0.15em',
              padding: '4px 10px',
              borderRadius: '999px',
              border: `1px solid ${ringColor}40`,
              background: `${ringColor}15`,
              color: ringColor,
              textTransform: 'uppercase',
            }}>
              {result.levelText}
            </div>
          </div>
        </div>

        {/* Bottom: Crack time + URL */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          position: 'relative',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          paddingTop: '16px',
        }}>
          <div>
            <div style={{ fontSize: '9px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.3)', marginBottom: '4px', textTransform: 'uppercase' }}>
              Crack Time (Consumer GPU)
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '16px', fontWeight: 700, color: '#f5f5f7' }}>
              {formatCrackTime(result.crackTimes.consumer)}
            </div>
          </div>
          <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.08em' }}>
            obsidianvault.io
          </div>
        </div>

      </div>
    )
  }
)

ShareCard.displayName = 'ShareCard'

export default ShareCard