# CLAUDE.md — Obsidian Vault (Skripsi)

> **AI Instruction**: If my prompt or instruction is ambiguous, ask first before coding. Do not make assumptions about intent — clarify scope, design, or behavior questions upfront. Keep responses concise and focused on the exact task scope.
>
> After every change or addition, always commit to GitHub before continuing.

---

## Project Overview

**Name**: Obsidian Vault
**Type**: Undergraduate Thesis (Skripsi) — Password Strength Classification Website
**Goal**: A web-based tool that checks password strength using a Machine Learning model (Python `.pkl` file served via REST API) and classifies passwords into three tiers: `weak`, `medium`, or `strong`. Supports SHAP-based feature explanation.

**Current Status**:
- Frontend: Complete and integrated with ML backend
- ML Backend: Integrated — FastAPI serving Random Forest model via REST API
- Tidak ada fallback rule-based — sistem sepenuhnya bergantung pada ML backend

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Build tool | Vite 8 |
| Language | TypeScript 6 (strict) |
| UI framework | React 19 |
| Routing | React Router 7 |
| Styling | Tailwind CSS 3 + tailwind-merge + tailwindcss-animate |
| Animations | Motion (Framer Motion 12) |
| Icons | Lucide React |
| HTTP client | Axios (configured, active) |
| UI primitives | Radix UI React Slot, Class Variance Authority (CVA), clsx |
| Linting | ESLint 9 (flat config) + typescript-eslint |
| Formatting | Prettier 3 + prettier-plugin-tailwindcss |

### Backend
| Layer | Technology |
|---|---|
| Framework | FastAPI |
| Server | Uvicorn |
| ML Model | Random Forest (trained, saved as `.pkl`) |
| Feature extraction | custom 25-feature structural pipeline (v5-year-corematch, no zxcvbn at inference) |
| Explainability | SHAP (TreeExplainer) |
| Data validation | Pydantic |
| Dependencies | pandas, numpy, scikit-learn, shap, joblib |

---

## System Design

### Password Analysis Flow

```
User Input (TIDAK di-trim sebelum dikirim)
    │
    ▼
usePasswordStrength() hook
    │
    ▼
analyzePassword() [checkPassword.ts]
    │
    └─► POST http://localhost:8000/analyze  ← FastAPI + Random Forest
            Response: { score, state, levelText }
            Jika backend mati → error dilempar ke pemanggil,
            tampilkan "Backend ML tidak tersedia"
    │
    ▼
PasswordCheckResult → ResultCard (shield level),
ShapExplainer (panel SHAP, lazy)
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
    │       → 25 fitur numerik (v5-year-corematch)
    │
    ├─► model.predict_proba + threshold  → prediksi label + probabilitas
    │
    └─► explainer.shap_values(features)  → kontribusi per fitur
    │
    ▼
ShapResponse: { label, confidence, probabilities, contributions[] }
    │
    ▼
ShapExplainer — render langsung: diverging bar chart (kontribusi)
+ probability bars (tiga kelas)
```

### Backend Analysis Flow

```
POST /analyze { password }
    │
    ├─► jika kosong → return { score:0, state:"weak", levelText:... }
    │
    ├─► extract_features(password)   [backend/features.py — 25 fitur v5]
    │       normalize_password() → cast str + truncate 100, TANPA strip
    │
    ├─► model.predict_proba(features)
    │       + argmax(proba / thresholds)  thresholds=[0.25, 0.25, 0.55]
    │       → state: weak / medium / strong (apa adanya, tanpa rename)
    │
    └─► Response: { score, state, levelText }

POST /shap { password }
    │
    ├─► _predict() (sama dengan /analyze)
    ├─► TreeExplainer.shap_values(feat_arr) → top-6 fitur
    └─► Response: { label, confidence, probabilities,
            contributions[{ feature, feature_label,
            value, direction }] }
```

### Model & Features

| Komponen | Detail |
|---|---|
| Algoritma | Random Forest (without balancing) |
| Fitur | 25 fitur struktural (21 dasar + 4 interaksi, v5-year-corematch: length, entropy, char stats, rockyou, year/date, interaction) |
| Label source (training) | zxcvbn (expert labeler — tidak dipakai saat inference) |
| Thresholds | Per-kelas, dioptimasi pada validation set, disimpan di payload .pkl |
| Explainability | SHAP TreeExplainer (dibangun sekali saat startup) |

### Label Mapping

| ML Output | Frontend State | Score (titik tengah) |
|---|---|---|
| `weak` | `weak` | 20 |
| `medium` | `medium` | 55 |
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
├── .env.local                         # VITE_API_URL=http://localhost:8000 (opsional, gitignored)
│
├── backend/                           # Python FastAPI backend
│   ├── main.py                        # FastAPI app: /analyze, /shap, /health
│   ├── features.py                    # extract_features() — 25 fitur struktural (v5)
│   ├── requirements.txt               # Python dependencies (termasuk shap)
│   ├── dataset/
│   │   ├── rockyou.txt                # Dimuat oleh backend saat startup
│   │   ├── data.csv
│   │   ├── data_features_rockyou.csv
│   │   └── data_features_rockyou.csv.meta.json
│   └── model/
│       └── password_classifier_structural.pkl  # Output dari notebook training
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
    │   │   └── Footer.tsx
    │   └── ui/
    ├── pages/
    │   └── Home/
    │       └── index.tsx               # Satu-satunya rute (App.tsx)
    └── features/
        └── password-checker/
            ├── types/
            │   └── index.ts            # Semua shared types
            ├── services/
            │   └── checkPassword.ts    # analyzePassword + fetchShapExplanation
            ├── hooks/
            │   └── usePasswordStrength.ts
            └── components/
                ├── HeroSection.tsx
                ├── PasswordInput.tsx
                ├── ResultCard.tsx
                └── ShapExplainer.tsx       # Tombol + panel SHAP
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
- [x] ML Backend: Random Forest via FastAPI POST /analyze (satu-satunya sumber analisis, tanpa fallback)
- [x] Strength classification: `weak` / `medium` / `strong`

### SHAP Explainability
- [x] POST /shap endpoint — TreeExplainer dibangun sekali saat startup
- [x] Tombol "Lihat penjelasan fitur" di ResultCard (trigger manual)
- [x] Diverging bar chart: biru = mendukung prediksi, merah = melawan
- [x] Probability bars untuk tiga kelas
- [x] Feature label dalam Bahasa Indonesia
- [x] Graceful error handling saat backend tidak tersedia

### UI / UX
- [x] Ring dengan posisi arc tetap per kelas (weak=1/3, medium=2/3, strong=1) + ShieldIcon
- [x] Animated threat-scanning line untuk weak passwords
- [x] Live weak-password counter di HeroSection
- [x] Password show/hide visibility toggle
- [x] Loading state saat menunggu response ML backend
- [x] Tombol Clear via `forwardRef`

### Navigation & Routing
- [x] Single-page app: hanya Home (App.tsx — satu `<Route index>`)
- [x] Navbar minimal: logo saja, tanpa nav link

### Infrastructure
- [x] Axios client: timeout 30s (cukup untuk cold start backend) + error interceptor
- [x] `VITE_API_URL` env var support
- [x] ESLint + TypeScript strict — 0 errors, 0 warnings

---

## Types Reference

```ts
// ── Tiga tingkat kekuatan password ─────────────────────────
export type StrengthLevel = 'weak' | 'medium' | 'strong'

// ── Kontribusi satu fitur terhadap prediksi SHAP ───────────
export interface ShapContribution {
  feature: string
  feature_label: string     // label Bahasa Indonesia dari backend
  value: number
  direction: 'supports' | 'opposes'
}

// ── Hasil penjelasan SHAP ───────────────────────────────────
export interface ShapResult {
  label: StrengthLevel
  confidence: number
  probabilities: Record<StrengthLevel, number>
  contributions: ShapContribution[]
}

// ── Hasil lengkap analisa — dikembalikan ke UI ─────────────
export interface PasswordCheckResult {
  score: number              // 0-100 (titik tengah label ML — tidak ditampilkan numerik di ResultCard)
  state: StrengthLevel
  levelText: string          // "WEAK SECURITY LEVEL" dll
}
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Python ML backend base URL |
| `MODEL_PATH` | `model/password_classifier_structural.pkl` | Path model dari dalam folder `backend/` |
| `ROCKYOU_PATH` | `dataset/rockyou.txt` | Path rockyou.txt relatif terhadap `backend/` |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origin yang diizinkan CORS (pisahkan koma); set ke domain frontend saat deploy |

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
- Field `score` (0–100) pada response `/analyze` adalah titik tengah dari
  label ML (weak=20, medium=55, strong=85) — bukan output langsung model.
  ResultCard TIDAK menampilkan `score` secara numerik; ring memakai
  posisi arc tetap berdasarkan `state` saja.
- TreeExplainer dibangun sekali saat startup; `shap` adalah dependency berat
  (jangan gunakan serverless/cold-start untuk backend ini)
- Backend memuat `rockyou.txt` (~14M passwords) ke memory saat startup —
  wajar memakan beberapa detik; jika file tidak ada, fitur rockyou bernilai 0
  dan prediksi akan bergeser tanpa error (fingerprint di payload akan mendeteksi ini)
- Frontend tidak memiliki fallback rule-based — jika backend mati, error
  dilempar ke pemanggil dan ditampilkan sebagai pesan
  "Backend ML tidak tersedia. Pastikan server berjalan."
- Label fitur Bahasa Indonesia dikelola di backend (`_FEATURE_LABELS`
  di main.py) — frontend TIDAK boleh punya dictionary terjemahan
  fitur sendiri; render field `feature_label` dari response /shap.