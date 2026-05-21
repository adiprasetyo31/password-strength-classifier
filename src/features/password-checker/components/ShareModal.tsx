import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { X, Download, Copy, Check } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { cn } from '@/lib/utils'
import ShareCard from './ShareCard'
import type { PasswordCheckResult } from '../types'

interface ShareModalProps {
  show: boolean
  result: PasswordCheckResult
  onClose: () => void
}

// ── ShareModal ────────────────────────────────────────────
// Tujuan: modal untuk mengekspor hasil analisis sebagai gambar PNG
//         atau menyalinnya ke clipboard
function ShareModal({ show, result, onClose }: ShareModalProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [copied, setCopied] = useState(false)

  // ── handleDownload ─────────────────────────────────────
  // Tujuan: render ShareCard ke PNG lalu trigger download otomatis
  async function handleDownload() {
    if (!cardRef.current) return
    setIsExporting(true)

    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,         // retina quality
        backgroundColor: '#0a0a0f',
      })

      const link = document.createElement('a')
      link.download = `obsidian-vault-score-${result.score}.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Export failed:', err)
    } finally {
      setIsExporting(false)
    }
  }

  // ── handleCopyImage ────────────────────────────────────
  // Tujuan: render ShareCard ke PNG lalu salin ke clipboard sebagai gambar
  async function handleCopyImage() {
    if (!cardRef.current) return
    setIsExporting(true)

    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: '#0a0a0f',
      })

      // Convert dataUrl ke Blob
      const res = await fetch(dataUrl)
      const blob = await res.blob()

      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ])

      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback — browser lama tidak support clipboard write
      alert('Browser Anda tidak mendukung copy gambar. Gunakan Download PNG.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="relative z-10 w-full max-w-lg rounded-2xl border border-white/10 bg-ov-elev-1 p-6"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 250 }}
          >
            {/* Header */}
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl text-white">Share your result</h2>
                <p className="mt-1 text-sm text-white/40">
                  Download a card with your security score
                </p>
              </div>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/40 transition-colors hover:text-white"
              >
                <X size={14} />
              </button>
            </div>

            {/* Share Card Preview */}
            <div className="flex justify-center overflow-hidden rounded-xl">
              <ShareCard ref={cardRef} result={result} />
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex gap-3">
              <button
                onClick={handleDownload}
                disabled={isExporting}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-medium text-white transition-all',
                  'bg-gradient-to-r from-ov-purple to-ov-blue',
                  'hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ov-purple/30',
                  'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0'
                )}
              >
                <Download size={15} />
                {isExporting ? 'Generating...' : 'Download PNG'}
              </button>

              <button
                onClick={handleCopyImage}
                disabled={isExporting}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-5 py-3 text-sm transition-all',
                  copied
                    ? 'border-ov-green/30 bg-ov-green/10 text-ov-green'
                    : 'border-white/10 bg-ov-elev-2 text-white/60 hover:text-white',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
              </button>
            </div>

            {/* Privacy note */}
            <p className="mt-4 text-center text-xs text-white/20">
              🔒 Hanya score yang dibagikan — password Anda tidak pernah tersimpan atau dikirim
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default ShareModal