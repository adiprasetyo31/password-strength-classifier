# Obsidian Vault — ML Password Strength Classifier

A full-stack web app that classifies passwords as **weak / medium / strong** with a machine-learning model, and explains *why* using SHAP feature contributions.

Built as my undergraduate thesis: data pipeline and model training in Python, a FastAPI inference service, and a React + TypeScript frontend.

<!-- TODO: add live demo link and screenshot -->
<!-- Live demo: https://... -->
<!-- ![Screenshot](docs/screenshot.png) -->

## Highlights

- **Machine learning, not rules** — Random Forest on 25 engineered structural features (entropy, character mix, sequences, years, RockYou leaked-password matches, interaction features).
- **Explainable** — a `/shap` endpoint returns the top feature contributions, rendered as a diverging bar chart in the UI.
- **Measured** — test set: accuracy **0.834**, F1-macro **0.812** (majority-class baseline: 0.526 / 0.230). Per-class thresholds are tuned to keep weak→strong misclassification ≤ 5%.
- **Training–serving consistency enforced at startup** — the API refuses to start if the feature schema version, the RockYou dataset fingerprint or the feature columns don't match the trained model.
- **Security-minded API** — CORS locked to known origins, input size validation, passwords are never stripped, logged or stored.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, TypeScript (strict), Vite, Tailwind CSS, Motion, Axios |
| Backend | FastAPI, Pydantic, Uvicorn |
| ML | scikit-learn (Random Forest), SHAP, pandas, NumPy; labels from zxcvbn during training only |
| Tooling | ESLint, Prettier, pytest |

## Architecture

```
React + TS (Vite)  ──POST /analyze──►  FastAPI  ──►  extract_features()  ──►  Random Forest
                   ──POST /shap─────►           ──►  SHAP TreeExplainer (built once at startup)
```

| Endpoint | Purpose |
|---|---|
| `POST /analyze` | `{ password }` → `{ score, state, levelText }` |
| `POST /shap` | `{ password }` → `{ label, confidence, probabilities, contributions[] }` |
| `GET /health` | Model-loaded check |

## Run locally

```bash
# Frontend
npm install
npm run dev                      # http://localhost:5173

# Backend (separate terminal)
cd backend
python -m venv .venv && .venv\Scripts\activate   # Windows (source .venv/bin/activate on macOS/Linux)
pip install -r requirements.txt
uvicorn main:app --reload --port 8000             # docs at http://localhost:8000/docs
pytest                                            # API tests, no model file needed
```

The trained model (`backend/model/*.pkl`) and `rockyou.txt` are not committed (size); generate them with the training notebook `backend/main2_final.ipynb`.

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Backend URL used by the frontend |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated origins allowed by CORS |
| `MODEL_PATH` | `model/password_classifier_structural.pkl` | Model payload path |
| `ROCKYOU_PATH` | `dataset/rockyou.txt` | Leaked-password list path |

## Deploy

**Backend → Fly.io** (Docker, needs ~1 GB RAM). Put the trained model in `backend/model/` and `rockyou.txt` in `backend/dataset/` first — they are not in git, but the Docker build picks them up from your local folder.

```bash
cd backend
fly launch --no-deploy            # detects the Dockerfile; choose a region near your users
fly scale memory 1024             # see "RAM" below
fly secrets set ALLOWED_ORIGINS=https://<your-frontend>.vercel.app
fly deploy
```

`fly launch` turns on auto-stop by default: the machine sleeps when idle, and the first request after that waits ~10–20 s while the model and RockYou load (the frontend timeout is 30 s for this). To keep it always on instead, set `auto_stop_machines = 'off'` and `min_machines_running = 1` in the generated `fly.toml` (costs the full monthly machine price).

**Frontend → Vercel**: import the repo, framework preset *Vite*, and set `VITE_API_URL=https://<your-backend>.fly.dev`.

**RAM**: measured with a placeholder model, the backend uses ~525 MB steady and ~630 MB at startup peak. Add roughly the size of your `.pkl` file on top. Under ~350 MB → 1 GB machine; larger → 2 GB.

## More detail

- [`DOKUMENTASI_EKSPERIMEN.md`](DOKUMENTASI_EKSPERIMEN.md) — full experiment log (data, features, model comparison, thresholds), in Indonesian.
- [`CLAUDE.md`](CLAUDE.md) — detailed system design and code conventions.
