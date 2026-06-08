# ── features.py ───────────────────────────────────────────────────────────────
# Tujuan : Ekstraksi 20 fitur struktural dari satu password.
#          File ini adalah satu-satunya sumber kebenaran untuk feature engineering,
#          baik di training (notebook) maupun di serving (FastAPI).
# Alasan : Sentralisasi mencegah feature drift — perubahan di sini otomatis
#          berlaku di kedua tempat.
#
# PENTING : Jangan pernah mengubah logika extract_features tanpa melatih ulang
#           model, karena model sudah difit pada versi ini.
# ──────────────────────────────────────────────────────────────────────────────

import re
import string
import numpy as np

# ── ROCKYOU — dimuat sekali saat startup ──────────────────────────────────────
# Set ini dipakai oleh extract_features() untuk fitur in_rockyou dan
# rockyou_base_match. Di-populate oleh load_rockyou() di main.py saat startup.
ROCKYOU: set[str] = set()


def load_rockyou(path: str) -> int:
    """
    Tujuan : Muat rockyou.txt ke set ROCKYOU.
    Alasan : Set membership check O(1); harus dimuat sebelum request pertama.
    Return : Jumlah password yang dimuat (dipakai untuk verifikasi fingerprint).
    """
    global ROCKYOU
    try:
        with open(path, encoding="latin-1", errors="ignore") as f:
            ROCKYOU = {line.strip().lower() for line in f if line.strip()}
        return len(ROCKYOU)
    except FileNotFoundError:
        # Warning — fitur rockyou akan bernilai 0 dan prediksi akan bergeser.
        ROCKYOU = set()
        return 0


def extract_features(password: str) -> dict:
    """
    Tujuan : Ekstrak 20 fitur numerik dari satu password string.
    Alasan : Fitur ini identik dengan yang dipakai saat training model.
             Urutan kunci dict HARUS konsisten karena DataFrame dibangun
             dari list dict ini dan kolomnya mengikuti urutan insersi.
    """

    # ── Normalisasi input ──────────────────────────────────────────────────────
    # Truncate di 100 karakter untuk stabilitas fitur; konsisten dengan training.
    pw_raw = str(password).strip() if password is not None else ""
    if len(pw_raw) == 0:
        pw = ""
        n = 1   # Hindari division by zero
    else:
        pw = pw_raw[:100]
        n = len(pw)

    pw_lower = pw.lower()

    # ── Fitur struktural dasar ─────────────────────────────────────────────────
    upper = sum(c.isupper() for c in pw)
    lower = sum(c.islower() for c in pw)
    digit = sum(c.isdigit() for c in pw)
    symbol = sum(c in string.punctuation for c in pw)
    unique_chars = len(set(pw))

    # Entropy Shannon dari distribusi karakter aktual dalam password
    prob_e = [float(pw.count(c)) / n for c in dict.fromkeys(pw)]
    entropy = -sum(p * np.log2(p) for p in prob_e) if prob_e else 0.0

    feat: dict = {
        "length":       n,
        "upper":        upper,
        "lower":        lower,
        "digit":        digit,
        "symbol":       symbol,
        "entropy":      entropy,
        "unique_chars": unique_chars,
        "unique_ratio": unique_chars / n,
        "digit_ratio":  digit / n,
        "symbol_ratio": symbol / n,
        "upper_ratio":  upper / n,

        # Deteksi pola umum — daftar ini sama persis dengan training
        "common_pattern": int(any(p in pw_lower for p in [
            "123", "password", "qwerty", "abc", "admin",
            "111", "iloveyou", "welcome", "monkey", "dragon",
        ])),

        # Karakter sekuensial keyboard/alfabet
        "has_sequential": int(bool(re.search(
            r"(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf)",
            pw_lower,
        ))),

        # Karakter yang diulang ≥3 kali berturut-turut
        "has_repeated": int(bool(re.search(r"(.)\1{2,}", pw))),

        # Berapa tipe karakter yang hadir: upper / lower / digit / symbol
        "char_variety": sum([upper > 0, lower > 0, digit > 0, symbol > 0]),
    }

    # ── Fitur rockyou ──────────────────────────────────────────────────────────
    # Cek apakah password (lowercase) ada persis di ROCKYOU
    feat["in_rockyou"] = int(pw_lower in ROCKYOU)

    # Buang digit/simbol di akhir lalu cek base-nya di ROCKYOU
    # Contoh: "mandiri88" → base "mandiri" → cek di ROCKYOU
    base = re.sub(r"[\d\W]+$", "", pw_lower)
    feat["rockyou_base_match"] = int(len(base) >= 3 and base in ROCKYOU)

    # ── Fitur interaksi ────────────────────────────────────────────────────────
    # Fitur silang yang menangkap hubungan non-linear antar fitur dasar
    feat["ix_length_entropy"]      = feat["length"] * feat["entropy"]
    feat["ix_length_unique_ratio"] = feat["length"] * feat["unique_ratio"]
    feat["ix_entropy_unique"]      = feat["entropy"] * feat["unique_chars"]

    return feat