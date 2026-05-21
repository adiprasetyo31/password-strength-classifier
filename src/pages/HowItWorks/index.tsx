import { RevealOnScroll } from '@/components/ui/RevealOnScroll'
import { useNavigate } from 'react-router-dom'

// ── HowItWorks ────────────────────────────────────────────
// Tujuan: halaman edukatif yang menjelaskan cara kerja sistem ML,
//         keunggulan dibanding rule-based, dan jaminan privasi
function HowItWorks() {
  const navigate = useNavigate()

  return (
    <div className="mx-auto max-w-6xl px-8 py-24">

      {/* ── SECTION 1: Hero ── */}
      <RevealOnScroll className="mb-24 grid grid-cols-1 gap-16 md:grid-cols-2 md:items-center">
        <div>
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-ov-purple">
            How It Works
          </div>
          <h1 className="font-serif text-5xl leading-tight">
            How Obsidian Vault Protects Your{' '}
            <span className="bg-gradient-to-r from-ov-purple to-ov-blue bg-clip-text text-transparent italic">
              Digital Identity
            </span>
          </h1>
          <p className="mt-6 text-white/50 leading-relaxed">
            Unlike traditional rule-based checkers, Obsidian Vault uses deep
            learning to understand patterns, entropy, and dictionary
            vulnerabilities in real-time.
          </p>
          <div className="mt-6 flex gap-3">
            <span className="rounded-full border border-white/10 bg-ov-elev-2 px-4 py-1.5 text-xs text-white/60">
              Next-Gen Security
            </span>
            <span className="rounded-full border border-white/10 bg-ov-elev-2 px-4 py-1.5 text-xs text-white/60">
              AI-Powered
            </span>
          </div>
        </div>

        {/* Network visualization placeholder */}
        <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-2xl border border-white/5 bg-ov-elev-1">
          <NetworkViz />
          <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ov-green" />
            <span className="text-xs text-ov-green">ACTIVE MONITORING</span>
          </div>
        </div>
      </RevealOnScroll>

      {/* ── SECTION 2: Neural Engine ── */}
      <RevealOnScroll className="mb-24">
        <h2 className="mb-2 font-serif text-4xl">The Neural Engine</h2>
        <p className="mb-10 text-white/40">
          We replaced static "if-else" rules with a dynamic brain that thinks like an attacker.
        </p>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {ENGINE_CARDS.map((card, i) => (
            <RevealOnScroll key={card.title} delay={i * 100}>
              <div className="rounded-2xl border border-white/5 bg-ov-elev-1 p-6">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-ov-purple/10 text-ov-purple">
                  {card.icon}
                </div>
                <h3 className="mb-2 font-semibold text-white">{card.title}</h3>
                <p className="text-sm leading-relaxed text-white/40">{card.desc}</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </RevealOnScroll>

      {/* ── SECTION 3: Digital Sanctum ── */}
      <RevealOnScroll className="mb-24 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-ov-green/20 bg-ov-green/5 px-4 py-1.5 text-xs text-ov-green">
          🛡️ PRIVACY FIRST
        </div>
        <h2 className="mb-10 font-serif text-4xl">
          The{' '}
          <span className="bg-gradient-to-r from-ov-purple to-ov-blue bg-clip-text text-transparent">
            Digital
          </span>{' '}
          Sanctum
        </h2>

        <div className="grid grid-cols-1 gap-5 text-left md:grid-cols-2">
          {SANCTUM_CARDS.map((card, i) => (
            <RevealOnScroll key={card.title} delay={i * 120}>
              <div className="rounded-2xl border border-white/5 bg-ov-elev-1 p-6">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-ov-purple/10 text-ov-purple">
                  {card.icon}
                </div>
                <h3 className="mb-2 font-semibold text-white">{card.title}</h3>
                <p className="text-sm leading-relaxed text-white/40">{card.desc}</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </RevealOnScroll>

      {/* ── SECTION 4: Intelligence vs Rules Table ── */}
      <RevealOnScroll className="mb-24 rounded-2xl border border-white/5 bg-ov-elev-1 p-8">
        <h2 className="mb-8 text-center font-serif text-4xl">Intelligence vs. Rules</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="pb-4 text-left text-xs font-medium uppercase tracking-widest text-white/30">
                  Feature
                </th>
                <th className="pb-4 text-left text-xs font-medium text-ov-red">
                  Standard Checkers
                </th>
                <th className="pb-4 text-left text-xs font-medium text-ov-purple">
                  Obsidian Vault Engine
                </th>
              </tr>
            </thead>
            <tbody>
              {TABLE_ROWS.map((row, i) => (
                <tr
                  key={row.feature}
                  className={i < TABLE_ROWS.length - 1 ? 'border-b border-white/5' : ''}
                >
                  <td className="py-4 font-medium text-white">{row.feature}</td>
                  <td className="py-4 text-white/40">{row.standard}</td>
                  <td className="py-4 text-white/70">{row.obsidian}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </RevealOnScroll>

      {/* ── CTA ── */}
      <RevealOnScroll>
        <div className="relative overflow-hidden rounded-3xl border border-white/10 p-12 text-center">
          <div className="absolute inset-0 bg-gradient-to-br from-ov-purple/5 to-ov-cyan/5" />
          <div className="relative">
            <h2 className="font-serif text-4xl">Ready to test your security?</h2>
            <p className="mx-auto mt-4 max-w-md text-white/40">
              Join 200,000+ users who have upgraded their digital hygiene with
              the world's most advanced password analyzer.
            </p>
            <button
              onClick={() => navigate('/')}
              className="mt-8 inline-block rounded-full bg-gradient-to-r from-ov-purple to-ov-blue px-8 py-3 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
            >
              Start Analyzing
            </button>
          </div>
        </div>
      </RevealOnScroll>

    </div>
  )
}

// ── NetworkViz ────────────────────────────────────────────
// Tujuan: visualisasi SVG jaringan neural sebagai dekorasi hero section
function NetworkViz() {
  const nodes = [
    { x: 80,  y: 60  }, { x: 200, y: 40  }, { x: 320, y: 80  },
    { x: 140, y: 140 }, { x: 260, y: 160 }, { x: 380, y: 120 },
    { x: 60,  y: 200 }, { x: 180, y: 220 }, { x: 310, y: 200 },
  ]
  const edges = [
    [0,1],[1,2],[0,3],[1,3],[1,4],[2,4],[2,5],[3,4],[4,5],[3,6],[4,7],[5,8],[6,7],[7,8]
  ]

  return (
    <svg viewBox="0 0 440 260" className="h-full w-full opacity-60">
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a].x} y1={nodes[a].y}
          x2={nodes[b].x} y2={nodes[b].y}
          stroke="rgba(167,139,250,0.3)"
          strokeWidth="0.8"
        />
      ))}
      {nodes.map((n, i) => (
        <circle
          key={i}
          cx={n.x} cy={n.y} r="3"
          fill="rgba(167,139,250,0.8)"
        />
      ))}
    </svg>
  )
}

// ── ENGINE_CARDS ──────────────────────────────────────────
// Tujuan: konten kartu fitur untuk section "The Neural Engine"
const ENGINE_CARDS = [
  {
    title: 'Neural Analysis',
    desc: 'Our Recurrent Neural Networks simulate millions of brute-force and dictionary attack variations simultaneously to predict exact crack times with 99.5% accuracy.',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>,
  },
  {
    title: 'Entropy Scoring',
    desc: 'Measuring true randomness. We analyze bit-depth and probability distributions to ensure your password resists statistical guessing.',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  },
  {
    title: 'Pattern Recognition',
    desc: 'Detecting keyboard walks, date sequences, and leaked database fragments that rule-based systems miss.',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>,
  },
  {
    title: 'Continuous Database Sync',
    desc: 'Obsidian Vault stays ahead of threats by cross-referencing billions of anonymized credentials from the latest data breaches.',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
  },
]

// ── SANCTUM_CARDS ─────────────────────────────────────────
// Tujuan: konten kartu untuk section "Digital Sanctum" (privasi)
const SANCTUM_CARDS = [
  {
    title: 'Zero-Knowledge Architecture',
    desc: "Your passwords never touch our servers. Analysis happens locally in your browser environment that is purged the moment you close the tab. No logs, no history, no risk.",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
  },
  {
    title: 'Anonymized API Logic',
    desc: "When checking against global leak databases, we use k-Anonymity. We only transmit a small fragment of your password hash — the full identity is never exposed.",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  },
]

// ── TABLE_ROWS ────────────────────────────────────────────
// Tujuan: baris tabel perbandingan Obsidian Vault vs password checker standar
const TABLE_ROWS = [
  { feature: 'Logic Foundation',  standard: 'Simple Regex Rules',         obsidian: 'Deep Learning (Neural Nets)' },
  { feature: 'Context Awareness', standard: 'None (Character count only)', obsidian: 'High (Human pattern recognition)' },
  { feature: 'Dictionary Defense', standard: 'Basic word matching',        obsidian: 'Permutation & Leak-speak detection' },
  { feature: 'Security Level',    standard: 'False Sense of Security',     obsidian: 'Enterprise-Grade Assurance' },
]

export default HowItWorks