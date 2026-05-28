import math
import re
from contextlib import asynccontextmanager

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from features import extract_features

# ── Load model ─────────────────────────────────────────────
store = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    payload = joblib.load("model/password_classifier.pkl")
    store["model"]        = payload["model"]
    store["feature_cols"] = payload["feature_cols"]
    store["thresholds"]   = payload["thresholds"]
    store["class_names"]  = payload["class_names"]  # ['weak','medium','strong']

    # Verifikasi jumlah fitur saat startup
    test_features  = extract_features("test_password_123")
    test_df        = pd.DataFrame([test_features])
    extracted_cols = list(test_df.columns)
    expected_cols  = store["feature_cols"]

    missing = [c for c in expected_cols if c not in extracted_cols]
    extra   = [c for c in extracted_cols if c not in expected_cols]

    if missing:
        raise RuntimeError(
            f"[STARTUP ERROR] Fitur berikut dibutuhkan model "
            f"tapi tidak ada di features.py: {missing}"
        )
    if extra:
        raise RuntimeError(
            f"[STARTUP ERROR] Fitur berikut ada di features.py "
            f"tapi tidak dibutuhkan model: {extra}"
        )

    print(f"✅ Model loaded: {payload.get('model_name','XGBoost')}")
    print(f"   Fitur       : {len(expected_cols)} kolom — verified ✓")
    print(f"   Thresholds  : {payload['thresholds']}")
    print(f"   F1 macro    : {payload.get('f1_macro', 'N/A')}")
    yield
    store.clear()


app = FastAPI(title="Obsidian Vault API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)

# ── Schemas ────────────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    password: str

class AnalyzeResponse(BaseModel):
    password: str
    score: int
    state: str        # 'weak' | 'moderate' | 'strong'  ← frontend pakai 'moderate'
    levelText: str
    metrics: dict
    crackTimes: dict
    issues: list[dict]
    confidence: float

# ── Helpers ────────────────────────────────────────────────

# PENTING: model output 'medium' tapi frontend expect 'moderate'
# Map di sini agar tidak perlu ubah frontend
LABEL_MAP = {
    "weak":   ("weak",     "WEAK SECURITY LEVEL",     20),
    "medium": ("moderate", "MODERATE SECURITY LEVEL", 55),  # ← konversi di sini
    "strong": ("strong",   "STRONG SECURITY LEVEL",   85),
}

COMMON_PASSWORDS = [
    'password','123456','qwerty','admin','letmein',
    'welcome','monkey','dragon','iloveyou','abc123',
    'password1','password123','sunshine','princess',
]

def is_common(pw: str) -> bool:
    lo = pw.lower()
    return any(lo == p or lo == p+'123' or lo == p+'1' for p in COMMON_PASSWORDS)

def calc_entropy_bits(pw: str) -> float:
    cs = 0
    if re.search(r'[a-z]', pw): cs += 26
    if re.search(r'[A-Z]', pw): cs += 26
    if re.search(r'[0-9]', pw): cs += 10
    if re.search(r'[^a-zA-Z0-9]', pw): cs += 32
    return len(pw) * math.log2(cs) if cs else 0.0

def crack_times(pw: str) -> dict:
    bits = calc_entropy_bits(pw)
    guesses = 2 ** max(0, bits - 1)
    if is_common(pw):
        return {"consumer": 0.001, "enterprise": 0.0001, "nationState": 0.00001}
    return {
        "consumer":    guesses / 1e10,
        "enterprise":  guesses / 1e12,
        "nationState": guesses / 1e15,
    }

def gen_issues(pw: str, state: str) -> list[dict]:
    issues = []
    lo = pw.lower()
    if is_common(pw):
        issues.append({"type":"bad","text":"Password ini ada di daftar password yang paling sering bocor"})
    if len(pw) < 8:
        issues.append({"type":"bad","text":f"Terlalu pendek ({len(pw)} karakter) — minimal 8"})
    if re.search(r'qwerty|asdf|1234', lo):
        issues.append({"type":"bad","text":"Mengandung pola keyboard yang mudah ditebak"})
    if 8 <= len(pw) < 12:
        issues.append({"type":"warn","text":f"Panjang sedang ({len(pw)} karakter) — idealnya 16+"})
    if re.search(r'19\d{2}|20[0-2]\d', pw):
        issues.append({"type":"warn","text":"Mengandung pola tahun — mudah ditebak penyerang"})
    if not re.search(r'[^a-zA-Z0-9]', pw):
        issues.append({"type":"warn","text":"Tidak ada karakter spesial"})
    if state == "strong":
        if len(pw) >= 16:
            issues.append({"type":"good","text":f"Panjang sangat baik ({len(pw)} karakter)"})
        if re.search(r'[^a-zA-Z0-9]', pw):
            issues.append({"type":"good","text":"Karakter spesial terdeteksi"})
    return issues[:3]

# ── Endpoint ───────────────────────────────────────────────
@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest):
    pw = req.password.strip()
    if not pw:
        raise HTTPException(status_code=422, detail="Password tidak boleh kosong")

    # 1. Ekstrak fitur — sama persis dengan notebook
    feat = extract_features(pw)
    feat_df = pd.DataFrame([feat])[store["feature_cols"]]

    # 2. Predict dengan threshold — sama persis dengan predict_password() di notebook
    proba = store["model"].predict_proba(feat_df)[0]
    thresholds = np.array(store["thresholds"], dtype=float)
    pred_idx = int(np.argmax(proba / thresholds))
    raw_label = store["class_names"][pred_idx]      # 'weak'|'medium'|'strong'
    confidence = float(proba[pred_idx])

    # 3. Map label ke format frontend
    state, level_text, score = LABEL_MAP[raw_label]

    return AnalyzeResponse(
        password=pw,
        score=score,
        state=state,
        levelText=level_text,
        metrics={
            "entropy":   min(100, int((calc_entropy_bits(pw) / 80) * 100)),
            "diversity": int(min(100, (
                sum([bool(re.search(r'[a-z]',pw)), bool(re.search(r'[A-Z]',pw)),
                     bool(re.search(r'[0-9]',pw)), bool(re.search(r'[^a-zA-Z0-9]',pw))]) / 4
            ) * 70 + (len(set(pw))/len(pw)) * 30)),
            "pattern": feat.get("common_pattern", 0) * -50 + 100,
        },
        crackTimes=crack_times(pw),
        issues=gen_issues(pw, state),
        confidence=confidence,
    )

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "model_loaded": "model" in store,
        "class_names": store.get("class_names", []),
        "thresholds": [float(t) for t in store.get("thresholds", [])],
    }