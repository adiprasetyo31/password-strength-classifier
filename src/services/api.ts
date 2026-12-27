import axios from 'axios'

// ── api ───────────────────────────────────────────────────
// Tujuan: instance Axios yang dikonfigurasi untuk berkomunikasi dengan
//         Python ML backend, dengan timeout 30 detik dan error interceptor
// Alasan: backend yang di-deploy dengan auto-stop butuh ~10-20 detik untuk
//         bangun (memuat model + rockyou); 5 detik membuat request pertama gagal
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Interceptor untuk log error koneksi — memudahkan debugging
// saat backend tidak berjalan atau timeout
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.warn('[API] Request timeout — backend mungkin belum jalan')
    } else if (!error.response) {
      console.warn('[API] Tidak bisa koneksi ke backend — pakai rule-based fallback')
    }
    return Promise.reject(error)
  }
)
