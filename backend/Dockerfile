# ── Dockerfile — backend FastAPI ──────────────────────────────────────────────
# Tujuan : Image siap deploy untuk API klasifikasi.
# Alasan : Python 3.11 karena versi library di requirements.txt dipin dan
#          model .pkl harus dibuka dengan versi scikit-learn yang sama saat training.
# Butuh  : model/password_classifier_structural.pkl dan dataset/rockyou.txt
#          ada di folder backend/ saat build (keduanya tidak di-commit ke git).
# ──────────────────────────────────────────────────────────────────────────────
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Host seperti Render/Fly/Railway mengisi PORT sendiri.
ENV PORT=8000
EXPOSE 8000
CMD uvicorn main:app --host 0.0.0.0 --port ${PORT}
