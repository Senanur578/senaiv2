'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X } from 'lucide-react'
import { cn } from '@/lib/cn'

// Madde 4 — rol-etiketli tek-görsel yükleme alanı. Ürün / Model / Sahne için ayrı ayrı kullanılır.
export function RoleUpload({ file, onFile, onClear, title, hint, accent, badge }: {
  file: File | null
  onFile: (f: File) => void
  onClear: () => void
  title: string
  hint: string
  accent?: boolean
  badge?: string
}) {
  const onDrop = useCallback((accepted: File[]) => { if (accepted[0]) onFile(accepted[0]) }, [onFile])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, maxSize: 10 * 1024 * 1024, maxFiles: 1, multiple: false,
  })
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-0.5">
        <label className="text-xs font-semibold text-ink">{title}</label>
        {badge && (
          <span className={cn(
            'text-[9px] px-1.5 py-0.5 rounded-full',
            accent ? 'bg-brand/15 text-brand-hi' : 'bg-white/5 text-ink-faint',
          )}>
            {badge}
          </span>
        )}
      </div>
      <p className="text-[10.5px] text-ink-faint mb-1.5 leading-snug">{hint}</p>
      {!file ? (
        <div
          {...getRootProps()}
          className={cn(
            'border border-dashed rounded-xl py-2.5 px-3 text-center cursor-pointer transition-all duration-150 min-h-[58px] flex flex-col items-center justify-center',
            isDragActive
              ? 'border-brand bg-brand/10'
              : accent ? 'border-brand/25 hover:border-brand/45' : 'border-line hover:border-line-strong',
          )}
        >
          <input {...getInputProps()} />
          <Upload size={14} className="text-ink-faint mb-0.5" />
          <p className="text-[11px] text-ink-muted">Yükle veya sürükle</p>
        </div>
      ) : (
        <div className="relative group w-16 h-16">
          <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover rounded-lg border border-line" />
          <button
            onClick={onClear}
            className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-overlay border border-line-strong rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
          >
            <X size={10} className="text-ink-muted" />
          </button>
        </div>
      )}
    </div>
  )
}
