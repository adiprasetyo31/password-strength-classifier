# CLAUDE.md — Obsidian Vault (Skripsi)

> **AI Instruction**: If my prompt or instruction is ambiguous, ask first before coding. Do not make assumptions about intent — clarify scope, design, or behavior questions upfront. Keep responses concise and focused on the exact task scope.
>
> After every change or addition, always commit to GitHub before continuing.

---

## Project Overview

**Name**: Obsidian Vault
**Type**: Undergraduate Thesis (Skripsi) — Password Strength Classification Website
**Goal**: A web-based tool that checks password strength using a Machine Learning model (Python `.pkl` file served via REST API) and classifies passwords into three tiers: `weak`, `moderate`, or `strong`. Supports side-by-side password comparison and SHAP-based feature explanation.

**Current Status**:
- Frontend: Complete and integrated with ML backend
- ML Backend: Integrated — FastAPI serving Random Forest model via REST API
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
| ML Model | Random Forest (trained, saved as `.pkl`) |
| Feature extraction | custom 20-feature structural pipeline (no zxcvbn at inference) |
| Explainability | SHAP (TreeExplainer) |
| Data validation | Pydantic |
| Dependencies | pandas, numpy, scikit-learn, shap, joblib |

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
    ├─► POST http://localhost:8000/analyze  ← PRIMARY: FastAPI + Random Forest
    │       Response: { score, state, levelText, metrics, crackTimes, issues }
    │
    └─► analyzeLocal() [fallback jika backend tidak tersedia]
            ├─► calculateEntropy()      [utils/entropy.ts]
            ├─► calculateDiversity()    [utils/entropy.ts]
            └─► calculatePatternScore() [utils/patterns.ts]
    │
    ▼
PasswordCheckResult → ResultCard, SecurityBreakdown, ComparisonPanel
```

### SHAP Explanation Flow

```
User menekan "Lihat penjelasan fitur"
    │
    ▼
ShapExplainer component
    │
    ▼
fetchShapExplanation(password) [checkPassword.ts]
    │
    ▼
POST http://localhost:8000/shap
    │
    ├─► extract_features(password)       [backend/features.py]
    │       → 20 fitur numerik
    │
    ├─► model.predict_proba + threshold  → prediksi label + probabilitas
    │
    └─► explainer.shap_values(features)  → kontribusi per fitur
    │
    ▼
ShapResponse: { label, confidence, probabilities, contributions[] }
    │
    ▼
ContributionChart (diverging bar) + ProbabilityBars
```

### Backend Analysis Flow

```
POST /analyze { password }
    │
    ├─► extract_features(password)   [backend/features.py]
    │       → 20 fitur struktural (tanpa zxcvbn)
    │
    ├─► model.predict_proba(features)
    │       + argmax(proba / thresholds)  ← threshold dimuat dari payload .pkl
    │       → label: weak / medium / strong
    │
    ├─► map "medium" → "moderate"    [untuk konsistensi frontend]
    │
    ├─► compute_metrics(password)    [rule-based: entropy, diversity, pattern]
    ├─► compute_crack_times(password)
    └─► generate_issues(password, state)
    │
    └─► Response: PasswordCheckResult

POST /shap { password }
    │
    ├─► predict (sama dengan /analyze)
    └─► TreeExplainer.shap_values     → top-6 kontribusi fitur
    │
    └─► Response: ShapResponse
```

### Model & Features

| Komponen | Detail |
|---|---|
| Algoritma | Random Forest (without balancing) |
| Fitur | 20 fitur struktural (length, entropy, char stats, rockyou, interaction) |
| Label source (training) | zxcvbn (expert labeler — tidak dipakai saat inference) |
| Thresholds | Per-kelas, dioptimasi pada validation set, disimpan di payload .pkl |
| Explainability | SHAP TreeExplainer (dibangun sekali saat startup) |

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
├── CLAUDE.md
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json / tsconfig.app.json
├── eslint.config.js
├── postcss.config.js
├── package.json
├── .env.local                         # VITE_API_URL=http://localhost:8000
│
├── dataset/
│   └── rockyou.txt                    # Dimuat oleh backend saat startup
│
├── model/
│   └── password_classifier_structural.pkl  # Output dari notebook training
│
├── backend/                           # Python FastAPI backend
│   ├── main.py                        # FastAPI app: /analyze, /shap, /health
│   ├── features.py                    # extract_features() — 20 fitur struktural
│   ├── requirements.txt               # Python dependencies (termasuk shap)
│   └── model/
│       └── password_classifier_structural.pkl  # Copy dari /model/ untuk serving
│
├── public/
│   ├── favicon.svg
│   └── icons.svg
│
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   └── index.css
    ├── lib/
    │   └── utils.ts                    # cn()
    ├── services/
    │   └── api.ts                      # Axios instance → localhost:8000
    ├── hooks/
    │   └── useLiveCounter.tsx
    ├── assets/
    ├── components/
    │   ├── layout/
    │   │   ├── Layout.tsx
    │   │   ├── Navbar.tsx
    │   │   ├── Navbar.css
    │   │   └── Footer.tsx
    │   └── ui/
    │       └── RevealOnScroll.tsx
    ├── pages/
    │   ├── Home/
    │   │   └── index.tsx
    │   ├── Technology/
    │   │   └── index.tsx
    │   └── HowItWorks/
    │       └── index.tsx
    └── features/
        └── password-checker/
            ├── types/
            │   └── index.ts            # Semua shared types
            ├── services/
            │   └── checkPassword.ts    # analyzePassword + fetchShapExplanation
            ├── utils/
            │   ├── entropy.ts
            │   ├── patterns.ts
            │   └── crackTime.ts
            ├── hooks/
            │   ├── usePasswordStrength.ts
            │   └── useScrollReveal.ts
            └── components/
                ├── HeroSection.tsx
                ├── PasswordInput.tsx
                ├── ResultCard.tsx
                ├── SecurityBreakdown.tsx
                ├── ShapExplainer.tsx       # ← Baru: tombol + panel SHAP
                ├── ComparisonPanel.tsx
                ├── WorkshopInput.tsx
                ├── ShareModal.tsx
                ├── ShareCard.tsx
                └── SuccessOverlay.tsx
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
- **Apa** tujuan kode ini
- **Mengapa** logika ini dipilih jika tidak obvious

```ts
// ── Nama Section ──────────────────────────────────────────
// Tujuan: jelaskan apa yang dilakukan blok ini
// Alasan: jelaskan mengapa pendekatan ini dipilih
```

### Path Alias
```ts
import { cn } from '@/lib/utils'
import type { PasswordCheckResult } from '@/features/password-checker/types'
```

### Async
- `analyzePassword()` adalah async — selalu `await` atau `.then()`
- `fetchShapExplanation()` adalah async — selalu `await` atau `.then()`

### Before Committing
```bash
npm run lint    # ESLint harus pass — 0 errors, 0 warnings
npm run build   # TypeScript check harus pass
```

---

## Features Implemented

### Core Analysis
- [x] ML Backend (primary): Random Forest via FastAPI POST /analyze
- [x] Rule-based fallback: aktif otomatis jika backend tidak tersedia
- [x] Shannon entropy calculation
- [x] Character diversity scoring
- [x] Pattern detection: common passwords, keyboard walks, sequential, repeating
- [x] Weighted composite score (0–100): entropy 40% + diversity 25% + pattern 35%
- [x] Strength classification: `weak` / `moderate` / `strong`
- [x] Security issues disesuaikan dengan label ML
- [x] Brute-force crack time estimation (3 hardware tiers)

### SHAP Explainability
- [x] POST /shap endpoint — TreeExplainer dibangun sekali saat startup
- [x] Tombol "Lihat penjelasan fitur" di ResultCard (trigger manual)
- [x] Diverging bar chart: biru = mendukung prediksi, merah = melawan
- [x] Probability bars untuk tiga kelas
- [x] Feature label dalam Bahasa Indonesia
- [x] Graceful error handling saat backend tidak tersedia

### UI / UX
- [x] Animated SVG score ring (0–100)
- [x] Animated threat-scanning line untuk weak passwords
- [x] Success overlay + canvas-confetti
- [x] Share result sebagai PNG (html-to-image)
- [x] Side-by-side comparison panel
- [x] 4 quick-test password chips di Workshop
- [x] Scroll-reveal fade-in animation
- [x] Live weak-password counter di HeroSection
- [x] Password show/hide visibility toggle
- [x] Loading state saat menunggu response ML backend
- [x] Tombol Clear dan Test another via `forwardRef`

### Navigation & Routing
- [x] 3-page SPA: Home, Technology (Workshop), HowItWorks
- [x] URL query param `?from=...` dari Home ke Technology page
- [x] Active link highlighting di Navbar

### Infrastructure
- [x] Axios client: timeout 5s + error interceptor
- [x] `VITE_API_URL` env var support
- [x] TanStack React Query provider
- [x] ESLint + TypeScript strict — 0 errors, 0 warnings

---

## Types Reference

```ts
// ── Tipe utama hasil analisis password ────────────────────
type StrengthLevel = 'weak' | 'moderate' | 'strong'

type PasswordCheckResult = {
  password:   string
  score:      number        // 0–100 (rule-based) atau titik tengah label ML
  state:      StrengthLevel
  levelText:  string
  metrics: {
    entropy:   number       // 0–100
    diversity: number
    pattern:   number
  }
  crackTimes: {
    consumer:    number     // detik — RTX 4090
    enterprise:  number
    nationState: number
  }
  issues: SecurityIssue[]
}

type SecurityIssue = {
  type: 'bad' | 'warn' | 'good'
  text: string
}

// ── Tipe penjelasan SHAP ───────────────────────────────────
type ShapContribution = {
  feature:   string
  value:     number
  direction: 'supports' | 'opposes'
}

type ShapResult = {
  label:         StrengthLevel
  confidence:    number
  probabilities: Record<StrengthLevel, number>
  contributions: ShapContribution[]
}
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Python ML backend base URL |
| `MODEL_PATH` | `model/password_classifier_structural.pkl` | Path model dari dalam folder `backend/` |
| `ROCKYOU_PATH` | `../dataset/rockyou.txt` | Path rockyou.txt relatif terhadap `backend/` |

---

## Dev Commands

```bash
# ── Frontend ──────────────────────────────────────────────
npm run dev       # Vite dev server → localhost:5173
npm run build     # TypeScript check + production build → dist/
npm run lint      # ESLint check — harus 0 errors 0 warnings
npm run preview   # Serve dist/ build

# ── Backend (terminal terpisah) ───────────────────────────
cd backend
.venv\Scripts\activate        # Windows
uvicorn main:app --reload --port 8000

# ── Health check ──────────────────────────────────────────
# http://localhost:8000/health → { "status": "ok", "model_loaded": true }
# http://localhost:8000/docs   → Swagger UI semua endpoint
```

---

## Known Constraints

- `analyzePassword()` adalah async karena melakukan network request ke backend
- `fetchShapExplanation()` adalah async dan hanya dipanggil saat user menekan tombol
- Jika backend mati, analisis fallback ke rule-based otomatis (label mungkin berbeda)
- SHAP tidak tersedia saat fallback rule-based aktif (endpoint /shap butuh backend)
- Score numerik (0–100) di ResultCard adalah titik tengah dari label ML
  (weak=20, moderate=55, strong=85) — bukan output langsung model
- Metrics (entropy/diversity/pattern) di SecurityBreakdown dihitung rule-based lokal
- Model output `medium` di-map ke `moderate` di backend untuk konsistensi frontend
- TreeExplainer dibangun sekali saat startup; `shap` adalah dependency berat
  (jangan gunakan serverless/cold-start untuk backend ini)
- Backend memuat `rockyou.txt` (~14M passwords) ke memory saat startup —
  wajar memakan beberapa detik; jika file tidak ada, fitur rockyou bernilai 0
  dan prediksi akan bergeser tanpa error (fingerprint di payload akan mendeteksi ini)