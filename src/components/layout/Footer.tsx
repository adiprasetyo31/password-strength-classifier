// ── Footer ────────────────────────────────────────────────
// Tujuan: footer minimal dengan branding dan link tambahan
function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 py-8">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-8">

        {/* Brand */}
        <div>
          <div className="text-sm font-semibold uppercase tracking-widest">
            OBSIDIAN <span className="text-ov-blue">VAULT</span>
          </div>
          <div className="mt-1 text-xs text-white/30">
            © 2026 Obsidian Vault. Secure by Intelligence.
          </div>
        </div>

        {/* Links */}
        <ul className="flex gap-8 list-none">
          <li><a href="#" className="text-sm text-white/40 transition-colors hover:text-white">Privacy</a></li>
          <li><a href="#" className="text-sm text-white/40 transition-colors hover:text-white">Terms</a></li>
          <li><a href="#" className="text-sm text-white/40 transition-colors hover:text-white">Security Badge</a></li>
        </ul>

      </div>
    </footer>
  )
}

export default Footer