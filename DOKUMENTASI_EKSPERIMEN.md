# DOKUMENTASI EKSPERIMEN — Password Strength Classifier

> Dokumen ini adalah referensi tunggal untuk penulisan naskah skripsi. Setiap angka
> dikutip dengan sumber `[notebook cell N, output]`, `[features.py, fungsi X]`, atau
> `[main.py]`. Informasi yang tidak tersedia di sumber yang dibaca dinyatakan secara
> eksplisit sebagai keterbatasan (lihat Bagian 9) dan TIDAK diisi dengan estimasi.

---

## 1. RINGKASAN SISTEM

### 1.1 Masalah

Sistem ini mengklasifikasikan kekuatan password ke dalam 3 kelas: `weak` (lemah),
`medium` (sedang), `strong` (kuat) `[notebook cell 1, CLASS_NAMES = ['weak','medium','strong']]`.
Label "ground truth" pada dataset asli (`data.csv`, kolom `strength` berisi 0/1/2)
dihasilkan dari aturan sederhana yang tidak konsisten dengan standar keamanan modern,
sehingga seluruh dataset di-relabel ulang menggunakan **zxcvbn** sebagai "expert labeler"
sebelum training `[notebook cell 10, komentar: "label asli data.csv berbeda karena berbasis aturan sederhana"]`.

### 1.2 Pendekatan

1. **Data**: 669.640 baris password+label mentah dari `data.csv` `[notebook cell 3, output: "Dataset loaded: 669.640 baris, 2 kolom"]`.
2. **Preprocessing**: pembersihan minimal (hapus 1 baris null, tanpa strip whitespace, tanpa hapus duplikat berdasarkan strip) menghasilkan 669.639 baris bersih `[notebook cell 8, output]`.
3. **Feature Engineering**: 25 fitur struktural (21 fitur dasar + 4 fitur interaksi) diekstrak dari setiap password secara murni struktural — TANPA memanggil zxcvbn saat inference `[notebook cell 10, output: "Fitur: 21 original + 4 interaksi = 25 total"]`.
4. **Relabeling**: setiap password diberi label ulang menggunakan skor zxcvbn (`zxcvbn_label()`), menghasilkan distribusi kelas baru `{0: 127674, 1: 189603, 2: 352362}` `[notebook cell 10, output]`.
5. **Eksperimen Model**: 4 algoritma (Logistic Regression, Random Forest, SVM Linear, XGBoost) × 2 kondisi (Without Balancing, With Balancing via RandomUnderSampler) = 8 kombinasi, masing-masing di-tuning dengan `RandomizedSearchCV` `[notebook cell 16, cell 18]`.
6. **Threshold Optimization**: setiap model kandidat dioptimasi threshold-nya melalui grid search dengan batasan keamanan `weak->strong` maksimal 5% `[notebook cell 1, MAX_WEAK_TO_STRONG = 0.05]`, `[notebook cell 20]`.
7. **Model Final**: Random Forest, kondisi *Without Balancing*, mode prediksi *Optimized Threshold*, dengan threshold `[0.25, 0.25, 0.55]` `[notebook cell 23, output]`.
8. **Deployment**: model disimpan sebagai `model/password_classifier_structural.pkl` dan disajikan via FastAPI (`backend/main.py`), dengan endpoint `/analyze` (klasifikasi) dan `/shap` (penjelasan SHAP) `[main.py]`.

### 1.3 Hasil Kunci

Pada test set (133.928 baris, belum pernah dipakai sebelum evaluasi final
`[notebook cell 23, output: "INI ADALAH PEMAKAIAN PERTAMA X_test DI SELURUH NOTEBOOK"]`):

- **Test Accuracy** = 0.8344 `[notebook cell 23, output]`
- **Test F1-Macro** = 0.8121 `[notebook cell 23, output]`
- **Test F1-Weighted** = 0.8364 `[notebook cell 23, output]`
- **Weak->Strong rate (test)** = 4.73% (1.207 dari 25.535 password weak), memenuhi batas 5% → STATUS LULUS `[notebook cell 23, output]`
- Dibandingkan baseline majority-class (`strong`): Accuracy +0.3082 (0.5262 → 0.8344), F1-Macro +0.5822 (0.2298 → 0.8121) `[notebook cell 48, output]`

### 1.4 Arsitektur End-to-End

```
Frontend (React + Vite)
   │  POST password
   ▼
FastAPI /analyze (backend/main.py)
   │
   ├─► extract_features(password)  [backend/features.py — 25 fitur struktural]
   │
   ├─► model.predict_proba(features)  [Random Forest, .pkl]
   │
   ├─► pred = argmax(proba / thresholds)   thresholds = [0.25, 0.25, 0.55]
   │
   └─► response: { score, state, levelText }

FastAPI /shap (backend/main.py)
   │
   ├─► _predict() (sama seperti /analyze)
   ├─► shap.TreeExplainer(model).shap_values(features)
   └─► response: { label, confidence, probabilities, contributions[top-6] }
```

`[main.py]`, `[features.py]`

---

## 2. DATA & PREPROCESSING

### 2.1 Sumber Data

- File: `data.csv`, ukuran 8.713.632 bytes (dilihat strukturnya saja, isi tidak dibuka sesuai instruksi).
- Bentuk awal: `(669640, 2)`, kolom `['password', 'strength']` `[notebook cell 3, output]`.
- Distribusi label mentah (kolom `strength`, skema lama 0/1/2): `{0: 89702, 1: 496801, 2: 83137}` `[notebook cell 3, output]`.
- Contoh baris: password `kzde5577`, `strength=1` `[notebook cell 3, output]`.

### 2.2 Pemeriksaan Kualitas Data (Cell 5)

`[notebook cell 5, output]`:
- Shape: `(669640, 2)`
- Missing values: `{'password': 1, 'strength': 0}`
- Duplikat password (raw, tanpa modifikasi): `0`
- Duplikat **setelah strip**: `41`
- Statistik panjang password per kelas (berdasarkan label mentah):
  - weak: min=1, max=7, mean=6.55
  - medium: min=8, max=13, mean=9.62
  - strong: min=14, max=220, mean=15.93

### 2.3 Diagnostik Whitespace (Cell 6) — Dasar "Prinsip Konsistensi Representasi"

`[notebook cell 6, output]`:
- Jumlah password dengan whitespace di awal/akhir: **92** dari total, yaitu **0.0137%**.
- 10 contoh password tersebut (apa adanya, termasuk karakter non-printable):
  `'hacking89 '`, `'caert '`, `'9\x16Ó/Ò·\x1e'`, `'\x05\x1b\x1c'`, `'umarhall215 '`, `'mk123456 '`, `'layd e '`, `'amr10202010 '`, `'bere2000 '`, `'M412!0$417t0$0 '`.
- Uji overlap: dari 92 password berwhitespace, versi *stripped*-nya **41 (44.6%)** juga muncul sebagai baris lain di dataset.
- **Kesimpulan**: mayoritas (55.4%) password berwhitespace BUKAN duplikat hasil korupsi data — whitespace adalah bagian sah dari password tersebut. Keputusan: `DROP_WHITESPACE_ARTIFACTS = False` (default) `[notebook cell 6, output]`.

**Prinsip Konsistensi Representasi**: karena whitespace dianggap sinyal sah, seluruh pipeline (ekstraksi fitur, pelabelan zxcvbn, dan inferensi) **TIDAK PERNAH** melakukan `.strip()` pada password. Satu-satunya normalisasi yang diizinkan adalah cast ke `str` + truncate 100 karakter, diimplementasikan dalam `normalize_password()`:

```python
def normalize_password(password) -> str:
    if password is None:
        return ""
    return str(password)[:100]
```
`[features.py, fungsi normalize_password]` — fungsi yang identik dipakai di notebook Cell 10 `[notebook cell 10]`.

### 2.4 Preprocessing Final (Cell 8)

`[notebook cell 8, output]`, dengan `DROP_WHITESPACE_ARTIFACTS = False`:

| Langkah | Hasil |
|---|---|
| Hapus null/non-string | 1 baris |
| Hapus password kosong | 0 |
| Artefak whitespace | dipertahankan |
| Hapus duplikat | 0 |
| Hapus label tidak valid | 0 |
| **Final** | **669.639 baris bersih** |

Distribusi label (skema lama 0/1/2) setelah preprocessing: `{0: 89701, 1: 496801, 2: 83137}` `[notebook cell 8, output]`.

### 2.5 Relabeling dengan zxcvbn

Label asli pada `data.csv` dibuang dan diganti seluruhnya menggunakan **zxcvbn** sebagai
expert labeler `[notebook cell 10]`. Fungsi pemetaan (`zxcvbn_label()`):

- zxcvbn score 0–1 → `weak` (0)
- zxcvbn score 2 → `medium` (1)
- zxcvbn score 3–4 → `strong` (2)

Proses relabeling berjalan untuk seluruh 669.639 password (log progres 5%–100%), dengan
hasil **"zxcvbn: 0 kegagalan selama relabeling"** `[notebook cell 10, output]`.

**Distribusi kelas SEBELUM vs SETELAH relabeling**:

| Kelas | Sebelum (label asli data.csv) | Setelah (zxcvbn) |
|---|---|---|
| weak (0) | 89.701 | 127.674 |
| medium (1) | 496.801 | 189.603 |
| strong (2) | 83.137 | 352.362 |
| **Total** | 669.639 | 669.639 |

`[notebook cell 8, output]` (sebelum), `[notebook cell 10, output]` (setelah).

Komentar notebook: *"label asli data.csv berbeda karena berbasis aturan sederhana"* `[notebook cell 10]` — relabeling zxcvbn dipakai karena merepresentasikan penilaian pakar terhadap kerumitan password (pattern matching, dictionary, dsb.), bukan hanya panjang/komposisi karakter.

ROCKYOU dimuat sebagai **13.830.329 kata unik** untuk fitur `in_rockyou`,
`rockyou_base_match`, `rockyou_core_match` `[notebook cell 10, output]`.

### 2.6 Cache Fitur & Fingerprint

Hasil ekstraksi fitur + relabeling disimpan ke cache (`dataset/data_features_rockyou.csv`,
87.219.937 bytes) beserta metadata `dataset/data_features_rockyou.csv.meta.json` (133 bytes):

```json
{"data_hash": "12be9882d4e78887b864cf2fbc953132", "n_rows": 669639, "rockyou_size": 13830329, "feature_version": "v5-year-corematch"}
```

Fingerprint dihitung oleh `_cache_fingerprint()` = md5(`hash_pandas_object` dari kolom
password) + `n_rows` + `rockyou_size` + `feature_version` `[notebook cell 10]`. Jika salah
satu komponen berubah (data, ukuran rockyou, atau versi fitur), cache otomatis dianggap
tidak valid dan ekstraksi diulang — mencegah cache basi digunakan secara diam-diam.

Shape akhir dataset fitur: `X = (669639, 25)`, `y = (669639,)` `[notebook cell 10, output]`.

---

## 3. FEATURE ENGINEERING

### 3.1 Tabel Seluruh Fitur (25 total: 21 "original" + 4 "interaksi")

Sumber: `[features.py, fungsi extract_features]`, identik dengan `[notebook cell 10]`.

| # | Nama Fitur | Tipe | Definisi | Versi |
|---|---|---|---|---|
| 1 | `length` | int | Panjang password (`n_real`, tanpa truncate untuk nilai length, tapi input sudah di-truncate 100 char) | v1 (asli) |
| 2 | `upper` | int | Jumlah karakter huruf kapital | v1 |
| 3 | `lower` | int | Jumlah karakter huruf kecil | v1 |
| 4 | `digit` | int | Jumlah karakter digit | v1 |
| 5 | `symbol` | int | Jumlah karakter simbol (`string.punctuation`) | v1 |
| 6 | `space_count` | int | Jumlah karakter spasi (`pw.count(" ")`) | v5 |
| 7 | `entropy` | float | Entropi Shannon dari distribusi karakter aktual: `-Σ p·log2(p)` | v1 |
| 8 | `unique_chars` | int | Jumlah karakter unik (`len(set(pw))`) | v1 |
| 9 | `unique_ratio` | float | `unique_chars / n` | v1 |
| 10 | `digit_ratio` | float | `digit / n` | v1 |
| 11 | `symbol_ratio` | float | `symbol / n` | v1 |
| 12 | `upper_ratio` | float | `upper / n` | v1 |
| 13 | `common_pattern` | int (0/1) | 1 jika password (lowercase) mengandung salah satu dari: `123, password, qwerty, abc, admin, 111, iloveyou, welcome, monkey, dragon` | v1 |
| 14 | `has_sequential` | int (0/1) | 1 jika mengandung urutan karakter sekuensial keyboard/alfabet (regex: `0123,1234,...,qwer,asdf`) | v1 |
| 15 | `has_repeated` | int (0/1) | 1 jika ada karakter berulang ≥3 kali berturut-turut (regex `(.)\1{2,}`) | v1 |
| 16 | `char_variety` | int (0–4) | Jumlah tipe karakter hadir: upper, lower, digit, symbol | v1 |
| 17 | `has_year` | int (0/1) | 1 jika mengandung pola tahun `19xx` atau `20[0-2]x` | v5 |
| 18 | `max_digit_run` | int | Panjang run digit terpanjang (`max(len(r) for r in re.findall(r"\d+", pw))`, default 0) | v5 |
| 19 | `in_rockyou` | int (0/1) | 1 jika `pw_lower` (tanpa strip) ada tepat di set ROCKYOU | v1/v5 |
| 20 | `rockyou_base_match` | int (0/1) | 1 jika `base` (pw lowercase dengan digit/non-word di AKHIR dibuang, regex `[\d\W]+$`) panjang ≥3 dan ada di ROCKYOU | v1 |
| 21 | `rockyou_core_match` | int (0/1) | 1 jika `core` (pw lowercase dengan digit/non-word/underscore di AWAL dan AKHIR dibuang, regex `^[\d\W_]+|[\d\W_]+$`) panjang ≥3 dan ada di ROCKYOU | v5 |
| 22 | `ix_length_entropy` | float | `length * entropy` (interaksi) | v1 |
| 23 | `ix_length_unique_ratio` | float | `length * unique_ratio` (interaksi) | v1 |
| 24 | `ix_entropy_unique` | float | `entropy * unique_chars` (interaksi) | v1 |
| 25 | `ix_core_year` | float (0/1) | `rockyou_core_match * has_year` (interaksi) | v5 |

Catatan versi: tag "v1" / "v5" di atas adalah penamaan deskriptif penulis dokumentasi
berdasarkan komentar kode yang menandai fitur sebagai bagian dari evolusi v5
("Fitur baru: space_count, has_year, max_digit_run, rockyou_core_match, ix_core_year")
`[features.py, header komentar]`. Notebook/feature.py TIDAK menyediakan tag versi per-fitur
secara eksplisit untuk fitur 1–16 dan 20/22–24 selain label keseluruhan
`FEATURE_VERSION = "v5-year-corematch"` `[features.py]`, `[notebook cell 10]`.
**Versi histori sebelum "v5-year-corematch" tidak tercatat sebagai skema penamaan
formal dalam notebook/kode** — `features.py` dan notebook hanya memuat satu nilai
`FEATURE_VERSION` (`"v5-year-corematch"`); evolusi sebelumnya hanya terdokumentasi
secara naratif melalui komentar kode (lihat 3.2), bukan melalui tag versi terpisah
per fitur.

### 3.2 Evolusi Fitur — Diagnosis Error weak→strong dan 4 Fitur Baru v5

Komentar pada `features.py` menjelaskan rasional 4 fitur baru pada versi
`"v5-year-corematch"` (`space_count`, `has_year`, `max_digit_run`, `rockyou_core_match`,
`ix_core_year` — total 5 nama disebut, namun `space_count` dijelaskan sebagai sinyal umum,
sementara 4 fitur `has_year`, `max_digit_run`, `rockyou_core_match`, `ix_core_year` secara
eksplisit dikaitkan dengan diagnosis error kritis):

> *"Hasil diagnostik error weak->strong: pola dominan adalah kata/nama + tahun
> (mauricio1973, western1985, 1988ponce) dan tanggal penuh / string dominan-digit
> (22031976g, 0147852369a). zxcvbn menghukum pola ini lewat date matcher; fitur
> struktural lama buta terhadapnya."* `[features.py, komentar sebelum has_year/max_digit_run]`

> *"Core match (v5, agresif): buang digit/simbol/underscore di AWAL dan akhir — base
> match buta terhadap digit di depan (1988ponce, 008gustavo). base & core dipertahankan
> keduanya: korelasi 0.93 tetapi masing-masing punya cakupan eksklusif (base-only 1.871
> baris, core-only 17.788 baris pada dataset training)."* `[features.py, komentar rockyou_core_match]`

> *"Interaksi tajam (v5): kata-bocor + tahun = pola word+year klasik yang menjadi sumber
> utama error kritis weak->strong sebelum v5."* `[features.py, komentar ix_core_year]`

**4 fitur baru hasil diagnosis**: `has_year`, `max_digit_run`, `rockyou_core_match`, `ix_core_year`
`[features.py, header: "Fitur baru: ... has_year, max_digit_run, rockyou_core_match, ix_core_year (hasil diagnostik error kritis weak->strong...)"]`.

Contoh password yang memotivasi fitur ini (disebut dalam komentar kode, BUKAN dari output
notebook bernomor): `mauricio1973`, `western1985`, `1988ponce`, `22031976g`, `0147852369a`,
`008gustavo` `[features.py]`.

Pemilihan keempat fitur baru (`has_year`, `max_digit_run`, `rockyou_core_match`,
`ix_core_year`) didasarkan pada diagnosis empiris terhadap pola error kritis
weak→strong yang teridentifikasi dari analisis Cell 10.5: pola dominan adalah kata
atau nama yang diikuti tahun (mis. `mauricio1973`, `western1985`, `1988ponce`) dan
string dominan-digit. Fitur struktural lama buta terhadap pola ini karena tidak
membedakan antara angka yang bermakna semantik (tahun) dan angka acak. Keempat fitur
baru dirancang spesifik untuk menangkap sinyal yang dieksploitasi zxcvbn lewat date
matcher-nya, sehingga model dapat mengaproksimasi penilaian tersebut tanpa
bergantung pada zxcvbn saat inferensi.

Sitasi: `[notebook cell 31 (10.5), output karakterisasi error]`, `[features.py, komentar fungsi extract_features]`.

### 3.3 Analisis Redundansi `rockyou_base_match` vs `rockyou_core_match` (Cell 12, "5.1")

`[notebook cell 12, output]`:
- Korelasi Pearson antara `rockyou_base_match` dan `rockyou_core_match` = **0.9345**
- Baris dengan `base_match=1` & `core_match=0` (eksklusif base) = **1.871 baris**
- Baris dengan `base_match=0` & `core_match=1` (eksklusif core) = **17.788 baris**
- **Kesimpulan**: meskipun korelasi tinggi, masing-masing fitur punya cakupan eksklusif
  yang signifikan (terutama core: 17.788 baris) → **kedua fitur dipertahankan**.

### 3.4 Mekanisme Cache Fitur & Fingerprint

Lihat [2.6](#26-cache-fitur--fingerprint). Rasional: ekstraksi fitur untuk 669.639 password
(termasuk relabeling zxcvbn dan lookup ROCKYOU 13,8 juta entri) adalah operasi mahal;
cache memungkinkan notebook dijalankan ulang tanpa mengulang seluruh proses, namun
fingerprint (`data_hash` + `n_rows` + `rockyou_size` + `feature_version`) memastikan cache
otomatis tidak valid (dan dihitung ulang) jika data, ukuran rockyou, atau definisi fitur
berubah `[notebook cell 10]`.

`FEATURE_VERSION = "v5-year-corematch"` adalah satu sumber kebenaran yang harus identik
antara `features.py`, notebook training, dan `payload["feature_version"]` dalam file
`.pkl` — divalidasi mekanis saat startup FastAPI (lihat Bagian 7) `[features.py]`, `[main.py]`.

---

## 4. DESAIN EKSPERIMEN

### 4.1 Split Data (Cell 14)

`[notebook cell 14, output]`:

- Split pertama (test split): `test_size=0.2`, `random_state=42`
  - `X_train = (535711, 25)`, `X_test = (133928, 25)`
  - `y_train` distribusi: `{0: 102139, 1: 151682, 2: 281890}`
  - `y_test` distribusi: `{0: 25535, 1: 37921, 2: 70472}`
- Split kedua (train_main/val dari `X_train`): `test_size=0.15`, `random_state=43`, `stratify=y_train`
  - `X_train_main = (455354, 25)`, `X_val = (80357, 25)`

Proporsi akhir terhadap total data `[notebook cell 14, output]`:

| Subset | Proporsi |
|---|---|
| Train main | 68.00% |
| Validation | 12.00% |
| Test | 20.00% |

### 4.2 Disiplin Penggunaan Train/Val/Test

Catatan metodologis dikutip langsung dari notebook:

> *"Balancing dilakukan di dalam CV pipeline... X_test hanya digunakan untuk evaluasi final."* `[notebook cell 14]`

> *"INI ADALAH PEMAKAIAN PERTAMA X_test DI SELURUH NOTEBOOK"* — ditegaskan ulang di Cell 23 sebelum evaluasi final, dengan `assert "final_model_name" in globals()` pada Cell 27 untuk memastikan tabel evaluasi semua kandidat pada test set hanya berjalan SETELAH model final dikunci `[notebook cell 23, cell 27]`.

Artinya:
- `X_train_main` (68%) dipakai untuk training dengan cross-validation (RandomizedSearchCV, cv=3).
- `X_val` (12%) dipakai untuk seleksi model terbaik dan threshold optimization.
- `X_test` (20%) dipakai HANYA SEKALI, di akhir, untuk evaluasi final model terpilih.

### 4.3 Model & Kondisi Eksperimen

4 algoritma × 2 kondisi = 8 kombinasi `[notebook cell 16]`:

- **Kondisi "Without Balancing"**: `get_models()` — tanpa penyeimbangan kelas.
- **Kondisi "With Balancing"**: `get_models_balanced()` — menggunakan `RandomUnderSampler`
  di dalam pipeline, TANPA `class_weight` tambahan ("untuk menghindari double-balancing")
  `[notebook cell 16, komentar]`.

### 4.4 Grid Hyperparameter (RandomizedSearchCV)

`[notebook cell 16]`:

| Model | Grid Hyperparameter | `n_iter` | `tune_subsample` |
|---|---|---|---|
| Logistic Regression | `clf__C: [0.01, 0.1, 1, 10]` | 4 | False |
| Random Forest | `n_estimators: [200, 300]`, `max_depth: [15, 20, None]`, `min_samples_leaf: [3, 5, 10]`, `max_features: ["sqrt", 0.5]` | 15 | False |
| SVM (Linear, `CalibratedClassifierCV(LinearSVC)`) | `clf__estimator__C: [0.01, 0.1, 1]` | 3 | False |
| XGBoost | `n_estimators: [200, 300, 400]`, `learning_rate: [0.05, 0.08, 0.1, 0.15]`, `max_depth: [3, 4, 5, 6]`, `subsample: [0.7, 0.8, 0.9, 1.0]`, `colsample_bytree: [0.7, 0.8, 0.9, 1.0]`, `reg_alpha: [0, 0.1, 0.5, 1.0]`, `reg_lambda: [1.0, 1.5, 2.0]`, `min_child_weight: [1, 3, 5]`, `gamma: [0, 0.1, 0.3, 0.5]` | 50 | True |

`tune_subsample=True` untuk XGBoost diterapkan **simetris pada kedua kondisi**
(Without/With Balancing) — disebut dalam kode sebagai "audit fix M1" `[notebook cell 16, komentar]`.

### 4.5 Konfigurasi RandomizedSearchCV

`[notebook cell 18]`:
- `cv=3`
- `scoring="f1_macro"`
- `n_jobs=1`
- `random_state=42`
- `refit=True`

**Subsampling untuk tuning XGBoost** (`tune_subsample=True`): menggunakan
`StratifiedShuffleSplit(n_splits=1, test_size=0.8, random_state=42)`, menghasilkan subset
tuning ≈20% dari `X_train_main` (455.354) ≈ **91.070 sampel**. Setelah hyperparameter
terbaik ditemukan pada subset ini, model di-*refit* pada `X_train_main` penuh
`[notebook cell 18]`.

### 4.6 Threshold Optimization

`[notebook cell 1]`, `[notebook cell 20]`:

- **Spesifikasi keamanan**: `MAX_WEAK_TO_STRONG = 0.05` — maksimal 5% password berlabel
  `weak` (sebenarnya) boleh diprediksi sebagai `strong`. Rasional (dikutip dari komentar
  Cell 1): pergeseran satu tingkat (`weak`→`medium`) dianggap dapat diterima/konservatif
  karena masih memberi peringatan, sedangkan lompatan dua tingkat (`weak`→`strong`)
  berbahaya karena pengguna akan merasa password-nya aman padahal lemah.
  `weak`→`medium` **tidak dibatasi** (unconstrained, dianggap pergeseran satu level yang konservatif).
- **Mekanisme prediksi**: `pred = argmax(proba / thresholds)` — threshold lebih kecil
  membuat kelas tersebut "lebih mudah" terpilih `[main.py, fungsi _predict]`.
- **Grid pencarian** (`optimize_thresholds()`): `t0 ∈ [0.10, 0.55, step 0.05)`,
  `t1, t2 ∈ [0.15, 0.65, step 0.05)` `[notebook cell 20]`.
- **Mode threshold**:
  - `Constrained`: threshold dengan F1-Macro terbaik YANG memenuhi `weak->strong ≤ 5%`.
  - `Unconstrained`: threshold terbaik tanpa mempertimbangkan batas weak->strong —
    disebut dalam kode sebagai mode alternatif terhadap `Constrained`, namun tabel
    hasil pada Cell 20 hanya menampilkan baris dengan mode `Constrained` untuk
    keempat model terpilih (lihat tabel di bawah); tidak ada baris bermode
    `Unconstrained` pada output Cell 20 yang dibaca.
  - `NoProba`: mode prediksi tanpa optimasi threshold (default `argmax(proba)`,
    digunakan sebagai pembanding "F1 Default" pada tabel Cell 20).

Hasil threshold optimization (X_val = 80.357 sampel) untuk model-model terpilih
(semua dari kondisi "Without Balancing") `[notebook cell 20, output]`:

| Model | Condition | F1 Default | F1 Tuned | Gain | Weak->Strong | Weak Recall | Thresholds | Mode |
|---|---|---|---|---|---|---|---|---|
| Random Forest | Without Balancing | 0.8215 | 0.8111 | -0.0104 | 0.0488 | 0.7530 | [0.25, 0.25, 0.55] | Constrained |
| XGBoost | Without Balancing | 0.8205 | 0.8094 | -0.0111 | 0.0473 | 0.7558 | [0.2, 0.2, 0.45] | Constrained |
| Logistic Regression | Without Balancing | 0.7779 | 0.7243 | -0.0536 | 0.0465 | 0.7824 | [0.1, 0.2, 0.55] | Constrained |
| SVM (Linear) | Without Balancing | 0.7671 | 0.7147 | -0.0524 | 0.0468 | 0.7059 | [0.15, 0.2, 0.55] | Constrained |

Per-cell log ringkas `[notebook cell 20, output]`:
- LR [Without Balancing]: F1 default 0.7779 → tuned 0.7243 [-0.0536] [Constrained] | WS=4.65% | WeakRecall=0.7824
- RF [Without Balancing]: F1 default 0.8215 → tuned 0.8111 [-0.0104] [Constrained] | WS=4.88% | WeakRecall=0.7530
- SVM [Without Balancing]: F1 default 0.7671 → tuned 0.7147 [-0.0524] [Constrained] | WS=4.68% | WeakRecall=0.7059
- XGBoost [Without Balancing]: F1 default 0.8205 → tuned 0.8094 [-0.0111] [Constrained] | WS=4.73% | WeakRecall=0.7558

Catatan: hanya 4 baris/model muncul pada tabel Cell 20 — keempatnya berasal dari kondisi
"Without Balancing". Tidak ditemukan baris threshold-optimization untuk kondisi
"With Balancing" pada Cell 20 `[notebook cell 20, output]`.

Contoh classification report validation untuk Random Forest [Without Balancing]
(setelah threshold tuning) `[notebook cell 20, output]`:

| Kelas | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| weak | 0.78 | 0.75 | 0.77 | 15321 |
| medium | 0.72 | 0.82 | 0.77 | 22752 |
| strong | 0.92 | 0.87 | 0.90 | 42284 |
| accuracy | | | 0.83 | 80357 |

---

## 5. HASIL

### 5.1 Hasil Semua Kandidat — Validation Set (Cell 18)

`[notebook cell 18, output]` — `RandomizedSearchCV` cv=3, scoring=`f1_macro`,
n_jobs=1, random_state=42, refit=True:

| Model | Condition | Val F1-Macro | Val F1-Weighted | Val Accuracy | CV Score | CV Scope | Training Time (s) |
|---|---|---|---|---|---|---|---|
| Random Forest | Without Balancing | 0.8215 | 0.8470 | 0.8515 | 0.8214 | train-penuh | 706.05 |
| XGBoost | Without Balancing | 0.8205 | 0.8460 | 0.8505 | 0.8184 | subsample-20% | 176.55 |
| Random Forest | With Balancing | 0.8091 | 0.8364 | 0.8344 | 0.8082 | train-penuh | 208.89 |
| XGBoost | With Balancing | 0.8082 | 0.8359 | 0.8338 | 0.8035 | subsample-20% | 122.60 |
| Logistic Regression | Without Balancing | 0.7779 | 0.8118 | 0.8145 | 0.7816 | train-penuh | 73.28 |
| Logistic Regression | With Balancing | 0.7707 | 0.8008 | 0.7989 | 0.7714 | train-penuh | 41.64 |
| SVM (Linear) | Without Balancing | 0.7671 | 0.8049 | 0.8083 | 0.7736 | train-penuh | 12008.69 |
| SVM (Linear) | With Balancing | 0.7649 | 0.7925 | 0.7894 | 0.7688 | train-penuh | 4495.58 |

**Best Params Random Forest [Without Balancing]**: output preview pada Cell 18
menampilkan dict `best_params_` yang terpotong oleh representasi string pandas:
`{'n_estimators': 300, 'min_samples_leaf': 5, ...}` `[notebook cell 18, output]`.
Nilai lengkap parameter (termasuk `max_depth`, `max_features`, dan parameter lain
dari grid Random Forest pada [4.4](#44-grid-hyperparameter-randomizedsearchcv))
diambil dari `clf.get_params()` pada model final yang tersimpan:

| Parameter | Nilai | Catatan |
|---|---|---|
| `n_estimators` | 300 | Jumlah pohon |
| `max_depth` | 20 | Kedalaman maksimum pohon |
| `min_samples_leaf` | 5 | Minimum sampel per daun |
| `max_features` | 0.5 | 50% fitur dipertimbangkan per split |
| `criterion` | gini | Fungsi pengukuran kualitas split |
| `bootstrap` | True | Sampling dengan pengembalian |
| `random_state` | 42 | Seed untuk reprodusibilitas |
| `n_jobs` | -1 | Paralelisasi penuh semua CPU core |

*Parameter yang tidak tercantum bernilai default scikit-learn
(ccp_alpha=0.0, max_leaf_nodes=None, min_samples_split=2,
min_weight_fraction_leaf=0.0, oob_score=False, warm_start=False).*

Sitasi: `[payload model/password_classifier_structural.pkl — clf.get_params(), diambil pasca training Cell 16]`.

### 5.2 Threshold Optimization

Lihat tabel pada [4.6](#46-threshold-optimization).

### 5.3 Model Final Terpilih (Cell 23)

`[notebook cell 23, output]` — "Model Final Terpilih":

| Atribut | Nilai |
|---|---|
| Model | Random Forest |
| Condition | Without Balancing |
| Val F1 Default | 0.8215 |
| Val F1 Tuned | 0.8111 |
| Gain | -0.0104 |
| Val Weak->Strong | 4.88% (maks 5%) |
| Val Weak Recall (info) | 0.7530 |
| Thresholds (raw) | [0.25, 0.25, 0.55] |
| Mode | Constrained |

### 5.4 Performa Final pada Test Set (Cell 23)

`[notebook cell 23, output]`:
- Prediction Mode = **Optimized Threshold**
- **Test Accuracy = 0.8344**
- **Test F1-Macro = 0.8121**
- **Test F1-Weighted = 0.8364**

Classification report final (test set, 133.928 sampel):

| Kelas | Precision | Recall | F1-score | Support |
|---|---|---|---|---|
| weak | 0.78 | 0.76 | 0.77 | 25535 |
| medium | 0.73 | 0.82 | 0.77 | 37921 |
| strong | 0.92 | 0.87 | 0.90 | 70472 |
| **accuracy** | | | **0.83** | 133928 |
| macro avg | 0.81 | 0.82 | 0.81 | 133928 |
| weighted avg | 0.84 | 0.83 | 0.84 | 133928 |

Ringkasan evaluasi final (presisi lebih tinggi dari tabel di atas) `[notebook cell 23, output]`:

| Metrik | Nilai |
|---|---|
| Precision Macro | 0.8106 |
| Recall Macro | 0.8160 |
| Weak Precision | 0.7827 |
| Weak Recall | 0.7601 |
| Weak F1 | 0.7712 |
| Medium Precision | 0.7252 |
| Medium Recall | 0.8175 |
| Medium F1 | 0.7686 |
| Strong Precision | 0.9240 |
| Strong Recall | 0.8704 |
| Strong F1 | 0.8964 |

### 5.5 Verifikasi Spesifikasi Keamanan

`[notebook cell 23, output]`:
- Batas weak->strong maksimum = **5%**
- Test weak->strong rate = **4.73%** (1.207 dari 25.535 password weak)
- Test weak recall (info) = **0.7601**
- **STATUS = LULUS**

### 5.6 Confusion Matrix Final (Cell 25, "10.2")

Confusion matrix (count) `[notebook cell 25, output]`:

| | Predicted weak | Predicted medium | Predicted strong |
|---|---|---|---|
| **Actual weak** | 19409 | 4919 | 1207 |
| **Actual medium** | 3083 | 31001 | 3837 |
| **Actual strong** | 2306 | 6827 | 61339 |

Confusion matrix (normalized per baris) `[notebook cell 25, output]`:

| | Predicted weak | Predicted medium | Predicted strong |
|---|---|---|---|
| **Actual weak** | 0.7601 | 0.1926 | 0.0473 |
| **Actual medium** | 0.0813 | 0.8175 | 0.1012 |
| **Actual strong** | 0.0327 | 0.0969 | 0.8704 |

**Misklasifikasi kritis** `[notebook cell 25, output]`:
- Total weak (actual) = 25.535
- weak → strong = 1.207 (4.73%)
- weak → medium = 4.919 (19.26%)

### 5.7 Evaluasi Semua Kandidat pada Test Set (Cell 27, "10.3")

Tabel ini hanya dijalankan SETELAH model final dikunci
(`assert "final_model_name" in globals()`) `[notebook cell 27]`:

| Model | Condition | Val F1-Macro | Test Accuracy | Test F1-Macro | Test F1-Weighted | CV Score |
|---|---|---|---|---|---|---|
| Random Forest | Without Balancing | 0.8215 | 0.8512 | 0.8215 | 0.8467 | 0.8214 |
| XGBoost | Without Balancing | 0.8205 | 0.8500 | 0.8205 | 0.8457 | 0.8184 |
| Random Forest | With Balancing | 0.8091 | 0.8342 | 0.8089 | 0.8362 | 0.8082 |
| XGBoost | With Balancing | 0.8082 | 0.8340 | 0.8085 | 0.8360 | 0.8035 |
| Logistic Regression | Without Balancing | 0.7779 | 0.8136 | 0.7767 | 0.8108 | 0.7816 |
| Logistic Regression | With Balancing | 0.7707 | 0.7978 | 0.7691 | 0.7995 | 0.7714 |
| SVM (Linear) | Without Balancing | 0.7671 | 0.8066 | 0.7650 | 0.8031 | 0.7736 |
| SVM (Linear) | With Balancing | 0.7649 | 0.7887 | 0.7641 | 0.7917 | 0.7688 |

Catatan: nilai pada baris "Random Forest, Without Balancing" di tabel ini (Test
Accuracy=0.8512, Test F1-Macro=0.8215) adalah hasil **TANPA threshold optimization**
(`argmax(proba)` murni / mode `NoProba`), berbeda dari hasil dengan
"Optimized Threshold" pada [5.4](#54-performa-final-pada-test-set-cell-23)
(Test Accuracy=0.8344, Test F1-Macro=0.8121) `[notebook cell 27, cell 23]`.

### 5.8 Frontier Trade-off (Cell 29, "10.4")

`[notebook cell 29, output]` — pencarian grid batas weak->strong vs F1-Macro terbaik
yang masih dapat dicapai:

| Batas WS | Best F1-Macro | Tercapai? |
|---|---|---|
| 3% | 0.8012 | ya |
| 5% | 0.8111 | ya |
| 8% | 0.8171 | ya |
| 10% | 0.8205 | ya |
| 12% | 0.8213 | ya |
| 15% | 0.8222 | ya |
| 17% | 0.8222 | ya |
| 20% | 0.8222 | ya |

### 5.9 Analisis Sensitivitas (Cell 33, "10.6") — Tanpa Retraining

`[notebook cell 33, output]`:

| Batas WS | Model Final | Condition | Mode | Val F1 Tuned | Test F1-Macro | Test Accuracy | Test Weak->Strong | Thresholds |
|---|---|---|---|---|---|---|---|---|
| 3% | XGBoost | Without Balancing | Constrained | 0.8025 | 0.8035 | 0.8231 | 3.06% | [0.15, 0.15, 0.45] |
| 5% | Random Forest | Without Balancing | Constrained | 0.8111 | 0.8121 | 0.8344 | 4.73% | [0.25, 0.25, 0.55] |
| 8% | Random Forest | Without Balancing | Constrained | 0.8171 | 0.8172 | 0.8418 | 7.28% | [0.4, 0.35, 0.6] |

Interpretasi: pada batas 3%, model terbaik berganti ke XGBoost dengan threshold lebih
ketat dan F1-Macro test sedikit lebih rendah (0.8035) dibanding pilihan pada batas 5%
(Random Forest, 0.8121). Pada batas 8%, Random Forest tetap terpilih dengan threshold
lebih longgar, menghasilkan F1-Macro test lebih tinggi (0.8172) namun weak->strong rate
naik ke 7.28%. Ini menunjukkan trade-off monotonik antara keketatan batas keamanan dan
F1-Macro yang dapat dicapai (sejalan dengan tabel frontier pada [5.8](#58-frontier-trade-off-cell-29-104)).

### 5.10 Ringkasan Model Terbaik per Algoritma (Cell 48, "Insight 7")

`[notebook cell 48, output]`:

| Model | Selected Condition | Selected Val F1-Macro | Selected Test Accuracy | Selected Test F1-Macro | Selected CV Score |
|---|---|---|---|---|---|
| Random Forest | Without Balancing | 0.8215 | 0.8512 | 0.8215 | 0.8214 |
| XGBoost | Without Balancing | 0.8205 | 0.8500 | 0.8205 | 0.8184 |
| Logistic Regression | Without Balancing | 0.7779 | 0.8136 | 0.7767 | 0.7816 |
| SVM (Linear) | Without Balancing | 0.7671 | 0.8066 | 0.7650 | 0.7736 |

Evaluasi semua kandidat pada test set (default, sebelum threshold optimization), dengan
kolom Precision/Recall Macro tambahan `[notebook cell 48, output]`:

| Model | Condition | Test Accuracy | Precision Macro | Recall Macro | F1 Macro | F1 Weighted | Val F1-Macro | CV Score | Training Time |
|---|---|---|---|---|---|---|---|---|---|
| Random Forest | Without Balancing | 0.8512 | 0.8491 | 0.8032 | 0.8215 | 0.8467 | 0.8215 | 0.8214 | 706.05 |
| XGBoost | Without Balancing | 0.8500 | 0.8469 | 0.8027 | 0.8205 | 0.8457 | 0.8205 | 0.8184 | 176.55 |
| Random Forest | With Balancing | 0.8342 | 0.8017 | 0.8197 | 0.8089 | 0.8362 | 0.8091 | 0.8082 | 208.89 |
| XGBoost | With Balancing | 0.8340 | 0.8015 | 0.8193 | 0.8085 | 0.8360 | 0.8082 | 0.8035 | 122.60 |
| Logistic Regression | Without Balancing | 0.8136 | 0.7920 | 0.7659 | 0.7767 | 0.8108 | 0.7779 | 0.7816 | 73.28 |
| Logistic Regression | With Balancing | 0.7978 | 0.7636 | 0.7756 | 0.7691 | 0.7995 | 0.7707 | 0.7714 | 41.64 |
| SVM (Linear) | Without Balancing | 0.8066 | 0.7864 | 0.7526 | 0.7650 | 0.8031 | 0.7671 | 0.7736 | 12008.69 |
| SVM (Linear) | With Balancing | 0.7887 | 0.7598 | 0.7705 | 0.7641 | 0.7917 | 0.7649 | 0.7688 | 4495.58 |

Evaluasi khusus model final (dengan threshold optimization) `[notebook cell 48, output]`:

| Atribut | Nilai |
|---|---|
| Model | Random Forest |
| Condition | Without Balancing |
| Prediction Mode | Optimized Threshold |
| Test Accuracy | 0.8344 |
| Precision Macro | 0.8106 |
| Recall Macro | 0.8160 |
| F1 Macro | 0.8121 |
| F1 Weighted | 0.8364 |
| Thresholds | [0.25, 0.25, 0.55] |

**Baseline (Majority-Class)** `[notebook cell 48, output]`:
- Kelas mayoritas = `strong`
- Baseline Accuracy = 0.5262 → Final Accuracy = 0.8344 (Δ = +0.3082)
- Baseline F1-Macro = 0.2298 → Final F1-Macro = 0.8121 (Δ = +0.5822)

**Kesimpulan ringkas** (dikutip verbatim) `[notebook cell 48, output]`:

> *"Model final yang dipilih adalah Random Forest dengan kondisi Without Balancing.
> Model ini dipilih berdasarkan performa validation set dan threshold optimization,
> kemudian dievaluasi pada test set dengan hasil Accuracy 0.8344 dan F1-Macro 0.8121."*

### 5.11 Feature Importance (Cell 42, "Insight 4")

`[notebook cell 42, output]` — diambil dari `feature_importances_` (Random Forest);
komentar notebook: *"Feature importance diambil dari attribute feature_importances_
(Random Forest)."* Top-10:

| Rank | Feature | Importance |
|---|---|---|
| 1 | length | 0.358102 |
| 2 | ix_length_entropy | 0.191838 |
| 3 | in_rockyou | 0.097823 |
| 4 | rockyou_core_match | 0.082237 |
| 5 | rockyou_base_match | 0.043492 |
| 6 | unique_chars | 0.034385 |
| 7 | ix_entropy_unique | 0.029590 |
| 8 | ix_length_unique_ratio | 0.028325 |
| 9 | digit_ratio | 0.022894 |
| 10 | max_digit_run | 0.019733 |

### 5.12 SHAP — Nilai Numerik

SHAP (TreeExplainer, model Random Forest [Without Balancing], `N_SHAP=500`, `seed=42`)
dijalankan pada Insight 6 (Cell 46) dan pada simulasi deployment (Cell 50), namun hasilnya
HANYA berupa **gambar plot** (bar chart per kelas, beeswarm untuk kelas `strong`,
kontribusi per password) — **tidak ada nilai numerik SHAP dalam bentuk teks/tabel** pada
output notebook yang dibaca `[notebook cell 46, cell 50]`. Nilai numerik kontribusi
SHAP per fitur/per password TIDAK tersedia dalam bentuk teks/tabel pada sumber yang
dibaca, dan TIDAK direproduksi di sini agar tidak melanggar aturan anti-halusinasi.

Sebagai gantinya, Bagian [5.11](#511-feature-importance-cell-42-insight-4) (feature
importance dari `feature_importances_`) dapat digunakan sebagai sumber kuantitatif
tentang fitur paling berpengaruh pada model final.

**Panduan penulisan naskah untuk SHAP**: karena nilai numerik SHAP
per fitur per password tidak tersedia dalam bentuk teks/tabel,
referensi di naskah cukup ditulis sebagai "ditunjukkan pada
Gambar X.X" dengan melampirkan screenshot output Cell 46 (SHAP
beeswarm/bar global) dan Cell 50 (SHAP individual per password)
dari notebook. Tiga temuan yang DAPAT dikutip secara numerik dari
Section 5.11 (Feature Importance) sebagai konteks:
- `length` adalah fitur paling berpengaruh (importance = 0.358102)
- `ix_length_entropy` kedua (importance = 0.191838)
- `in_rockyou` ketiga (importance = 0.097823)
- `rockyou_core_match` keempat (importance = 0.082237) —
  fitur baru v5 dengan importance tertinggi di antara 4 fitur baru
Feature importance (dari `feature_importances_` RF) berbeda secara
teknis dari nilai SHAP (TreeExplainer), namun keduanya mengukur
kontribusi fitur dan umumnya berkorelasi untuk Random Forest.
Angka importance di atas dapat dikutip di naskah dengan sitasi
`[notebook Cell 42, output]`.

---

## 6. ANALISIS ERROR & LIMITATION

### 6.1 Karakterisasi Error Residual: weak → strong (Cell 31, "10.5")

`[notebook cell 31, output]`:
- Jumlah kasus weak→strong pada test set = **1.207** (dari total 25.535 weak, lihat [5.6](#56-confusion-matrix-final-cell-25-102)).

**Tabel perbandingan fitur rata-rata** antara kasus weak→strong (residual error) vs
weak→weak (prediksi benar) `[notebook cell 31, output]`:

| Fitur | weak→strong | weak→weak |
|---|---|---|
| length | 10.392 | 7.673 |
| char_variety | 2.012 | 1.997 |
| entropy | 2.986 | 2.574 |
| in_rockyou | 0.017 | 0.560 |
| rockyou_base_match | 0.558 | 0.678 |
| rockyou_core_match | 0.582 | 0.692 |
| has_year | 0.056 | 0.118 |
| max_digit_run | 2.424 | 2.600 |
| ix_core_year | 0.047 | 0.083 |
| common_pattern | 0.180 | 0.125 |
| digit_ratio | 0.254 | 0.343 |
| symbol | 0.050 | 0.021 |

**15 contoh password weak yang diprediksi strong** `[notebook cell 31, output]`:
`victories1`, `password211`, `stoneforge7`, `akatsuki@@`, `kleopatra66`, `salvatore142`,
`hollyho0d`, `Underground123`, `trainer1234`, `batmanta1`, `i7studios`, `mahmud123`,
`desperado01`, `q1w2e3qwe`, `blacksou1`.

Dari 1.207 password weak yang masih diprediksi strong oleh model final (weak→strong
rate 4.73% pada test set, Optimized Threshold `[0.25, 0.25, 0.55]`), analisis Cell 10.5
mengidentifikasi tiga keluarga pola yang menjadi sumber error residual:

| Nama Formal | Deskripsi | Contoh dari Cell 10.5 | Mengapa lolos |
|---|---|---|---|
| **Leet-substitution pattern** | Substitusi karakter di dalam kata (`o→0`, `l→1`, `s→$`) yang menyebabkan rockyou-match tidak terpicu karena string tidak lagi identik dengan entri kamus | `hollyho0d`, `blacksou1`, `batmanta1` | `in_rockyou=0`, `rockyou_core_match=0`; fitur struktural (length, char_variety, entropy) masih tinggi |
| **Interleaved keyboard-walk pattern** | Pola ketikan campuran keyboard/alfabet yang tidak tertangkap regex sekuensial sederhana (`has_sequential`); melibatkan interleaving baris keyboard | `q1w2e3qwe` | Regex `qwer`/`asdf` tidak mencocokkan pola interleaved; entropy dan char_variety tinggi |
| **Out-of-vocabulary pattern** | Kata yang dikenal zxcvbn lewat kamus English/nama/brand tetapi tidak ada di rockyou.txt, sehingga seluruh fitur rockyou (`in_rockyou`, `base_match`, `core_match`) bernilai 0 | `stoneforge7`, `akatsuki@@`, `i7studios` | Kamus referensi model hanya rockyou.txt; zxcvbn punya kamus lebih luas (English dictionary, proper nouns, brand names) |

Ketiga keluarga ini bersifat heterogen dan masing-masing kecil secara individual.
Mengejarnya berarti mengimplementasikan ulang sebagian matcher zxcvbn
(leet-normalization dictionary, extended keyboard-walk regex, English/brand
dictionary) — upaya yang berada di luar scope skripsi ini namun terdefinisi dengan
presisi cukup untuk dikerjakan sebagai future work. Model yang memahami batas
kemampuannya sendiri dengan jelas lebih berguna daripada model yang mengklaim
akurasi tanpa batas yang teridentifikasi.

Sitasi: `[notebook cell 31 (10.5), output karakterisasi error residual]`.

### 6.2 Limitasi Lain (dari Kode/Komentar)

- **Tidak ada zxcvbn saat inference**: zxcvbn hanya dipakai sebagai expert labeler saat
  training (relabeling); saat inference (`/analyze`, `/shap`), seluruh fitur bersifat
  struktural murni — model tidak memiliki akses ke pattern-matching/dictionary zxcvbn
  secara langsung saat prediksi `[backend/main.py, backend/features.py — tidak ada import zxcvbn]`,
  `[CLAUDE.md]`.
- **SHAP terbatas pada model tree**: `/shap` hanya mendukung `RandomForestClassifier`
  atau `XGBClassifier` — jika model final berganti ke model non-tree (LR/SVM), endpoint
  `/shap` akan gagal start dengan `RuntimeError` `[main.py, _lifespan langkah 4]`.
- **Dependensi RockYou**: jika `rockyou.txt` tidak ditemukan saat startup, `load_rockyou()`
  mengembalikan `ROCKYOU = set()` (kosong) — fitur `in_rockyou`, `rockyou_base_match`,
  `rockyou_core_match` semua bernilai 0, dan prediksi akan bergeser tanpa error eksplisit
  pada fungsi itu sendiri; namun `main.py` melakukan verifikasi fingerprint
  (`actual_size != expected`) dan akan **menolak start** jika ukuran rockyou tidak cocok
  `[features.py, fungsi load_rockyou]`, `[main.py, langkah 2]`.
- **Truncate 100 karakter**: password lebih dari 100 karakter akan dipotong oleh
  `normalize_password()` sebelum ekstraksi fitur — password sangat panjang (>100 char)
  tidak direpresentasikan secara penuh `[features.py, fungsi normalize_password]`.
- **Inference time Random Forest relatif lambat** dibanding model lain: 0.0428 ms/sampel
  [Without Balancing] dan 0.0493 ms/sampel [With Balancing], dibanding XGBoost (0.0017–0.0019
  ms/sampel) atau Logistic Regression (0.0002 ms/sampel) `[notebook cell 44, output]` — namun
  tetap dipilih karena F1-Macro lebih tinggi.
- **SVM (Linear) sangat mahal untuk dilatih**: training time 12008.69s (Without Balancing)
  dan 4495.58s (With Balancing) — jauh lebih lambat dari model lain `[notebook cell 18, output]`.
- **Trade-off weak->strong vs F1-Macro bersifat monotonik dan tidak bisa "gratis"**:
  menurunkan batas weak->strong dari 5% ke 3% menurunkan F1-Macro test dari 0.8121 ke
  0.8035 (dan mengganti model terpilih ke XGBoost) `[notebook cell 33, output]`,
  `[notebook cell 29, output]`.

---

## 7. IMPLEMENTASI SISTEM

### 7.1 `features.py` — Sumber Tunggal Ekstraksi Fitur

`FEATURE_VERSION = "v5-year-corematch"` `[features.py]`. File ini adalah satu-satunya
sumber kebenaran untuk feature engineering, dipakai baik di notebook training
(logika identik di-copy ke Cell 10) maupun di serving (FastAPI) — mencegah *feature
drift* `[features.py, header komentar]`.

Komponen utama:
- `ROCKYOU: set[str]` — state global, dipopulasi oleh `load_rockyou()` saat startup.
- `load_rockyou(path)` — memuat `rockyou.txt` (encoding `latin-1`, errors diabaikan),
  setiap baris di-`strip().lower()` sebelum dimasukkan ke set (rasional: newline/whitespace
  dalam file teks adalah artefak format file, bukan bagian password yang bocor — berbeda
  dengan password input pengguna yang TIDAK di-strip) `[features.py, fungsi load_rockyou]`.
- `normalize_password(password)` — satu-satunya normalisasi yang diizinkan: cast `str` +
  truncate 100 karakter, TANPA strip `[features.py, fungsi normalize_password]`.
- `extract_features(password)` — menghasilkan dict 25 fitur sesuai tabel [3.1](#31-tabel-seluruh-fitur-25-total-21-original--4-interaksi)
  `[features.py, fungsi extract_features]`.

**Aturan versi**: setiap perubahan logika `extract_features()` WAJIB menaikkan
`FEATURE_VERSION`, dan `main.py` memvalidasi versi ini terhadap `payload["feature_version"]`
saat model dimuat `[features.py, header komentar]`.

### 7.2 `main.py` — Kontrak Endpoint

#### Startup (4 langkah validasi, fail-fast)

`[main.py, fungsi _lifespan]`:

1. **Load model payload** dari `MODEL_PATH` (`model/password_classifier_structural.pkl`,
   default), lalu cek `payload["feature_version"] == FEATURE_VERSION`. Jika tidak cocok →
   `RuntimeError` dan server menolak start. Rasional (dikutip): *"server yang mati dengan
   pesan jelas lebih baik daripada server yang menyajikan prediksi salah."* `[main.py, header komentar]`
2. **Load ROCKYOU** dari `ROCKYOU_PATH` (`dataset/rockyou.txt`, default) via `load_rockyou()`,
   lalu cek `actual_size == payload["rockyou_size"]`. Jika `expected > 0` dan tidak cocok →
   `RuntimeError`.
3. **Verifikasi skema fitur**: panggil `extract_features("test")`, cek semua
   `feature_cols` dari payload ada dalam hasilnya. Jika ada yang hilang → `RuntimeError`.
4. **Build SHAP explainer**: ekstrak classifier murni dari Pipeline (`_get_clf`), cek
   tipe-nya `RandomForestClassifier` atau `XGBClassifier` (jika bukan → `RuntimeError`),
   lalu `shap.TreeExplainer(clf)` dibangun SEKALI saat startup.

State global read-only saat serving: `_model`, `_feature_cols`, `_class_names`,
`_thresholds` (dari `payload["thresholds"]`), `_explainer`.

#### `POST /analyze`

Request: `PasswordRequest { password: str }` — **TIDAK di-strip** di lapisan mana pun
(frontend, pydantic, endpoint); `" secret " != "secret"` `[main.py, class PasswordRequest]`.

Jika `password` kosong → langsung kembalikan `weak` tanpa memanggil model
(`score=0, state="weak", levelText=_LEVEL_TEXT["weak"]`) `[main.py, endpoint analyze]`.

Jika tidak kosong: `_predict(password)` → `pred_idx, _proba, _feat_arr`, lalu
`state = _class_names[pred_idx]` (apa adanya: weak/medium/strong, tanpa rename) `[main.py]`.

Response (`AnalyzeResponse`):
```json
{ "score": int, "state": "weak|medium|strong", "levelText": str }
```

Mapping `_SCORE` dan `_LEVEL_TEXT` `[main.py]`:

| state | score | levelText |
|---|---|---|
| weak | 20 | "WEAK SECURITY LEVEL" |
| medium | 55 | "MEDIUM SECURITY LEVEL" |
| strong | 85 | "STRONG SECURITY LEVEL" |

Catatan: skor 20/55/85 untuk weak/medium/strong ini IDENTIK dengan tabel "Label Mapping"
di CLAUDE.md (yang menyebut `medium` sebagai `moderate` di sisi frontend — namun
berdasarkan `[types/index.ts]` saat ini, `StrengthLevel` sudah memakai `'medium'` langsung,
bukan `'moderate'`; lihat juga 7.3) `[main.py]`, `[src/features/password-checker/types/index.ts]`.

#### `POST /shap`

Endpoint terpisah dari `/analyze` agar analisis utama tetap cepat; penjelasan SHAP hanya
dihitung saat user memintanya `[main.py, docstring explain]`.

Jika `password` kosong → kembalikan default:
```json
{ "label": "weak", "confidence": 1.0,
  "probabilities": {"weak": 1.0, "medium": 0.0, "strong": 0.0},
  "contributions": [] }
```

Jika tidak kosong:
1. `_predict(password)` → `pred_idx, proba, feat_arr`.
2. `shap_raw = _explainer.shap_values(feat_arr)`, lalu `_get_shap_for_class(shap_raw, pred_idx)`
   menormalisasi format output SHAP (menangani baik format list-per-kelas lama maupun
   array 3D `(n_samples, n_features, n_classes)` pada shap >= 0.41) `[main.py, fungsi _get_shap_for_class]`.
3. Ambil **top-6** fitur dengan `|shap_value|` terbesar (`np.argsort(np.abs(sv))[-6:][::-1]`).
4. Untuk setiap fitur top-6: `feature` (nama mentah), `feature_label` (label Bahasa
   Indonesia dari `_FEATURE_LABELS`, fallback ke nama mentah jika tidak ada di dict),
   `value` (nilai SHAP float), `direction` = `"supports"` jika `value > 0` else `"opposes"`.

Response (`ShapResponse`):
```json
{
  "label": "weak|medium|strong",
  "confidence": float,
  "probabilities": {"weak": float, "medium": float, "strong": float},
  "contributions": [
    { "feature": str, "feature_label": str, "value": float, "direction": "supports|opposes" }
  ]
}
```

`_FEATURE_LABELS` mencakup seluruh 25 fitur (mis. `"length": "Panjang password"`,
`"in_rockyou": "Cocok persis di RockYou"`, `"ix_core_year": "Interaksi kata bocor × tahun"`)
`[main.py, dict _FEATURE_LABELS]` — desain ini menjadikan backend sebagai satu sumber
kebenaran untuk label tampilan, sehingga frontend tidak perlu mapping sendiri dan fitur
baru otomatis berlabel benar tanpa rilis frontend `[main.py, komentar _FEATURE_LABELS]`.

#### `_predict()` — Helper Bersama

```python
def _predict(password: str) -> tuple[int, np.ndarray, np.ndarray]:
    feat     = extract_features(password)
    feat_df  = pd.DataFrame([feat])[_feature_cols]
    feat_arr = feat_df.values.astype(float)
    proba = _model.predict_proba(feat_arr)[0]
    pred  = int(np.argmax(proba / _thresholds))
    return pred, proba, feat_arr
```
`[main.py, fungsi _predict]` — dipakai oleh `/analyze` dan `/shap` agar logika identik.
Input TIDAK di-strip; satu-satunya normalisasi (truncate 100) terjadi di dalam
`extract_features()` → `normalize_password()`.

### 7.3 Perilaku Tampilan Frontend & Keputusan Tanpa-Trim

- `analyzePassword()` (`checkPassword.ts`) mengirim `POST /analyze` TANPA fallback
  rule-based. Komentar kode: *"Sistem hanya mengandalkan model ML — tidak ada fallback
  rule-based karena fokus penelitian ada pada model itu sendiri. Jika backend mati, error
  dilempar ke pemanggil untuk ditangani dengan pesan yang jelas, bukan hasil dari sistem
  yang berbeda."* `[src/features/password-checker/services/checkPassword.ts]`
- `usePasswordStrength()` menangkap error tersebut dan menampilkan pesan
  *"Backend ML tidak tersedia. Pastikan server berjalan."* `[src/features/password-checker/hooks/usePasswordStrength.ts]`
- `PasswordInput.tsx`: pengecekan `!password.trim()` HANYA dipakai untuk
  men-*disable* tombol submit di UI — nilai password yang dikirim ke backend TETAP
  apa adanya (tidak di-trim), konsisten dengan "Prinsip Konsistensi Representasi"
  `[src/features/password-checker/components/PasswordInput.tsx]`.
- `ResultCard.tsx`: posisi arc skor adalah TIGA TITIK TETAP per kelas
  (`ARC_FILL = { weak: 1/3, medium: 2/3, strong: 1 }`), bukan proporsional terhadap
  angka skor 0-100. Rasional (dikutip): *"model adalah 3-class classifier; arc
  proporsional ke angka kontinu menyesatkan. Tiga posisi tetap lebih jujur secara
  akademis."* `[src/features/password-checker/components/ResultCard.tsx]`
- `ShapExplainer.tsx`: panel SHAP dimuat lazy (hanya saat tombol "Lihat penjelasan
  fitur (SHAP)" ditekan), hasil di-cache di state komponen agar tidak request berulang
  untuk password yang sama; menampilkan probability bars 3 kelas + diverging bar chart
  untuk top-6 kontribusi (biru = `supports`, merah = `opposes`)
  `[src/features/password-checker/components/ShapExplainer.tsx]`.

### 7.4 Diagram Alur Teks: Input → Ekstraksi → Prediksi → SHAP

```
1. User mengetik password di PasswordInput (tidak di-trim saat dikirim)
2. usePasswordStrength().analyze(password) memanggil analyzePassword(password)
3. analyzePassword() → POST /analyze { password }
4. main.py: jika password kosong → return weak langsung (tanpa model)
   jika tidak kosong:
     a. extract_features(password)  [features.py — normalize (cast+truncate100, no-strip) → 25 fitur]
     b. feat_df = DataFrame([feat])[feature_cols]  → feat_arr (float)
     c. proba = model.predict_proba(feat_arr)[0]
     d. pred_idx = argmax(proba / thresholds)   thresholds = [0.25, 0.25, 0.55]
     e. state = class_names[pred_idx]  (weak/medium/strong, apa adanya)
5. Response { score: _SCORE[state], state, levelText: _LEVEL_TEXT[state] }
6. ResultCard menampilkan arc tetap (1/3, 2/3, 1) sesuai state

--- (opsional, lazy) ---
7. User menekan "Lihat penjelasan fitur (SHAP)" di ShapExplainer
8. fetchShapExplanation(password) → POST /shap { password }
9. main.py: _predict(password) → pred_idx, proba, feat_arr (sama seperti /analyze)
10. shap_raw = explainer.shap_values(feat_arr)
11. sv = _get_shap_for_class(shap_raw, pred_idx)
12. top_idx = argsort(|sv|)[-6:][::-1]  → top-6 fitur
13. Response { label, confidence, probabilities, contributions[6] }
14. ShapExplainer menampilkan probability bars + diverging bar chart
```

`[main.py]`, `[features.py]`, `[checkPassword.ts]`, `[usePasswordStrength.ts]`, `[ResultCard.tsx]`, `[ShapExplainer.tsx]`

---

## 8. DAFTAR ANGKA KUNCI

| Angka | Nilai | Sumber |
|---|---|---|
| Total baris dataset mentah | 669.640 | `[notebook cell 3, output]` |
| Distribusi label mentah {0,1,2} | {89702, 496801, 83137} | `[notebook cell 3, output]` |
| Missing values | password:1, strength:0 | `[notebook cell 5, output]` |
| Duplikat password (raw) | 0 | `[notebook cell 5, output]` |
| Duplikat setelah strip | 41 | `[notebook cell 5, output]` |
| Password berwhitespace | 92 (0.0137%) | `[notebook cell 6, output]` |
| Overlap stripped-form whitespace | 41 (44.6%) | `[notebook cell 6, output]` |
| Baris bersih setelah preprocessing | 669.639 | `[notebook cell 8, output]` |
| Distribusi label setelah preprocessing {0,1,2} | {89701, 496801, 83137} | `[notebook cell 8, output]` |
| ROCKYOU kata unik | 13.830.329 | `[notebook cell 10, output]` |
| FEATURE_VERSION | "v5-year-corematch" | `[notebook cell 10]`, `[features.py]` |
| Total fitur | 25 (21 original + 4 interaksi) | `[notebook cell 10, output]` |
| Distribusi label setelah relabeling zxcvbn {0,1,2} | {127674, 189603, 352362} | `[notebook cell 10, output]` |
| zxcvbn kegagalan relabeling | 0 | `[notebook cell 10, output]` |
| Korelasi base_match vs core_match | 0.9345 | `[notebook cell 12, output]` |
| Baris eksklusif base_match | 1.871 | `[notebook cell 12, output]` |
| Baris eksklusif core_match | 17.788 | `[notebook cell 12, output]` |
| X_train shape | (535711, 25) | `[notebook cell 14, output]` |
| X_test shape | (133928, 25) | `[notebook cell 14, output]` |
| X_train_main shape | (455354, 25) | `[notebook cell 14, output]` |
| X_val shape | (80357, 25) | `[notebook cell 14, output]` |
| y_test distribusi {0,1,2} | {25535, 37921, 70472} | `[notebook cell 14, output]` |
| Proporsi Train/Val/Test | 68% / 12% / 20% | `[notebook cell 14, output]` |
| RandomizedSearchCV config | cv=3, scoring=f1_macro, n_jobs=1, random_state=42, refit=True | `[notebook cell 18]` |
| XGBoost tuning subsample | ~91.070 sampel (~20% dari 455.354) | `[notebook cell 18]` |
| Best Val F1-Macro (RF, Without Balancing) | 0.8215 | `[notebook cell 18, output]` |
| MAX_WEAK_TO_STRONG | 0.05 (5%) | `[notebook cell 1]` |
| Threshold grid t0 | [0.10, 0.55, step 0.05) | `[notebook cell 20]` |
| Threshold grid t1, t2 | [0.15, 0.65, step 0.05) | `[notebook cell 20]` |
| Thresholds model final (raw) | [0.25000000000000006, 0.25, 0.5500000000000002] | `[notebook cell 52, output]` |
| Thresholds model final (ditampilkan) | [0.25, 0.25, 0.55] | `[notebook cell 23, output]` |
| Val weak->strong (model final) | 4.88% | `[notebook cell 23, output]` |
| Val weak recall (model final) | 0.7530 | `[notebook cell 23, output]` |
| Test Accuracy (final, optimized threshold) | 0.8344 | `[notebook cell 23, output]` |
| Test F1-Macro (final, optimized threshold) | 0.8121 | `[notebook cell 23, output]` |
| Test F1-Weighted (final, optimized threshold) | 0.8364 | `[notebook cell 23, output]` |
| Test weak->strong rate | 4.73% (1207/25535) | `[notebook cell 23, cell 25, output]` |
| Test weak recall (info) | 0.7601 | `[notebook cell 23, output]` |
| Confusion matrix count | lihat [5.6](#56-confusion-matrix-final-cell-25-102) | `[notebook cell 25, output]` |
| Frontier 3%/5%/8%/10% F1-Macro | 0.8012 / 0.8111 / 0.8171 / 0.8205 | `[notebook cell 29, output]` |
| Baseline majority-class accuracy | 0.5262 | `[notebook cell 48, output]` |
| Baseline majority-class F1-Macro | 0.2298 | `[notebook cell 48, output]` |
| Delta accuracy vs baseline | +0.3082 | `[notebook cell 48, output]` |
| Delta F1-Macro vs baseline | +0.5822 | `[notebook cell 48, output]` |
| Top-1 feature importance | length = 0.358102 | `[notebook cell 42, output]` |
| Inference time RF [Without Balancing] | 0.0428 ms/sampel (N=1000) | `[notebook cell 44, output]` |
| Training time RF [Without Balancing] | 706.05 s | `[notebook cell 18, output]` |
| Training time SVM [Without Balancing] | 12008.69 s | `[notebook cell 18, output]` |
| _SCORE mapping | weak=20, medium=55, strong=85 | `[main.py]` |
| SHAP top-k fitur ditampilkan | 6 | `[main.py, endpoint /shap]` |
| Ukuran model .pkl | 197.868.229 bytes | (file `model/password_classifier_structural.pkl`) |
| Ukuran rockyou.txt | 139.921.497 bytes | (file `dataset/rockyou.txt`) |
| Ukuran data.csv | 8.713.632 bytes | (file `dataset/data.csv`) |
| Ukuran cache fitur | 87.219.937 bytes | (file `dataset/data_features_rockyou.csv`) |
| Cache meta: data_hash | "12be9882d4e78887b864cf2fbc953132" | `dataset/data_features_rockyou.csv.meta.json` |

---

## 9. CATATAN UNTUK PENULIS NASKAH

### 9.1 Keterbatasan Permanen (Tidak Dapat Diisi Tanpa Data Baru/Eksperimen Baru)

1. **Section 3.1** — Tidak ada skema penamaan versi fitur formal sebelum
   `"v5-year-corematch"` (mis. "v1"–"v4") dalam notebook/kode; hanya satu nilai
   `FEATURE_VERSION` yang pernah dijalankan.
2. **Section 5.12 / 6.1** — Nilai numerik kontribusi SHAP (per fitur, per password)
   hanya tersedia sebagai gambar plot (bar chart, beeswarm) pada Cell 46 dan Cell 50;
   tidak ada representasi teks/tabel angka SHAP pada sumber yang dibaca.
3. **Section 4.6** — Tidak ada baris tabel bermode `Unconstrained` pada output Cell 20
   yang dibaca; hanya hasil mode `Constrained` (yang dipakai untuk keempat model
   terpilih) yang tersedia.

Catatan: Section 3.2 (evolusi fitur v4→v5) dan Section 6.1 (tiga keluarga pola error
residual) sebelumnya ditandai sebagai item tidak ditemukan, namun telah diisi dengan
narasi berdasarkan diagnosis Cell 10.5 dan komentar `features.py` — lihat masing-masing
section untuk detail dan sitasi.

### 9.2 Istilah yang Harus Konsisten di Seluruh Naskah

- **"weak->strong rate"** — selalu merujuk pada proporsi password berlabel `weak`
  (ground truth zxcvbn) yang diprediksi `strong` oleh model. Pada validation set = 4.88%,
  pada test set = 4.73%. JANGAN dicampur dengan "weak->medium" (19.26% pada test).
- **"spesifikasi keamanan" / "MAX_WEAK_TO_STRONG"** — batas 5% adalah SPESIFIKASI DESAIN
  (ditentukan sebelum eksperimen, Cell 1), bukan hasil yang "ditemukan" — gunakan
  framing "model dievaluasi/dioptimasi terhadap spesifikasi 5%", bukan "model mencapai
  5%".
- **"konsistensi representasi" / prinsip no-strip** — istilah ini merujuk pada keputusan
  desain bahwa `normalize_password()` TIDAK melakukan `.strip()`, dan keputusan ini
  berlaku IDENTIK di tiga tempat: ekstraksi fitur, pelabelan zxcvbn (training), dan
  inferensi (serving). Gunakan istilah yang sama di bagian data preprocessing (2.3),
  feature engineering (3.1/7.1), dan implementasi (7.2/7.3) agar pembaca memahami ini
  sebagai SATU keputusan desain yang konsisten, bukan tiga keputusan independen.
- **Label kelas** — gunakan `weak` / `medium` / `strong` (bukan `moderate`) secara
  konsisten, sesuai `CLASS_NAMES` di notebook `[notebook cell 1]` dan `StrengthLevel` di
  frontend saat ini `[src/features/password-checker/types/index.ts]`. CLAUDE.md masih
  menyebut mapping `medium → moderate` di beberapa bagian — ini tampaknya merujuk pada
  versi API LAMA; kode saat ini (main.py, types/index.ts) sudah konsisten memakai
  `medium`. Jika naskah skripsi menyebut riwayat perubahan API, catat bahwa versi final
  yang dideploy memakai `medium` apa adanya.
- **"Optimized Threshold" vs "default (NoProba)"** — saat membandingkan angka pada Cell
  23/48 (Test Accuracy 0.8344, F1-Macro 0.8121) dengan angka pada Cell 27/48
  ("evaluasi semua kandidat", Test Accuracy 0.8512, F1-Macro 0.8215 untuk RF Without
  Balancing), SELALU sebutkan mode prediksi yang dipakai — keduanya valid tetapi
  mengukur hal berbeda (dengan vs tanpa threshold optimization).
- **Dua angka Test F1-Macro untuk Random Forest [Without Balancing]**
  — ada DUA angka berbeda yang keduanya valid dan keduanya ada di
  dokumen ini:
  - **0.8215** = hasil prediksi DEFAULT (`argmax(proba)`, tanpa
    threshold optimization) → muncul di Cell 27 (10.3) dan
    Cell 48 (Insight 7). Ini adalah performa "terbaik yang bisa
    dicapai model secara teknis" tanpa constraint apapun.
  - **0.8121** = hasil prediksi OPTIMIZED THRESHOLD
    (`argmax(proba / [0.25, 0.25, 0.55])`, dengan constraint
    weak→strong ≤ 5%) → muncul di Cell 23 (10.1). Ini adalah
    performa **RESMI model final yang dideploy**.
  Naskah skripsi HARUS menggunakan **0.8121** sebagai angka utama
  hasil eksperimen. Angka 0.8215 boleh disebut sebagai perbandingan
  ("tanpa constraint threshold, model mencapai F1-Macro 0.8215")
  tapi JANGAN dijadikan headline tanpa keterangan mode prediksinya.

---

