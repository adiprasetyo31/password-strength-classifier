# CLAUDE.md — Obsidian Vault (Skripsi)

> **AI Instruction**: If my prompt or instruction is ambiguous, ask first before coding. Do not make assumptions about intent — clarify scope, design, or behavior questions upfront. Keep responses concise and focused on the exact task scope.
>
> After every change or addition, always commit to GitHub before continuing.

---

## Project Overview

**Name**: Obsidian Vault
**Type**: Undergraduate Thesis (Skripsi) — Password Strength Classification Website
**Goal**: A web-based tool that checks password strength using a Machine Learning model (Python `.pkl` file served via REST API) and classifies passwords into three tiers: `weak`, `moderate`, or `strong`. The site also supports side-by-side password comparison and AI-powered password hardening recommendations.

**Current Status**:
- Frontend: Complete and integrated with ML backend
- ML Backend: Integrated — FastAPI serving XGBoost model via REST API
- Rule-based engine: Active as fallback when backend unavailable

---

## Tech Stack

### Frontend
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
| HTTP client | Axios (configured, active) |
| UI primitives | Radix UI React Slot, Class Variance Authority (CVA), clsx |
| Export / share | html-to-image, canvas-confetti |
| Linting | ESLint 9 (flat config) + typescript-eslint |
| Formatting | Prettier 3 + prettier-plugin-tailwindcss |

### Backend
| Layer | Technology |
|---|---|
| Framework | FastAPI |
| Server | Uvicorn |
| ML Model | XGBoost (trained, saved as .pkl) |
| Feature extraction | zxcvbn + custom 28-feature pipeline |
| Data validation | Pydantic |
| Dependencies | pandas, numpy, scikit-learn, joblib |

---

## System Design

### Password Analysis Flow (Current)

```
User Input
    │
    ▼
usePasswordStrength() hook
    │
    ▼
analyzePassword() [src/features/password-checker/services/checkPassword.ts]
    │
    ├─► POST http://localhost:8000/analyze  ← PRIMARY: FastAPI + XGBoost
    │       Response: { score, state, levelText, metrics, crackTimes, issues }
    │
    └─► analyzeLocal() [fallback jika backend tidak tersedia]
            ├─► calculateEntropy()      [utils/entropy.ts]
            ├─► calculateDiversity()    [utils/entropy.ts]
            └─► calculatePatternScore() [utils/patterns.ts]
    │
    ▼
PasswordCheckResult → ResultCard, SecurityBreakdown, HardeningTiers, ComparisonPanel
```

### Password Hardening Flow

```
generateHardenedAlternatives(password)  [utils/harden.ts — orchestrator]
    │
    ├─► detectWeaknesses(password)      [utils/weaknesses.ts]
    │       → 15 kelemahan terdeteksi
    │
    ├─► minimalFix(password, weaknesses) [utils/transforms.ts]
    ├─► enhanced(password, weaknesses)   [utils/transforms.ts]
    └─► reimagined()                     [utils/transforms.ts]
    │
    ├─► POST /analyze untuk setiap rekomendasi  ← validasi via ML
    │
    ├─► Cek: apakah label rekomendasi >= label asli?
    │       Tidak → fallback generate ulang (max 3x)
    │
    └─► HardenedAlternatives → HardeningTiers component
            Tampilkan: originalLabel → recommendedLabel
            (bukan +pts — label ML yang dipakai sebagai ukuran)
```

### Backend Analysis Flow

```
POST /analyze { password }
    │
    ├─► extract_features(password)   [backend/features.py]
    │       → 28 fitur numerik
    │
    ├─► model.predict_proba(features) + threshold [0.55, 0.60, 0.50]
    │       → label: weak / medium / strong
    │
    ├─► map "medium" → "moderate"    [untuk konsistensi frontend]
    │
    ├─► calculate_crack_times()
    └─► generate_issues(password, state)
    │
    └─► Response: PasswordCheckResult
```

### Label Mapping

| ML Output | Frontend State | Score (titik tengah) |
|---|---|---|
| `weak` | `weak` | 20 |
| `medium` | `moderate` | 55 |
| `strong` | `strong` | 85 |

---

## Folder Structure

```
Skripsi/
├── CLAUDE.md                          # Dokumentasi proyek ini
├── index.html                         # Vite HTML entry
├── vite.config.ts                     # Vite config (@ alias → ./src)
├── tailwind.config.js                 # Custom color palette + fonts (ov-*)
├── tsconfig.json / tsconfig.app.json  # TypeScript strict config
├── eslint.config.js                   # ESLint flat config
├── postcss.config.js                  # PostCSS (Tailwind + Autoprefixer)
├── package.json                       # Dependencies & scripts
├── .env.local                         # VITE_API_URL=http://localhost:8000
│
├── backend/                           # Python FastAPI backend
│   ├── main.py                        # FastAPI app + endpoint /analyze + /health
│   ├── features.py                    # Ekstraksi 28 fitur numerik dari password
│   ├── requirements.txt               # Python dependencies
│   └── model/
│       └── password_classifier.pkl    # XGBoost model (hasil training)
│
├── public/
│   ├── favicon.svg
│   └── icons.svg
│
└── src/
    ├── main.tsx                        # React DOM render entry
    ├── App.tsx                         # Router setup (3 routes)
    ├── styles/
    │   └── index.css                   # Global Tailwind directives + base styles
    ├── lib/
    │   └── utils.ts                    # cn() — clsx + twMerge helper
    ├── services/
    │   └── api.ts                      # Axios instance → localhost:8000, timeout 5s, interceptor
    ├── hooks/
    │   └── useLiveCounter.tsx          # Animated incrementing counter untuk HeroSection
    ├── assets/
    │   ├── icons/
    │   └── images/
    │       └── hero.png
    ├── components/
    │   ├── layout/
    │   │   ├── Layout.tsx              # Wrapper: Navbar + <Outlet> + Footer
    │   │   ├── Navbar.tsx              # Sticky nav dengan active-link + Try Now button
    │   │   ├── Navbar.css
    │   │   └── Footer.tsx
    │   └── ui/
    │       └── RevealOnScroll.tsx      # IntersectionObserver fade-in wrapper
    ├── pages/
    │   ├── Home/
    │   │   └── index.tsx               # Halaman utama: input → analisis → hasil → rekomendasi
    │   ├── Technology/
    │   │   └── index.tsx               # Workshop: analisis + breakdown + comparison + rekomendasi
    │   └── HowItWorks/
    │       └── index.tsx               # Halaman edukatif/marketing
    └── features/
        └── password-checker/
            ├── types/
            │   └── index.ts            # Semua shared types: PasswordCheckResult, HardenedAlternative, dll
            ├── services/
            │   └── checkPassword.ts    # analyzePassword (ML primary + rule-based fallback)
            │                           # analyzeLocal (rule-based, dipakai harden.ts)
            ├── utils/
            │   ├── entropy.ts          # calculateEntropy + calculateDiversity (0-100)
            │   ├── patterns.ts         # calculatePatternScore + isCommonPassword
            │   ├── crackTime.ts        # calculateCrackTimes (3 hardware tier) + formatCrackTime
            │   ├── wordbank.ts         # WORD_BANK, SYMBOLS, LEET_MAP, KEYBOARD_PATTERNS, helpers
            │   ├── weaknesses.ts       # detectWeaknesses (15 kelemahan) + TransformLog + buildReason
            │   ├── transforms.ts       # minimalFix + enhanced + reimagined
            │   └── harden.ts           # generateHardenedAlternatives — orchestrator async
            ├── hooks/
            │   ├── usePasswordStrength.ts  # state: result, analyze (async), reset, isLoading
            │   └── useScrollReveal.ts      # IntersectionObserver ref hook
            └── components/
                ├── HeroSection.tsx         # Header + live weak-password counter
                ├── PasswordInput.tsx       # Input + show/hide + forwardRef (clear, setValue)
                ├── ResultCard.tsx          # Score ring + verdict + issues + crack times
                ├── SecurityBreakdown.tsx   # 3 progress bar (entropy/diversity/pattern) + leak risk
                ├── HardeningTiers.tsx      # 3 kartu rekomendasi: label change + copy + test it
                ├── ComparisonPanel.tsx     # Side-by-side dual password comparison + winner
                ├── WorkshopInput.tsx       # Input + 4 quick-test chips + isLoading
                ├── ShareModal.tsx          # Modal: preview ShareCard + download PNG
                ├── ShareCard.tsx           # Card 480×280px untuk di-export sebagai gambar
                └── SuccessOverlay.tsx      # Confetti modal saat upgrade weak → strong
```

---

## Code Conventions (Clean Code)

### Exports
- Gunakan **named exports** untuk semua komponen, hooks, utils, dan types.
- Default export hanya untuk page-level route components.

### TypeScript
- Strict mode — tidak ada `any`, `@ts-ignore`, atau unused variables.
- Semua data shapes didefinisikan di `types/index.ts` dalam feature.
- Gunakan `type` bukan `interface` untuk object shapes (kecuali perlu extend).

### Styling
- **Tailwind only** — tidak ada inline `style={{}}` atau CSS modules baru.
- File `.css` yang sudah ada boleh dipertahankan tapi tidak diperluas.
- Gunakan `cn()` dari `@/lib/utils` untuk semua conditional class merging.
- Design tokens ada di `tailwind.config.js` (colors: `ov-*`, fonts: Geist/Instrument/JetBrains Mono).

### Component Structure
```tsx
export function MyComponent({ prop }: { prop: string }) {
  // hooks first
  // derived values
  // handlers
  // return JSX
}
```

### Comments — WAJIB
Setiap fungsi, hook, komponen, dan blok logika **wajib diberi komentar** yang menjelaskan:
- **Apa** tujuan kode ini (bukan cara kerjanya)
- **Mengapa** logika ini dipilih jika tidak obvious

Format komentar:
```ts
// ── Nama Section ──────────────────────────────────────────
// Tujuan: jelaskan apa yang dilakukan blok ini
// Alasan: jelaskan mengapa pendekatan ini dipilih (jika tidak obvious)

function contoh() {
  // Hitung entropy dulu karena dipakai di dua tempat
  const entropy = calculateEntropy(password)

  // Normalisasi ke 0-100 agar konsisten dengan metrik lain
  const score = Math.min(100, (entropy / 80) * 100)
}
```

Contoh yang benar:
```ts
// ── Fallback ke rule-based jika backend tidak tersedia ────
// Tujuan: pastikan app tetap berfungsi saat backend mati
try {
  return await analyzeFromAPI(password)
} catch {
  return analyzeLocal(password)
}
```

### Feature Colocation
Semua kode untuk `password-checker` ada di `src/features/password-checker/`.
Jangan menyebar file ke folder global kecuali benar-benar dipakai lintas feature.

### Path Alias
Selalu gunakan `@/` bukan relative `../`.
```ts
import { cn } from '@/lib/utils'
import type { PasswordCheckResult } from '@/features/password-checker/types'
```

### Hooks
- Prefix: `use*`
- Return nilai plain dan stable callbacks — tidak ada abstraksi berlebihan.
- Gunakan `useRef` untuk membaca state terkini di dalam `useCallback` 
  tanpa membuatnya masuk ke dependency array.

### Async
- `analyzePassword()` adalah async — selalu `await` atau `.then()`
- `generateHardenedAlternatives()` adalah async — selalu `await` atau `.then()`
- Jangan panggil keduanya secara sinkron

### Before Committing
```bash
npm run lint    # ESLint harus pass — 0 errors, 0 warnings
npm run build   # TypeScript check harus pass
```

---

## Features Implemented

### Core Analysis
- [x] ML Backend (primary): XGBoost model via FastAPI POST /analyze
- [x] Rule-based fallback: aktif otomatis jika backend tidak tersedia
- [x] Shannon entropy calculation berdasarkan charset size dan panjang
- [x] Character diversity scoring (uppercase, lowercase, digits, symbols, uniqueness ratio)
- [x] Pattern detection: common passwords, keyboard walks, sequential, repeating, year patterns
- [x] Weighted composite score (0–100): entropy 40% + diversity 25% + pattern 35%
- [x] Strength classification: `weak` / `moderate` / `strong`
- [x] Security issues disesuaikan dengan label ML:
  - `strong`   → hanya issue type `good` + catatan ringan
  - `moderate` → hanya issue type `warn`
  - `weak`     → semua tipe: `bad`, `warn`
- [x] Brute-force crack time estimation (3 hardware tiers)

### Password Hardening (Recommendation System)
- [x] Deteksi 15 kelemahan password via `detectWeaknesses()` di `weaknesses.ts`
- [x] Tier 1 — Minimal Fix: perbaiki 1-2 kelemahan paling kritis, base word dipertahankan
- [x] Tier 2 — Enhanced: leetspeak agresif + inject word bank jika base terlalu lemah
- [x] Tier 3 — Reimagined: dua kata dari WORD_BANK (kata Indonesia/natural) + leetspeak + angka
- [x] Validasi setiap rekomendasi via ML backend
- [x] Fallback otomatis jika rekomendasi lebih lemah dari password asli (max 3x retry)
- [x] Tampilkan perubahan label: `originalLabel → recommendedLabel` (bukan +pts)
- [x] Alasan rekomendasi berbasis `TransformLog` — spesifik per password
- [x] Copy to clipboard dengan visual feedback
- [x] "Test it" button: isi input + trigger analisis + scroll ke atas

### UI / UX
- [x] Animated SVG score ring (0–100)
- [x] Animated threat-scanning line untuk weak passwords
- [x] Success overlay + canvas-confetti saat upgrade weak → strong
- [x] Share result sebagai PNG (html-to-image)
- [x] Side-by-side comparison panel dengan winner determination
- [x] 4 quick-test password chips di Workshop
- [x] Scroll-reveal fade-in animation (IntersectionObserver)
- [x] Live weak-password counter animation di HeroSection
- [x] Password show/hide visibility toggle
- [x] Loading state (`isLoading`) saat menunggu response ML backend
- [x] Toggle View/Hide Security Breakdown di Technology page
- [x] Tombol Clear dan Test another mereset input field via `forwardRef`

### Navigation & Routing
- [x] 3-page SPA: Home (Features), Technology (Workshop), HowItWorks
- [x] URL query param `?from=...` dari Home ke Technology page
- [x] Active link highlighting di Navbar
- [x] Try Now button dan Start Analyzing CTA menggunakan `useNavigate`

### Infrastructure
- [x] Axios client di `src/services/api.ts`: timeout 5s + error interceptor
- [x] `VITE_API_URL` env var support (default: `http://localhost:8000`)
- [x] TanStack React Query provider (siap untuk caching jika diperlukan)
- [x] ESLint + TypeScript strict — 0 errors, 0 warnings

---

## Types Reference

```ts
// ── Tipe utama hasil analisis password ────────────────────
type StrengthLevel = 'weak' | 'moderate' | 'strong'

interface PasswordCheckResult {
  password: string
  score: number           // 0-100 (rule-based) atau titik tengah label (ML)
  state: StrengthLevel
  levelText: string       // "WEAK SECURITY LEVEL" dll
  metrics: {
    entropy: number       // 0-100
    diversity: number     // 0-100
    pattern: number       // 0-100
  }
  crackTimes: {
    consumer: number      // detik — RTX 4090
    enterprise: number    // detik — 100-GPU cluster
    nationState: number   // detik — botnet skala negara
  }
  issues: SecurityIssue[]
}

// ── Tipe satu temuan keamanan ─────────────────────────────
interface SecurityIssue {
  type: 'bad' | 'warn' | 'good'
  text: string
}

// ── Tipe satu kartu rekomendasi ───────────────────────────
// Catatan: tidak ada score/boost — diganti label ML
interface HardenedAlternative {
  password: string
  originalLabel: string    // label password asli dari ML
  recommendedLabel: string // label rekomendasi dari ML
  why: string              // alasan berbasis TransformLog
}

interface HardenedAlternatives {
  minimal: HardenedAlternative
  enhanced: HardenedAlternative
  reimagined: HardenedAlternative
}
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Python ML backend base URL |

Buat file `.env.local` di root project:
```
VITE_API_URL=http://localhost:8000
```

---

## Dev Commands

```bash
# ── Frontend ──────────────────────────────────────────────
npm run dev       # Vite dev server (hot reload) → localhost:5173
npm run build     # TypeScript check + production build → dist/
npm run lint      # ESLint check — harus 0 errors 0 warnings
npm run preview   # Serve dist/ build secara lokal

# ── Backend (jalankan di terminal terpisah) ───────────────
cd backend
.venv\Scripts\activate        # Windows — aktifkan virtual environment
uvicorn main:app --reload --port 8000

# ── Keduanya harus jalan bersamaan ────────────────────────
# Terminal 1: uvicorn main:app --reload --port 8000
# Terminal 2: npm run dev
# Lalu buka: http://localhost:5173

# ── Health check backend ──────────────────────────────────
# Buka di browser: http://localhost:8000/health
# Harusnya: { "status": "ok", "model_loaded": true }
```

---

## Known Constraints

- `analyzePassword()` dan `generateHardenedAlternatives()` keduanya async
  karena melakukan network request ke backend
- Jika backend mati, analisis fallback ke rule-based otomatis
  (label mungkin berbeda dari ML karena metodologi berbeda)
- Rekomendasi hardening melakukan 4 request ke backend sekaligus
  (1 untuk password asli + 3 untuk setiap tier rekomendasi)
  sehingga ada jeda saat generate rekomendasi
- Model output `medium` di-map ke `moderate` di backend
  agar konsisten dengan frontend
- Score numerik (0-100) di ResultCard adalah titik tengah dari label ML
  (weak=20, moderate=55, strong=85) — bukan output langsung model
- Metrics (entropy/diversity/pattern) di SecurityBreakdown dihitung
  rule-based lokal — bukan dari ML — sebagai informasi tambahan
