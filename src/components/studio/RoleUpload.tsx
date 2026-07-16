'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X } from 'lucide-react'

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
        <label className="text-xs font-semibold text-gray-200">{title}</label>
        {badge && <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${accent ? 'bg-purple-500/15 text-purple-300' : 'bg-white/5 text-zinc-500'}`}>{badge}</span>}
      </div>
      <p className="text-[10.5px] text-zinc-500 mb-1.5 leading-snug">{hint}</p>
      {!file ? (
        <div
          {...getRootProps()}
          className={`border border-dashed rounded-xl py-2.5 px-3 text-center cursor-pointer transition min-h-[58px] flex flex-col items-center justify-center ${
            isDragActive ? 'border-purple-500 bg-purple-500/10' : accent ? 'border-purple-500/25 hover:border-purple-500/45' : 'border-white/10 hover:border-white/20'
          }`}
        >
          <input {...getInputProps()} />
          <Upload size={14} className="text-gray-600 mb-0.5" />
          <p className="text-[11px] text-gray-500">Yükle veya sürükle</p>
        </div>
      ) : (
        <div className="relative group w-16 h-16">
          <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover rounded-lg" />
          <button
            onClick={onClear}
            className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#1a1a1a] border border-white/15 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
          >
            <X size={10} className="text-gray-300" />
          </button>
        </div>
      )}
    </div>
  )
}
