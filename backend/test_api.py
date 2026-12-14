# ── test_api.py ───────────────────────────────────────────────────────────────
# Tujuan : Uji lapisan keamanan API (validasi input + CORS).
# Alasan : TestClient tanpa `with` tidak menjalankan lifespan, jadi test ini
#          tidak butuh file model .pkl maupun rockyou.txt — bisa jalan di CI.
# Jalankan: cd backend && pytest
# ──────────────────────────────────────────────────────────────────────────────

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_password_terlalu_panjang_ditolak():
    # Body raksasa harus ditolak validasi (422) sebelum menyentuh model.
    res = client.post("/analyze", json={"password": "a" * 1001})
    assert res.status_code == 422


def test_body_tanpa_password_ditolak():
    res = client.post("/analyze", json={})
    assert res.status_code == 422


def test_cors_mengizinkan_frontend_lokal():
    res = client.options(
        "/analyze",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"},
    )
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_menolak_origin_asing():
    res = client.options(
        "/analyze",
        headers={"Origin": "https://situs-asing.example", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in res.headers
