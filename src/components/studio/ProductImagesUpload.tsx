'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { PRODUCT_LABEL_OPTIONS, type ProductLabel } from '@/lib/framePlans'

// ÇOKLU ÜRÜN GÖRSELİ (Bölüm B.1) — 1-4 adet, sıralanabilir, etiketlenebilir.
// İlk görsel "ana referans"tır: her karede referans listesinde kalır.
export interface ProductItem {
  file: File
  label: ProductLabel
}

export function ProductImagesUpload({ items, onChange, max = 4 }: {
  items: ProductItem[]
  onChange: (items: ProductItem[]) => void
  max?: number
}) {
  const onDrop = useCallback((accepted: File[]) => {
    if (!accepted.length) return
    const room = max - items.length
    if (room <= 0) return
    onChange([...items, ...accepted.slice(0, room).map((file) => ({ file, label: 'AUTO' as ProductLabel }))])
  }, [items, onChange, max])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, maxSize: 10 * 1024 * 1024, multiple: true,
  })

  // Önizleme URL'leri dosya kimliğine bağlı — liste değişince eskiler serbest bırakılır.
  const previews = useMemo(() => items.map((i) => URL.createObjectURL(i.file)), [items])
  useEffect(() => () => { previews.forEach((u) => URL.revokeObjectURL(u)) }, [previews])

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved!)
    onChange(next)
  }
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i))
  const setLabel = (i: number, label: ProductLabel) =>
    onChange(items.map((item, idx) => (idx === i ? { ...item, label } : item)))

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-0.5">
        <label className="text-xs font-semibold text-ink">Ürün görselleri</label>
        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-brand/15 text-brand-hi">zorunlu · {items.length}/{max}</span>
      </div>
      <p className="text-[10.5px] text-ink-faint mb-1.5 leading-snug">
        Aynı ürünün farklı açıları. İlk görsel ana referanstır; etiketlediğiniz görsel (ör. Arka) ilgili karede birincil referans olur.
      </p>

      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-2">
          {items.map((item, i) => (
            <div key={`${item.file.name}-${i}`} className="rounded-xl border border-line bg-elevated p-1.5">
              <div className="relative">
                <img src={previews[i]} alt="" className="w-full h-20 object-cover rounded-lg" />
                {i === 0 && (
                  <span className="absolute top-1 left-1 text-[9px] px-1.5 py-0.5 rounded-full bg-brand text-white font-medium">Ana referans</span>
                )}
                <button onClick={() => remove(i)} title="Kaldır"
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-overlay border border-line-strong rounded-full flex items-center justify-center hover:border-danger">
                  <X size={10} className="text-ink-muted" />
                </button>
              </div>
              <div className="flex items-center gap-1 mt-1.5">
                <button onClick={() => move(i, i - 1)} disabled={i === 0} title="Sola al"
                  className="w-5 h-5 rounded-md border border-line text-ink-faint hover:text-ink disabled:opacity-30 flex items-center justify-center">
                  <ChevronLeft size={11} />
                </button>
                <button onClick={() => move(i, i + 1)} disabled={i === items.length - 1} title="Sağa al"
                  className="w-5 h-5 rounded-md border border-line text-ink-faint hover:text-ink disabled:opacity-30 flex items-center justify-center">
                  <ChevronRight size={11} />
                </button>
                <select value={item.label} onChange={(e) => setLabel(i, e.target.value as ProductLabel)}
                  className="flex-1 h-6 bg-canvas border border-line rounded-md text-[10.5px] text-ink-muted px-1 focus:outline-none focus:border-brand/70">
                  {PRODUCT_LABEL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {items.length < max && (
        <div {...getRootProps()}
          className={cn(
            'border border-dashed rounded-xl py-2.5 px-3 text-center cursor-pointer transition-all duration-150 min-h-[58px] flex flex-col items-center justify-center',
            isDragActive ? 'border-brand bg-brand/10' : 'border-brand/25 hover:border-brand/45',
          )}>
          <input {...getInputProps()} />
          <Upload size={14} className="text-ink-faint mb-0.5" />
          <p className="text-[11px] text-ink-muted">{items.length ? 'Görsel ekle' : 'Yükle veya sürükle'} (en fazla {max})</p>
        </div>
      )}
    </div>
  )
}
