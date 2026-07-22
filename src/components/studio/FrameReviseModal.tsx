'use client'

import { useState } from 'react'
import { X, ShieldCheck, RefreshCw } from 'lucide-react'
import type { FrameSlot } from '@/lib/framePlans'

// KARE BAZLI REVİZE (Bölüm F) — büyük önizleme + talimat + yeniden üret.
// Talimat, o karenin derlemesinde 7. katmana girer; sistem katmanları (ürün, kare tipi,
// tutarlılık, anti-kolaj, kompozisyon, model kimliği) korunur.
export function FrameReviseModal({ frame, imageUrl, cost, busy, onClose, onSubmit }: {
  frame: FrameSlot
  imageUrl: string
  cost: number
  busy: boolean
  onClose: () => void
  onSubmit: (instruction: string) => void
}) {
  const [text, setText] = useState('')
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-surface border border-line rounded-2xl w-full max-w-3xl shadow-[var(--shadow-pop)] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-line-soft">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-ink truncate">Kareyi revize et — {frame.label}</h3>
            <p className="text-[10.5px] text-ink-faint">{frame.tip}</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center">
            <X size={14} className="text-ink-muted" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 p-4">
          <div className="sm:w-[240px] shrink-0">
            <div className="aspect-[2/3] rounded-xl overflow-hidden bg-elevated border border-line">
              <img src={imageUrl} alt={frame.label} className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            <label className="block text-xs font-medium text-ink-muted mb-1.5">Bu karede neyi değiştirmek istiyorsun?</label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus
              placeholder="örn: model yandan dursun, ışık daha sıcak, poz otursun"
              className="w-full flex-1 min-h-[120px] bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 py-2 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition resize-none" />
            <div className="flex items-center gap-1.5 mt-2 text-[10.5px] text-ink-faint">
              <ShieldCheck size={12} className="text-brand-hi shrink-0" />
              Ürün ve model kimliği korunur.
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={onClose} className="flex-1 border border-line text-ink-muted py-2 rounded-xl text-sm hover:border-line-strong hover:text-ink transition">Vazgeç</button>
              <button onClick={() => onSubmit(text.trim())} disabled={busy || !text.trim()}
                className="flex-[2] bg-brand hover:bg-brand-lo disabled:opacity-50 disabled:cursor-not-allowed text-white py-2 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2">
                {busy
                  ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Üretiliyor…</>
                  : <><RefreshCw size={14} /> Yeniden üret <span className="text-warn/90 text-xs">({cost} kredi)</span></>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
