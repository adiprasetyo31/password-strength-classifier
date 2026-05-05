import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
})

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
