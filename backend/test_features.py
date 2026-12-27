# ── test_features.py ──────────────────────────────────────────────────────────
# Tujuan : Pastikan ROCKYOU berbasis hash memberi hasil membership yang sama
#          dengan set[str] lama (strip + lower, duplikat dihitung sekali).
# Alasan : Model dilatih dengan set asli; jika membership bergeser, fitur
#          in_rockyou / base / core ikut bergeser dan prediksi salah diam-diam.
# ──────────────────────────────────────────────────────────────────────────────

import features


def test_membership_sama_dengan_set_asli(tmp_path):
    lines = ["Password\n", "  qwerty \n", "\n", "abc123\n", "PASSWORD\n", "ñandú\n"]
    path = tmp_path / "rockyou.txt"
    path.write_text("".join(lines), encoding="latin-1")

    expected = {l.strip().lower() for l in lines if l.strip()}  # perilaku lama
    assert features.load_rockyou(str(path)) == len(expected) == 4

    for word in expected:
        assert word in features.ROCKYOU
    for word in ["Password", "qwerty ", "letmein", "", "\ud800"]:
        assert (word in features.ROCKYOU) == (word in expected)


def test_file_hilang_mengembalikan_nol(tmp_path):
    assert features.load_rockyou(str(tmp_path / "tidak-ada.txt")) == 0
    assert "password" not in features.ROCKYOU
