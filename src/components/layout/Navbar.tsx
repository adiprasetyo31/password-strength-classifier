import { NavLink } from 'react-router-dom'

// ── Navbar ────────────────────────────────────────────────
// Tujuan: header sticky minimal yang hanya menampilkan logo/brand
// Alasan: aplikasi kini single-page — tidak ada rute lain untuk dinavigasi
function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-white/5 bg-ov-base/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center px-8 py-4">

        {/* Logo */}
        <NavLink to="/" className="text-sm font-semibold uppercase tracking-widest">
          OBSIDIAN <span className="text-ov-blue">VAULT</span>
        </NavLink>

      </div>
    </nav>
  )
}

export default Navbar
