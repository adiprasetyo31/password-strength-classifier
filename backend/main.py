# ── main.py ───────────────────────────────────────────────────────────────────
# Tujuan : FastAPI backend untuk Obsidian Vault.
#          Melayani dua endpoint: /analyze (klasifikasi) dan /shap (penjelasan).
# Alasan : Frontend hanya menampilkan level kekuatan password + analisis SHAP,
#          sehingga crack-times, security-issues, dan metrics dihapus dari API.
#          Thresholds dimuat dari payload .pkl (bukan hardcoded);
#          SHAP explainer dibangun sekali saat startup.
#
# Konsistensi training-serving ditegakkan MEKANIS saat startup:
# 1. payload["feature_version"] harus == features.FEATURE_VERSION
# 2. Jumlah kata rockyou yang dimuat harus == payload["rockyou_size"]
# 3. extract_features() harus menghasilkan semua kolom model
# Jika salah satu gagal, server MENOLAK START — server yang mati dengan
# pesan jelas lebih baik daripada server yang menyajikan prediksi salah.
# ──────────────────────────────────────────────────────────────────────────────

import os
from contextlib import asynccontextmanager

import joblib
import numpy as np
import pandas as pd
import shap
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from features import extract_features, load_rockyou, FEATURE_VERSION

# ── Konfigurasi path via env var (fleksibel untuk berbagai environment) ────────
# Alasan: Hindari hardcoded path agar mudah diubah saat deploy.
MODEL_PATH   = os.getenv("MODEL_PATH",   "model/password_classifier_structural.pkl")
ROCKYOU_PATH = os.getenv("ROCKYOU_PATH", "dataset/rockyou.txt")

# ── Label level untuk frontend ────────────────────────────────────────────────
# Label ML dipakai apa adanya (weak/medium/strong), tanpa penggantian nama
# level di lapisan API — konsisten dengan notebook, payload, dan laporan.
_SCORE:      dict[str, int] = {"weak": 20, "medium": 55, "strong": 85}
_LEVEL_TEXT: dict[str, str] = {
    "weak":   "WEAK SECURITY LEVEL",
    "medium": "MEDIUM SECURITY LEVEL",
    "strong": "STRONG SECURITY LEVEL",
}

# ── Label fitur Bahasa Indonesia untuk panel SHAP di frontend ─────────────────
# Satu sumber kebenaran di backend: frontend cukup menampilkan
# `feature_label` dari response /shap, tanpa mapping sendiri — sehingga
# fitur baru di versi berikutnya otomatis berlabel benar tanpa rilis frontend.
_FEATURE_LABELS: dict[str, str] = {
    "length":                 "Panjang password",
    "upper":                  "Jumlah huruf kapital",
    "lower":                  "Jumlah huruf kecil",
    "digit":                  "Jumlah angka",
    "symbol":                 "Jumlah simbol",
    "space_count":            "Jumlah spasi",
    "entropy":                "Entropi karakter",
    "unique_chars":           "Jumlah karakter unik",
    "unique_ratio":           "Rasio karakter unik",
    "digit_ratio":            "Rasio angka",
    "symbol_ratio":           "Rasio simbol",
    "upper_ratio":            "Rasio huruf kapital",
    "common_pattern":         "Mengandung pola umum",
    "has_sequential":         "Mengandung karakter sekuensial",
    "has_repeated":           "Mengandung karakter berulang",
    "char_variety":           "Variasi tipe karakter",
    "has_year":               "Mengandung tahun (19xx/20xx)",
    "max_digit_run":          "Deret angka terpanjang",
    "in_rockyou":             "Cocok persis di RockYou",
    "rockyou_base_match":     "Kata dasar ada di RockYou",
    "rockyou_core_match":     "Kata inti ada di RockYou",
    "ix_length_entropy":      "Interaksi panjang × entropi",
    "ix_length_unique_ratio": "Interaksi panjang × rasio unik",
    "ix_entropy_unique":      "Interaksi entropi × karakter unik",
    "ix_core_year":           "Interaksi kata bocor × tahun",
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
             Input TIDAK di-strip — " secret " != "secret"; satu-satunya
             normalisasi (truncate 100) terjadi di dalam extract_features().
    """
    feat     = extract_features(password)
    feat_df  = pd.DataFrame([feat])[_feature_cols]
    feat_arr = feat_df.values.astype(float)

    proba = _model.predict_proba(feat_arr)[0]
    # argmax(proba / threshold): threshold kecil = kelas lebih mudah dipilih
    pred  = int(np.argmax(proba / _thresholds))

    return pred, proba, feat_arr


# ── Startup / shutdown lifecycle ───────────────────────────────────────────────
@asynccontextmanager
async def _lifespan(app: FastAPI):
    """
    Tujuan : Muat model, ROCKYOU, validasi fingerprint, dan bangun SHAP
             explainer sekali saat startup.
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

    # 1b. Verifikasi versi skema fitur — mencegah model v5 disajikan
    #     dengan features.py versi lain (atau sebaliknya).
    model_ver = payload.get("feature_version")
    if model_ver != FEATURE_VERSION:
        raise RuntimeError(
            f"[startup] Feature version mismatch: model={model_ver!r}, "
            f"serving={FEATURE_VERSION!r}. Sinkronkan features.py dengan "
            f"notebook training, atau deploy model yang sesuai."
        )
    print(f"[startup] Feature version OK: {model_ver}")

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
    # TreeExplainer untuk RF/XGB; model non-tree ditolak dengan pesan jelas.
    clf = _get_clf(_model)
    _clf_type = type(clf).__name__
    if _clf_type not in ("RandomForestClassifier", "XGBClassifier"):
        raise RuntimeError(
            f"[startup] Endpoint /shap memakai TreeExplainer dan hanya "
            f"mendukung model tree (RF/XGBoost); model termuat: {_clf_type}. "
            f"Sesuaikan explainer jika model final berganti."
        )
    _explainer = shap.TreeExplainer(clf)
    print(f"[startup] SHAP explainer ready ({_clf_type}).")

    print(f"[startup] Model: {payload.get('model_name')} "
          f"[{payload.get('condition')}] | Thresholds: {payload.get('thresholds')}")
    print("[startup] Backend siap melayani request.")
    yield


# ── FastAPI app ────────────────────────────────────────────────────────────────
app = FastAPI(title="Obsidian Vault API", lifespan=_lifespan)

# Tujuan : Hanya origin frontend yang dikenal boleh memanggil API dari browser.
# Alasan : allow_origins=["*"] membuat situs mana pun bisa memakai API ini.
#          Saat deploy, set ALLOWED_ORIGINS="https://domain-frontend.com"
#          (pisahkan dengan koma jika lebih dari satu).
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# ── Request / Response schemas ─────────────────────────────────────────────────
class PasswordRequest(BaseModel):
    # PENTING: password TIDAK boleh di-strip/dinormalisasi di lapisan mana pun
    # (frontend, pydantic, endpoint) — " secret " != "secret".
    # max_length: tolak body raksasa sebelum diproses (fitur hanya memakai
    # 100 karakter pertama, jadi batas 1000 tidak mengubah hasil prediksi).
    password: str = Field(max_length=1000)

class AnalyzeResponse(BaseModel):
    score:     int
    state:     str
    levelText: str

class _Contribution(BaseModel):
    feature:       str   # nama fitur mentah (untuk debugging/log)
    feature_label: str   # label Bahasa Indonesia siap tampil di frontend
    value:         float
    direction:     str   # 'supports' | 'opposes'

class ShapResponse(BaseModel):
    label:         str
    confidence:    float
    probabilities: dict[str, float]
    contributions: list[_Contribution]


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    """Tujuan: Health check — pastikan model sudah termuat."""
    return {
        "status": "ok",
        "model_loaded": _model is not None,
        "feature_version": FEATURE_VERSION,
    }


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(body: PasswordRequest):
    """
    Tujuan : Klasifikasikan kekuatan password.
    Alasan : Frontend hanya menampilkan level kekuatan (score/state/levelText);
             crack-times, issues, dan metrics sudah tidak dipakai dan dihapus.
    """
    password = body.password

    if not password:
        return AnalyzeResponse(
            score=0, state="weak", levelText=_LEVEL_TEXT["weak"],
        )

    pred_idx, _proba, _feat_arr = _predict(password)
    state = _class_names[pred_idx]   # weak / medium / strong — apa adanya

    return AnalyzeResponse(
        score     = _SCORE[state],
        state     = state,
        levelText = _LEVEL_TEXT[state],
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
            probabilities={"weak": 1.0, "medium": 0.0, "strong": 0.0},
            contributions=[],
        )

    pred_idx, proba, feat_arr = _predict(password)
    state = _class_names[pred_idx]   # weak / medium / strong — apa adanya

    # Hitung SHAP untuk sampel ini (shape bergantung versi shap — helper menangani)
    shap_raw = _explainer.shap_values(feat_arr)
    sv       = _get_shap_for_class(shap_raw, pred_idx)

    # Ambil 6 fitur dengan kontribusi absolut terbesar
    top_k   = 6
    top_idx = np.argsort(np.abs(sv))[-top_k:][::-1]

    contributions = [
        _Contribution(
            feature       = _feature_cols[int(i)],
            feature_label = _FEATURE_LABELS.get(
                _feature_cols[int(i)], _feature_cols[int(i)]
            ),
            value         = float(sv[int(i)]),
            direction     = "supports" if sv[int(i)] > 0 else "opposes",
        )
        for i in top_idx
    ]

    return ShapResponse(
        label         = state,
        confidence    = float(proba[pred_idx]),
        probabilities = {
            _class_names[i]: float(proba[i]) for i in range(len(_class_names))
        },
        contributions = contributions,
    )