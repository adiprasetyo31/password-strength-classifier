# ── features.py ───────────────────────────────────────────────────────────────
# Tujuan : Ekstraksi 25 fitur struktural dari satu password.
#          File ini adalah satu-satunya sumber kebenaran untuk feature engineering,
#          baik di training (notebook) maupun di serving (FastAPI).
# Alasan : Sentralisasi mencegah feature drift — perubahan di sini otomatis
#          berlaku di kedua tempat.
#
# PENTING : Jangan pernah mengubah logika extract_features tanpa melatih ulang
#           model. Setiap perubahan logika WAJIB menaikkan FEATURE_VERSION,
#           dan main.py memvalidasi versi ini terhadap payload model saat load.
#
# Versi v5 (sinkron dengan notebook "v5-year-corematch"):
# - TANPA strip: spasi di awal/akhir adalah bagian sah dari password
#   (" secret " != "secret"); satu-satunya normalisasi adalah cast str
#   + truncate 100 karakter via normalize_password().
# - Fitur baru: space_count, has_year, max_digit_run, rockyou_core_match,
#   ix_core_year (hasil diagnostik error kritis weak->strong pada pola
#   kata+tahun, mis. mauricio1973 / 1988ponce).
# ──────────────────────────────────────────────────────────────────────────────

import hashlib
import re
import string
import numpy as np

# Versi skema fitur. HARUS sama dengan FEATURE_VERSION di notebook training
# dan dengan payload["feature_version"] di file model .pkl.
FEATURE_VERSION = "v5-year-corematch"

# ── ROCKYOU — dimuat sekali saat startup ──────────────────────────────────────
# Set ini dipakai oleh extract_features() untuk fitur in_rockyou,
# rockyou_base_match, dan rockyou_core_match.
# Di-populate oleh load_rockyou() di main.py saat startup.
def _hash64(word: str) -> bytes:
    """
    Tujuan : Hash 8 byte yang stabil untuk satu kata (bukan hash() bawaan
             Python, yang diacak per proses).
    Alasan : surrogatepass agar input JSON berisi surrogate tunggal tidak error.
    """
    return hashlib.blake2b(word.encode("utf-8", "surrogatepass"), digest_size=8).digest()


class _HashedSet:
    """
    Tujuan : Pengganti set[str] untuk ROCKYOU — mendukung `x in ROCKYOU`
             dan len() dengan array hash uint64 terurut (binary search).
    """

    def __init__(self, hashes: np.ndarray):
        self._hashes = hashes  # uint64 unik dan terurut (hasil np.unique)

    def __len__(self) -> int:
        return len(self._hashes)

    def __contains__(self, word: str) -> bool:
        h = np.frombuffer(_hash64(word), dtype="<u8")[0]
        i = np.searchsorted(self._hashes, h)
        return bool(i < len(self._hashes) and self._hashes[i] == h)


ROCKYOU: "set[str] | _HashedSet" = set()


def load_rockyou(path: str) -> int:
    """
    Tujuan : Muat rockyou.txt ke set ROCKYOU.
    Alasan : Set membership check O(1); harus dimuat sebelum request pertama.
             Entri di-strip+lower saat load karena newline/whitespace di file
             teks adalah artefak format file, bukan bagian password yang bocor.
    Return : Jumlah password yang dimuat (dipakai untuk verifikasi fingerprint
             terhadap payload["rockyou_size"]).
    """
    global ROCKYOU
    try:
        # Alasan bentuk data: set berisi 13,8 juta str memakan ~1,4 GB RAM,
        # tidak muat di hosting murah. Hash 64-bit (8 byte/entri, ~110 MB)
        # memberi hasil membership identik; peluang tabrakan hash
        # ~13,8 juta / 2^64 ≈ 1e-12 per query, jadi model tidak perlu dilatih ulang.
        digests = bytearray()
        with open(path, encoding="latin-1", errors="ignore") as f:
            for line in f:
                word = line.strip()
                if word:
                    digests += _hash64(word.lower())
        ROCKYOU = _HashedSet(np.unique(np.frombuffer(digests, dtype="<u8")))
        return len(ROCKYOU)
    except FileNotFoundError:
        # Fitur rockyou akan bernilai 0 dan prediksi akan bergeser —
        # main.py harus menolak start jika fingerprint tidak cocok.
        ROCKYOU = set()
        return 0


def normalize_password(password) -> str:
    """
    Tujuan : SATU-SATUNYA normalisasi yang diizinkan di seluruh pipeline:
             cast ke str + truncate 100 karakter. TANPA strip.
    Alasan : Konsistensi representasi — fungsi yang sama dipakai saat
             pelabelan zxcvbn di training, sehingga fitur di serving
             selalu melihat string yang identik dengan training.
             Spasi di awal/akhir adalah sinyal keamanan yang valid.
    """
    if password is None:
        return ""
    return str(password)[:100]


def extract_features(password: str) -> dict:
    """
    Tujuan : Ekstrak 25 fitur numerik dari satu password string.
    Alasan : Fitur ini identik dengan yang dipakai saat training model
             (notebook section 5, versi v5-year-corematch).
             Urutan kunci dict dijaga konsisten dengan notebook; di serving,
             urutan kolom final tetap ditegakkan oleh payload["feature_cols"].
    """

    # ── Normalisasi input (TANPA strip) ────────────────────────────────────────
    pw = normalize_password(password)
    n_real = len(pw)
    n = max(n_real, 1)  # Pengaman pembagian; "length" tetap memakai n_real
                        # sehingga password kosong menghasilkan length=0,
                        # identik dengan training.

    pw_lower = pw.lower()

    # ── Fitur struktural dasar ─────────────────────────────────────────────────
    upper  = sum(c.isupper() for c in pw)
    lower  = sum(c.islower() for c in pw)
    digit  = sum(c.isdigit() for c in pw)
    symbol = sum(c in string.punctuation for c in pw)
    space  = pw.count(" ")  # Spasi: bukan upper/lower/digit/punctuation,
                            # dihitung eksplisit sebagai sinyal tersendiri.

    unique_chars = len(set(pw))

    # Entropy Shannon dari distribusi karakter aktual dalam password
    prob_e = [float(pw.count(c)) / n for c in dict.fromkeys(pw)]
    entropy = -sum(p * np.log2(p) for p in prob_e) if prob_e else 0.0

    feat: dict = {
        "length":       n_real,
        "upper":        upper,
        "lower":        lower,
        "digit":        digit,
        "symbol":       symbol,
        "space_count":  space,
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

        # Karakter yang diulang >=3 kali berturut-turut
        "has_repeated": int(bool(re.search(r"(.)\1{2,}", pw))),

        # Berapa tipe karakter yang hadir: upper / lower / digit / symbol
        "char_variety": sum([upper > 0, lower > 0, digit > 0, symbol > 0]),
    }

    # ── Fitur pola tanggal/tahun (v5) ──────────────────────────────────────────
    # Hasil diagnostik error weak->strong: pola dominan adalah kata/nama +
    # tahun (mauricio1973, western1985, 1988ponce) dan tanggal penuh /
    # string dominan-digit (22031976g, 0147852369a). zxcvbn menghukum pola
    # ini lewat date matcher; fitur struktural lama buta terhadapnya.
    feat["has_year"] = int(bool(re.search(r"(19[0-9]{2}|20[0-2][0-9])", pw)))

    # Run digit terpanjang — menangkap string dominan-digit dan tanggal penuh
    _druns = re.findall(r"\d+", pw)
    feat["max_digit_run"] = max((len(r) for r in _druns), default=0)

    # ── Fitur rockyou ──────────────────────────────────────────────────────────
    # Lookup pada string mentah lower-case, TANPA strip — konsekuensi dari
    # prinsip "setiap karakter adalah sinyal": " secret " adalah password
    # berbeda dari "secret", statusnya di daftar kebocoran juga berbeda.
    feat["in_rockyou"] = int(pw_lower in ROCKYOU)

    # Base match (konservatif): buang digit/simbol di AKHIR saja.
    # Contoh: "mandiri88" -> "mandiri". Menangkap kata bocor berawalan
    # digit-sebagai-bagian-kata (4ever123 -> "4ever") yang core match
    # justru rusakkan.
    base = re.sub(r"[\d\W]+$", "", pw_lower)
    feat["rockyou_base_match"] = int(len(base) >= 3 and base in ROCKYOU)

    # Core match (v5, agresif): buang digit/simbol/underscore di AWAL dan
    # akhir — base match buta terhadap digit di depan (1988ponce, 008gustavo).
    # base & core dipertahankan keduanya: korelasi 0.93 tetapi masing-masing
    # punya cakupan eksklusif (base-only 1.871 baris, core-only 17.788 baris
    # pada dataset training).
    core = re.sub(r"^[\d\W_]+|[\d\W_]+$", "", pw_lower)
    feat["rockyou_core_match"] = int(len(core) >= 3 and core in ROCKYOU)

    # ── Fitur interaksi ────────────────────────────────────────────────────────
    # Fitur silang yang menangkap hubungan non-linear antar fitur dasar
    feat["ix_length_entropy"]      = feat["length"] * feat["entropy"]
    feat["ix_length_unique_ratio"] = feat["length"] * feat["unique_ratio"]
    feat["ix_entropy_unique"]      = feat["entropy"] * feat["unique_chars"]

    # Interaksi tajam (v5): kata-bocor + tahun = pola word+year klasik
    # yang menjadi sumber utama error kritis weak->strong sebelum v5.
    feat["ix_core_year"] = feat["rockyou_core_match"] * feat["has_year"]

    return feat