# ── main.py ───────────────────────────────────────────────────────────────────
# Tujuan : FastAPI backend untuk Obsidian Vault.
#          Melayani dua endpoint: /analyze (klasifikasi) dan /shap (penjelasan).
# Alasan : Model RF menggantikan XGBoost; thresholds dimuat dari payload .pkl
#          bukan hardcoded; SHAP explainer dibangun sekali saat startup.
# ──────────────────────────────────────────────────────────────────────────────

import os
import math
import string
import re
from collections import Counter
from contextlib import asynccontextmanager

import joblib
import numpy as np
import pandas as pd
import shap
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from features import extract_features, load_rockyou

# ── Konfigurasi path via env var (fleksibel untuk berbagai environment) ────────
# Alasan: Hindari hardcoded path agar mudah diubah saat deploy.
MODEL_PATH   = os.getenv("MODEL_PATH",   "model/password_classifier_structural.pkl")
ROCKYOU_PATH = os.getenv("ROCKYOO_PATH", "dataset/rockyou.txt")

# ── Mapping label ML → label frontend ─────────────────────────────────────────
# Model mengeluarkan "medium"; frontend mengharapkan "moderate".
_ML_TO_UI: dict[str, str] = {"weak": "weak", "medium": "moderate", "strong": "strong"}
_SCORE:      dict[str, int] = {"weak": 20, "moderate": 55, "strong": 85}
_LEVEL_TEXT: dict[str, str] = {
    "weak":     "WEAK SECURITY LEVEL",
    "moderate": "MODERATE SECURITY LEVEL",
    "strong":   "STRONG SECURITY LEVEL",
}

# ── State global — diisi saat startup, read-only saat serving ─────────────────
_model        = None   # RandomForestClassifier (atau Pipeline jika ada)
_feature_cols = None   # list[str] — urutan kolom saat training
_class_names  = None   # list[str] — ['weak', 'medium', 'strong']
_thresholds   = None   # np.ndarray[float] — threshold per kelas dari payload
_explainer    = None   # shap.TreeExplainer — dibangun sekali dari clf


# ── Helper: ekstrak classifier dari dalam Pipeline ────────────────────────────
def _get_clf(model):
    """
    Tujuan : Ambil classifier murni dari dalam Pipeline/ImbPipeline.
    Alasan : SHAP TreeExplainer butuh classifier aslinya, bukan wrapper Pipeline.
    """
    if hasattr(model, "named_steps") and "clf" in model.named_steps:
        return model.named_steps["clf"]
    return model


# ── Helper: normalisasi format output SHAP yang berbeda antar versi ───────────
def _get_shap_for_class(shap_output, class_index: int) -> np.ndarray:
    """
    Tujuan : Ambil vektor SHAP (n_features,) untuk satu sampel dan satu kelas.
    Alasan : shap library mengubah format output antara versi (list vs 3D array).
             Helper ini menangani kedua format agar kompatibel.
    """
    if isinstance(shap_output, list):
        # Format lama: list[kelas] masing-masing shape (n_samples, n_features)
        return np.asarray(shap_output[class_index][0], dtype=float)
    arr = np.asarray(shap_output)
    if arr.ndim == 3:
        # Format baru (shap >= 0.41): (n_samples, n_features, n_classes)
        return np.asarray(arr[0, :, class_index], dtype=float)
    # Binary / single-output fallback
    return np.asarray(arr[0], dtype=float)


# ── Helper: prediksi dengan threshold yang dioptimasi ─────────────────────────
def _predict(password: str) -> tuple[int, np.ndarray, np.ndarray]:
    """
    Tujuan : Ekstrak fitur, prediksi kelas, kembalikan index + proba + array fitur.
    Alasan : Dipakai bersama oleh /analyze dan /shap agar logikanya konsisten.
    """
    feat     = extract_features(password)
    feat_df  = pd.DataFrame([feat])[_feature_cols]
    feat_arr = feat_df.values.astype(float)

    proba = _model.predict_proba(feat_arr)[0]
    # argmax(proba / threshold): threshold kecil = kelas lebih mudah dipilih
    pred  = int(np.argmax(proba / _thresholds))

    return pred, proba, feat_arr


# ── Rule-based helpers untuk metrics dan issues ───────────────────────────────

def _compute_metrics(password: str) -> dict:
    """
    Tujuan : Hitung skor entropy, diversity, dan pattern (0–100) secara rule-based.
    Alasan : Frontend membutuhkan tiga angka ini untuk SecurityBreakdown.
             Tidak menggunakan output ML karena ini adalah informasi tambahan
             yang sifatnya kontinyu dan butuh explainability tersendiri.
    """
    n = len(password) or 1

    # Entropy Shannon dari distribusi karakter aktual
    counts   = Counter(password)
    probs    = [c / n for c in counts.values()]
    ent_bits = -sum(p * math.log2(p) for p in probs) if probs else 0.0
    entropy_score = min(100.0, (ent_bits / 5.0) * 100)

    # Diversity: variasi tipe karakter + rasio karakter unik
    has_up  = any(c.isupper() for c in password)
    has_lo  = any(c.islower() for c in password)
    has_di  = any(c.isdigit() for c in password)
    has_sy  = any(c in string.punctuation for c in password)
    variety = sum([has_up, has_lo, has_di, has_sy]) / 4
    uniq    = len(set(password)) / n
    diversity_score = min(100.0, (variety * 0.6 + uniq * 0.4) * 100)

    # Pattern: lebih banyak pola berbahaya = skor lebih rendah
    pw_low      = password.lower()
    has_seq     = bool(re.search(r"(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf)", pw_low))
    has_rep     = bool(re.search(r"(.)\1{2,}", password))
    has_common  = any(p in pw_low for p in ["123", "password", "qwerty", "admin", "iloveyou"])
    n_patterns  = sum([has_seq, has_rep, has_common])
    pattern_score = max(0.0, 100.0 - n_patterns * 33)

    return {
        "entropy":   round(entropy_score, 1),
        "diversity": round(diversity_score, 1),
        "pattern":   round(pattern_score, 1),
    }


def _compute_crack_times(password: str) -> dict:
    """
    Tujuan : Estimasi waktu brute-force berdasarkan kompleksitas charset dan panjang.
    Alasan : Tiga tier hardware (consumer/enterprise/nationState) memberi konteks
             nyata tentang seberapa cepat password bisa di-crack.
    Hash rate (bcrypt-like) : RTX 4090 ~100k/s, 100-GPU ~10M/s, botnet ~1B/s
    """
    has_lo = any(c.islower() for c in password)
    has_up = any(c.isupper() for c in password)
    has_di = any(c.isdigit() for c in password)
    has_sy = any(c in string.punctuation for c in password)

    charset = (26 if has_lo else 0) + (26 if has_up else 0) + \
              (10 if has_di else 0) + (32 if has_sy else 0)
    charset = max(charset, 26)   # Fallback agar tidak nol

    # Rata-rata ditemukan di tengah ruang pencarian
    guesses = (charset ** max(len(password), 1)) / 2.0

    return {
        "consumer":    guesses / 1e5,
        "enterprise":  guesses / 1e7,
        "nationState": guesses / 1e9,
    }


def _generate_issues(password: str, state: str) -> list[dict]:
    """
    Tujuan : Hasilkan daftar SecurityIssue berdasarkan state ML dan analisis password.
    Alasan : Issue disesuaikan dengan level — strong hanya tampilkan hal positif,
             moderate hanya warn, weak tampilkan semua masalah konkret.
    """
    n      = len(password)
    pw_low = password.lower()

    has_up     = any(c.isupper() for c in password)
    has_lo     = any(c.islower() for c in password)
    has_di     = any(c.isdigit() for c in password)
    has_sy     = any(c in string.punctuation for c in password)
    has_seq    = bool(re.search(r"(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf)", pw_low))
    has_rep    = bool(re.search(r"(.)\1{2,}", password))
    has_common = any(p in pw_low for p in ["123", "password", "qwerty", "admin", "iloveyou"])

    if state == "strong":
        issues = [{"type": "good", "text": "Lulus klasifikasi ML sebagai password kuat"}]
        if n >= 12: issues.append({"type": "good", "text": f"Panjang bagus ({n} karakter)"})
        if has_sy:  issues.append({"type": "good", "text": "Mengandung simbol"})
        if has_up and has_lo: issues.append({"type": "good", "text": "Campuran huruf besar dan kecil"})
        return issues

    if state == "moderate":
        issues = []
        if n < 12:          issues.append({"type": "warn", "text": "Pertimbangkan panjang 12+ karakter"})
        if not has_sy:      issues.append({"type": "warn", "text": "Menambahkan simbol akan meningkatkan kekuatan"})
        if not (has_up and has_lo): issues.append({"type": "warn", "text": "Campurkan huruf besar dan kecil"})
        if has_seq:         issues.append({"type": "warn", "text": "Mengandung pola sekuensial"})
        if not issues:      issues.append({"type": "warn", "text": "Password dapat diperkuat"})
        return issues

    # weak
    issues = []
    if n < 8:               issues.append({"type": "bad",  "text": "Terlalu pendek (kurang dari 8 karakter)"})
    elif n < 12:            issues.append({"type": "bad",  "text": "Pendek (kurang dari 12 karakter)"})
    if has_common:          issues.append({"type": "bad",  "text": "Mengandung pola yang sangat umum"})
    if has_seq:             issues.append({"type": "bad",  "text": "Mengandung karakter sekuensial"})
    if has_rep:             issues.append({"type": "bad",  "text": "Mengandung karakter berulang"})
    if not has_up:          issues.append({"type": "warn", "text": "Tidak ada huruf kapital"})
    if not has_di:          issues.append({"type": "warn", "text": "Tidak ada angka"})
    if not has_sy:          issues.append({"type": "warn", "text": "Tidak ada simbol"})
    if not issues:          issues.append({"type": "bad",  "text": "Password terlalu mudah ditebak"})
    return issues


# ── Startup / shutdown lifecycle ───────────────────────────────────────────────
@asynccontextmanager
async def _lifespan(app: FastAPI):
    """
    Tujuan : Muat model, ROCKYOU, dan bangun SHAP explainer sekali saat startup.
    Alasan : Operasi ini mahal; muat sekali dan simpan di state global
             agar setiap request tidak perlu memuatnya ulang.
    """
    global _model, _feature_cols, _class_names, _thresholds, _explainer

    # 1. Load model payload
    print(f"[startup] Loading model from {MODEL_PATH} ...")
    payload       = joblib.load(MODEL_PATH)
    _model        = payload["model"]
    _feature_cols = payload["feature_cols"]
    _class_names  = payload["class_names"]
    _thresholds   = np.array(payload["thresholds"], dtype=float)

    # 2. Load ROCKYOU dan verifikasi fingerprint
    print(f"[startup] Loading ROCKYOU from {ROCKYOU_PATH} ...")
    actual_size = load_rockyou(ROCKYOU_PATH)
    expected    = payload.get("rockyou_size", 0)
    if expected > 0 and actual_size != expected:
        raise RuntimeError(
            f"[startup] ROCKYOU mismatch: loaded {actual_size:,}, expected {expected:,}. "
            "Prediksi akan salah — periksa path rockyou.txt."
        )
    print(f"[startup] ROCKYOU loaded: {actual_size:,} passwords.")

    # 3. Verifikasi feature schema
    test_feat = extract_features("test")
    missing = [f for f in _feature_cols if f not in test_feat]
    if missing:
        raise RuntimeError(f"[startup] Fitur hilang dari extract_features(): {missing}")

    # 4. Build SHAP explainer
    # TreeExplainer untuk RF/XGB tidak membutuhkan background data.
    # Dibangun dari classifier asli (bukan Pipeline wrapper).
    clf        = _get_clf(_model)
    _explainer = shap.TreeExplainer(clf)
    print(f"[startup] SHAP explainer ready ({type(clf).__name__}).")

    print("[startup] Backend siap melayani request.")
    yield


# ── FastAPI app ────────────────────────────────────────────────────────────────
app = FastAPI(title="Obsidian Vault API", lifespan=_lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Batasi di production
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response schemas ─────────────────────────────────────────────────
class PasswordRequest(BaseModel):
    password: str

class _Metrics(BaseModel):
    entropy:   float
    diversity: float
    pattern:   float

class _CrackTimes(BaseModel):
    consumer:    float
    enterprise:  float
    nationState: float

class _Issue(BaseModel):
    type: str   # 'bad' | 'warn' | 'good'
    text: str

class AnalyzeResponse(BaseModel):
    score:      int
    state:      str
    levelText:  str
    metrics:    _Metrics
    crackTimes: _CrackTimes
    issues:     list[_Issue]

class _Contribution(BaseModel):
    feature:   str
    value:     float
    direction: str   # 'supports' | 'opposes'

class ShapResponse(BaseModel):
    label:         str
    confidence:    float
    probabilities: dict[str, float]
    contributions: list[_Contribution]


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    """Tujuan: Health check — pastikan model sudah termuat."""
    return {"status": "ok", "model_loaded": _model is not None}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(body: PasswordRequest):
    """
    Tujuan : Klasifikasikan kekuatan password dan kembalikan metrik lengkap.
    Alasan : Response shape dipertahankan sama dengan versi sebelumnya agar
             frontend tidak perlu berubah selain menerima label yang lebih akurat.
    """
    password = body.password

    if not password:
        return AnalyzeResponse(
            score=0, state="weak", levelText=_LEVEL_TEXT["weak"],
            metrics=_Metrics(entropy=0, diversity=0, pattern=0),
            crackTimes=_CrackTimes(consumer=0, enterprise=0, nationState=0),
            issues=[_Issue(type="bad", text="Password tidak boleh kosong")],
        )

    pred_idx, _proba, _feat_arr = _predict(password)
    ml_label = _class_names[pred_idx]
    state    = _ML_TO_UI.get(ml_label, ml_label)

    return AnalyzeResponse(
        score      = _SCORE[state],
        state      = state,
        levelText  = _LEVEL_TEXT[state],
        metrics    = _Metrics(**_compute_metrics(password)),
        crackTimes = _CrackTimes(**_compute_crack_times(password)),
        issues     = [_Issue(**i) for i in _generate_issues(password, state)],
    )


@app.post("/shap", response_model=ShapResponse)
def explain(body: PasswordRequest):
    """
    Tujuan : Kembalikan kontribusi fitur SHAP untuk password yang diberikan.
    Alasan : Endpoint terpisah (bukan bagian /analyze) agar analisis utama
             tetap cepat; penjelasan hanya dimuat saat pengguna memintanya.
    """
    password = body.password

    if not password:
        return ShapResponse(
            label="weak", confidence=1.0,
            probabilities={"weak": 1.0, "moderate": 0.0, "strong": 0.0},
            contributions=[],
        )

    pred_idx, proba, feat_arr = _predict(password)
    ml_label = _class_names[pred_idx]
    state    = _ML_TO_UI.get(ml_label, ml_label)

    # Hitung SHAP untuk sampel ini (shape bergantung versi shap — helper menangani)
    shap_raw = _explainer.shap_values(feat_arr)
    sv       = _get_shap_for_class(shap_raw, pred_idx)

    # Ambil 6 fitur dengan kontribusi absolut terbesar
    top_k   = 6
    top_idx = np.argsort(np.abs(sv))[-top_k:][::-1]

    contributions = [
        _Contribution(
            feature   = _feature_cols[int(i)],
            value     = float(sv[int(i)]),
            direction = "supports" if sv[int(i)] > 0 else "opposes",
        )
        for i in top_idx
    ]

    # Map probabilitas ke label frontend (medium → moderate)
    proba_mapped = {
        _ML_TO_UI.get(_class_names[i], _class_names[i]): float(proba[i])
        for i in range(len(_class_names))
    }

    return ShapResponse(
        label         = state,
        confidence    = float(proba[pred_idx]),
        probabilities = proba_mapped,
        contributions = contributions,
    )