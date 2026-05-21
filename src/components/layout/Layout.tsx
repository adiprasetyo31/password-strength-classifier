import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'

// ── Layout ────────────────────────────────────────────────
// Tujuan: wrapper halaman yang menyatukan Navbar, konten halaman, dan Footer
function Layout() {
  return (
    <div className="min-h-screen bg-ov-base">
      <Navbar />

      <main>
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

export default Layout