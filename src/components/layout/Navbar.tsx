import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

// ── navLinks ──────────────────────────────────────────────
// Tujuan: daftar navigasi yang dirender sebagai link aktif di navbar
const navLinks = [
  { to: '/', label: 'Features' },
]

// ── Navbar ────────────────────────────────────────────────
// Tujuan: navigasi sticky dengan highlight link aktif
function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-white/5 bg-ov-base/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-8 py-4">

        {/* Logo */}
        <NavLink to="/" className="text-sm font-semibold uppercase tracking-widest">
          OBSIDIAN <span className="text-ov-blue">VAULT</span>
        </NavLink>

        {/* Links */}
        <ul className="flex gap-10 list-none">
          {navLinks.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'text-sm transition-colors duration-200',
                    isActive
                      ? 'text-white border-b border-ov-purple pb-1'
                      : 'text-white/50 hover:text-white'
                  )
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

      </div>
    </nav>
  )
}

export default Navbar