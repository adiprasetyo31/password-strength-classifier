# CLAUDE.md — Obsidian Vault (Skripsi)

> **AI Instruction**: If my prompt or instruction is ambiguous, ask first before coding. Do not make assumptions about intent — clarify scope, design, or behavior questions upfront. Keep responses concise and focused on the exact task scope.
>
> After every change or addition, always commit to GitHub before continuing.

---

## Project Overview

**Name**: Obsidian Vault
**Type**: Undergraduate Thesis (Skripsi) — Password Strength Classification Website
**Goal**: A web-based tool that checks password strength using a Machine Learning model (Python `.pkl` file served via REST API) and classifies passwords into three tiers: `weak`, `moderate`, or `strong`. The site also supports side-by-side password comparison.

**Current Status**:
- Frontend: Complete (rule-based analysis engine as placeholder)
- ML Backend: Not yet integrated — the `api.ts` Axios client is pre-wired to `http://localhost:8000` awaiting a Python FastAPI backend

---

## Tech Stack

| Layer | Technology |
|---|---|
| Build tool | Vite 8 |
| Language | TypeScript 6 (strict) |
| UI framework | React 19 |
| Routing | React Router 7 |
| Server state | TanStack React Query 5 |
| Styling | Tailwind CSS 3 + tailwind-merge + tailwindcss-animate |
| Animations | Motion (Framer Motion 12) |
| Icons | Lucide React |
| HTTP client | Axios (pre-configured, not yet used) |
| UI primitives | Radix UI React Slot, Class Variance Authority (CVA), clsx |
| Export / share | html-to-image, canvas-confetti |
| Linting | ESLint 9 (flat config) + typescript-eslint |
| Formatting | Prettier 3 + prettier-plugin-tailwindcss |

---

## System Design

### Password Analysis Flow

```
User Input
    │
    ▼
usePasswordStrength() hook
    │
    ▼
analyzePassword() [src/features/password-checker/services/checkPassword.ts]
    │
    ├─► calculateEntropy()     [utils/entropy.ts]     — Shannon entropy score (40% weight)
    ├─► calculateDiversity()   [utils/entropy.ts]     — Char type variety score (25% weight)
    └─► calculatePatternScore()[utils/patterns.ts]    — Pattern penalty score (35% weight)
    │
    ▼
Composite score (0–100) → StrengthLevel: 'weak' | 'moderate' | 'strong'
    │
    ├─► calculateCrackTimes()  [utils/crackTime.ts]  — Time estimates (3 hardware tiers)
    └─► Security issues array  (up to 3 findings)
    │
    ▼
PasswordCheckResult → ResultCard, SecurityBreakdown, HardeningTiers, ComparisonPanel
```

### Planned ML Integration

When the Python backend is ready, replace the rule-based logic in `checkPassword.ts` with an API call:

```
analyzePassword(password)
    │
    └─► POST http://localhost:8000/analyze   ← Python FastAPI + .pkl model
            Response: { score, level, metrics, crack_times, issues }
```

The Axios client at `src/services/api.ts` reads `VITE_API_URL` (defaults to `http://localhost:8000`).

### Score Mapping

| Score | Level |
|---|---|
| 0 – 39 | `weak` |
| 40 – 69 | `moderate` |
| 70 – 100 | `strong` |

---

## Folder Structure

```
Skripsi/
├── CLAUDE.md                          # This file
├── index.html                         # Vite HTML entry
├── vite.config.ts                     # Vite config (@ alias → ./src)
├── tailwind.config.js                 # Custom color palette + fonts
├── tsconfig.json / tsconfig.app.json  # TypeScript strict config
├── eslint.config.js                   # ESLint flat config
├── postcss.config.js                  # PostCSS (Tailwind + Autoprefixer)
├── package.json                       # Dependencies & scripts
├── public/
│   ├── favicon.svg
│   └── icons.svg                      # SVG icon sprite
└── src/
    ├── main.tsx                        # React DOM render entry
    ├── App.tsx                         # Router setup (3 routes)
    ├── styles/
    │   └── index.css                   # Global Tailwind directives + base styles
    ├── lib/
    │   └── utils.ts                    # cn() — clsx + twMerge helper
    ├── services/
    │   └── api.ts                      # Axios instance for Python ML backend (unused)
    ├── hooks/
    │   └── useLiveCounter.tsx          # Animated incrementing counter for HeroSection
    ├── assets/
    │   ├── icons/                      # SVG icons (react, vite)
    │   └── images/
    │       └── hero.png
    ├── components/
    │   ├── layout/
    │   │   ├── Layout.tsx              # Wrapper: Navbar + <Outlet> + Footer
    │   │   ├── Navbar.tsx              # Sticky nav with active-link highlighting
    │   │   ├── Navbar.css
    │   │   └── Footer.tsx
    │   └── ui/
    │       └── RevealOnScroll.tsx      # IntersectionObserver fade-in wrapper
    ├── pages/
    │   ├── Home/
    │   │   └── index.tsx               # Main password checker page (orchestrator)
    │   ├── Technology/
    │   │   └── index.tsx               # Workshop page: detailed breakdown + comparison
    │   └── HowItWorks/
    │       └── index.tsx               # Educational/marketing page
    └── features/
        └── password-checker/           # Core feature — fully colocated
            ├── types/
            │   └── index.ts            # All shared types for this feature
            ├── services/
            │   └── checkPassword.ts    # Main analysis engine (analyzePassword fn)
            ├── utils/
            │   ├── entropy.ts          # Shannon entropy + diversity scoring
            │   ├── patterns.ts         # Pattern detection (common pwds, walks, sequences)
            │   ├── crackTime.ts        # Brute-force time estimation (3 hardware tiers)
            │   └── harden.ts           # 3-tier hardened password suggestions
            ├── hooks/
            │   ├── usePasswordStrength.ts  # Core state: result, analyze(), reset()
            │   └── useScrollReveal.ts      # Scroll-triggered animation ref hook
            └── components/
                ├── HeroSection.tsx         # Page header with live weak-password counter
                ├── PasswordInput.tsx       # Text input with show/hide + action buttons
                ├── ResultCard.tsx          # Animated score ring, verdict, crack times
                ├── SecurityBreakdown.tsx   # 3 metric progress bars (entropy/diversity/pattern)
                ├── HardeningTiers.tsx      # 3 alternative password suggestions with copy
                ├── ComparisonPanel.tsx     # Side-by-side dual password comparison
                ├── WorkshopInput.tsx       # Workshop input + 4 quick-test chips
                ├── ShareModal.tsx          # Modal: download PNG / copy image
                ├── ShareCard.tsx           # Shareable card layout (480×280px)
                └── SuccessOverlay.tsx      # Confetti modal on weak→strong upgrade
```

---

## Code Conventions (Clean Code)

### Exports
- Use **named exports** for all components, hooks, utils, and types.
- No default exports except for page-level route components.

### TypeScript
- Strict mode enforced — no `any`, no `@ts-ignore`, no unused variables.
- All data shapes defined in `types/index.ts` within the feature.
- Use `type` over `interface` for object shapes (unless extending).

### Styling
- **Tailwind only** — no inline `style={{}}`, no new CSS modules.
- Existing `.css` files in `pages/` may be kept but not extended.
- Use `cn()` from `@/lib/utils` for all conditional class merging.
- Custom design tokens live in `tailwind.config.js` (colors: `ov-*`, fonts: Geist/Instrument/JetBrains Mono).

### Component Structure
```tsx
// named export, props type inline or imported from types/
export function MyComponent({ prop }: { prop: string }) {
  // hooks first
  // derived values
  // handlers
  // return JSX
}
```

### Feature Colocation
All code for `password-checker` lives inside `src/features/password-checker/`. Do not scatter files into global folders unless they are truly shared across multiple features.

### Path Alias
Always use `@/` instead of relative `../` paths.
```ts
import { cn } from '@/lib/utils'
import type { PasswordCheckResult } from '@/features/password-checker/types'
```

### Hooks
- Prefix: `use*`
- Return plain values and stable callbacks — no unnecessary abstraction.

### Comments
Write no comments unless the **why** is non-obvious (a hidden constraint, a workaround, a subtle invariant). Never comment *what* the code does.

### Before Committing
```bash
npm run lint    # ESLint must pass
npm run build   # Type-check must pass
```

---

## Features Already Implemented

### Core Analysis
- [x] Shannon entropy calculation based on charset size and length
- [x] Character diversity scoring (uppercase, lowercase, digits, symbols, uniqueness ratio)
- [x] Pattern detection: common passwords blacklist, keyboard walks (`qwerty`, `asdf`), sequential chars (`abc`, `123`), repeating chars (`aaa`), year patterns (`1990–2029`)
- [x] Weighted composite score (0–100): entropy 40% + diversity 25% + pattern 35%
- [x] Strength classification: `weak` / `moderate` / `strong`
- [x] Security issue generation (up to 3 findings: `bad` / `warn` / `good`)
- [x] Brute-force crack time estimation for 3 hardware tiers:
  - Consumer GPU (RTX 4090): 10B guesses/sec
  - Enterprise Cluster (100 GPU): 1T guesses/sec
  - Nation-State Botnet: 1Q guesses/sec

### Password Hardening
- [x] Tier 1 — Minimal Fix: leetspeak substitution + symbol + year
- [x] Tier 2 — Enhanced: capitalization + symbols at start/end + random 2-digit number
- [x] Tier 3 — Reimagined: diceware-style passphrase (3 words + symbol + 2-digit number)
- [x] Score boost badge (+X pts) per suggestion
- [x] Copy to clipboard with visual feedback
- [x] "Test it" button to re-analyze a suggestion

### UI / UX
- [x] Animated SVG score ring (0–100)
- [x] Animated threat-scanning line for weak passwords
- [x] Success overlay + canvas-confetti on weak→strong upgrade
- [x] Share result as PNG (html-to-image download + copy to clipboard)
- [x] Side-by-side comparison panel (Technology page) with winner determination
- [x] 4 quick-test password chips in Workshop (Technology page)
- [x] Scroll-reveal fade-in animation (IntersectionObserver)
- [x] Live weak-password counter animation (HeroSection)
- [x] Password show/hide visibility toggle

### Navigation & Routing
- [x] 3-page SPA: Home, Technology (Workshop), HowItWorks
- [x] URL query param (`?password=...`) passes password from Home to Technology page
- [x] Active link highlighting in Navbar

### Infrastructure
- [x] Axios client pre-configured at `src/services/api.ts` for ML backend
- [x] `VITE_API_URL` env var support (default: `http://localhost:8000`)
- [x] TanStack React Query provider set up (ready for API queries)

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Python ML backend base URL |

Create `.env.local` at project root:
```
VITE_API_URL=http://localhost:8000
```

---

## Dev Commands

```bash
npm run dev       # Start Vite dev server (hot reload)
npm run build     # TypeScript check + production build → dist/
npm run lint      # ESLint check
npm run preview   # Serve the dist/ build locally
```
