'use client'

import { useEffect, useState, useCallback } from 'react'
import JSZip from 'jszip'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Clock, Download, ImageIcon } from 'lucide-react'
import { ImageZoom } from '@/components/ui/ImageZoom'
import { ImageLightbox } from '@/components/ui/ImageLightbox'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, Skeleton } from '@/components/ui/Feedback'

interface Generation {
  id: string
  jobId: string
  type: string
  status: string
  productName: string | null
  outputUrls: string[]
  creditCost: number
  createdAt: string
}

export default function HistoryPage() {
  const { token } = useAuth()
  const { t } = useLanguage()
  const [generations, setGenerations] = useState<Generation[]>([])
  const [loading, setLoading] = useState(true)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  const fetchHistory = useCallback(async () => {
    if (!token) return
    setLoading(true)
    const res = await fetch('/api/history', { headers: { Authorization: `Bearer ${token}` } })
    if (res.ok) {
      const data = await res.json()
      setGenerations(data.generations)
    }
    setLoading(false)
  }, [token])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  const downloadZip = async (gen: Generation) => {
    const zip = new JSZip()
    await Promise.all(gen.outputUrls.map(async (url, i) => {
      const res = await fetch(url)
      const blob = await res.blob()
      zip.file(`pose-${i + 1}.jpg`, blob)
    }))
    const content = await zip.generateAsync({ type: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(content)
    a.download = `${gen.productName ?? 'set'}.zip`
    a.click()
  }

  const getStatusLabel = (status: string) => {
    if (status === 'completed') return t.history.status.completed
    if (status === 'failed') return t.history.status.failed
    return t.history.status.processing
  }

  const getStatusTone = (status: string) => {
    if (status === 'completed') return 'success' as const
    if (status === 'failed') return 'danger' as const
    return 'warning' as const
  }

  const getTypeLabel = (type: string) =>
    t.history.typeLabels[type as keyof typeof t.history.typeLabels] ?? type

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Clock size={20} className="text-ink-muted" />
        <h1 className="text-2xl font-bold text-ink tracking-tight">{t.history.title}</h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : generations.length === 0 ? (
        <EmptyState icon={ImageIcon} title={t.history.empty} />
      ) : (
        <div className="space-y-3">
          {generations.map((gen) => (
            <Card key={gen.id} interactive className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex gap-1.5">
                  {gen.outputUrls.slice(0, 4).map((url, i) => (
                    <ImageZoom
                      key={i}
                      src={url}
                      onClick={() => setLightboxImage(url)}
                      className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0"
                      zoomLevel={3}
                    />
                  ))}
                  {gen.outputUrls.length === 0 && (
                    <div className="w-12 h-12 bg-white/5 rounded-lg flex items-center justify-center">
                      <ImageIcon size={16} className="text-ink-faint" />
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <p className="text-ink text-sm font-medium">{gen.productName ?? t.common.untitled}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge tone="brand">{getTypeLabel(gen.type)}</Badge>
                    <span className="text-xs text-ink-faint">
                      {new Date(gen.createdAt).toLocaleDateString()}
                    </span>
                    <span className="text-xs text-warn">{gen.creditCost} {t.history.credit}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge tone={getStatusTone(gen.status)}>
                    {getStatusLabel(gen.status)}
                  </Badge>
                  {gen.outputUrls.length > 0 && (
                    <button
                      onClick={() => downloadZip(gen)}
                      className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg transition text-ink-muted hover:text-ink"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ImageLightbox
        imageUrl={lightboxImage}
        onClose={() => setLightboxImage(null)}
        onDownload={lightboxImage ? () => { const a = document.createElement('a'); a.href = lightboxImage; a.download = 'image.jpg'; a.click() } : undefined}
      />
    </div>
  )
}
