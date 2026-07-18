'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Plus, Trash2, Sparkles, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { fetchWithAuth } from '@/lib/fetchWithAuth'
import { ImageZoom } from '@/components/ui/ImageZoom'
import { ImageLightbox } from '@/components/ui/ImageLightbox'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/Feedback'

interface Mannequin {
  id: string
  name: string
  gender: string
  height: string | null
  size: string | null
  createdFrom: string
  referencePhotoUrl: string | null
  createdAt: string
}

export default function MannequinsPage() {
  const { token } = useAuth()
  const { t } = useLanguage()
  const router = useRouter()
  const [mannequins, setMannequins] = useState<Mannequin[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState<Mannequin | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      setLoading(true)
      const res = await fetchWithAuth('/api/mannequins', token, { method: 'GET' })
      const data = await res.json()
      if (res.ok) setMannequins(data.mannequins ?? [])
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { load() }, [load])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetchWithAuth(`/api/mannequins/${deleteTarget.id}`, token, { method: 'DELETE' })
      if (res.ok) {
        setMannequins((prev) => prev.filter((m) => m.id !== deleteTarget.id))
        setDeleteTarget(null)
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto">
      {deleteTarget && (
        <Dialog open onClose={() => setDeleteTarget(null)} size="sm">
          <div className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-danger/15 border border-danger/25 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={28} className="text-danger" />
            </div>
            <h3 className="text-ink font-bold text-lg mb-2 tracking-tight">{t.mannequins.deleteConfirmTitle}</h3>
            <p className="text-ink-muted text-sm mb-6">
              <span className="text-ink font-medium">{deleteTarget.name}</span> {t.mannequins.deleteConfirmDesc}
            </p>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setDeleteTarget(null)}
              >
                {t.common.cancel}
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={handleDelete}
                disabled={deleting}
                loading={deleting}
              >
                {deleting ? t.mannequins.deleting : t.common.delete}
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-ink tracking-tight">{t.mannequins.title}</h1>
        <Button
          size="sm"
          onClick={() => router.push('/studio/mannequin')}
        >
          <Plus size={14} /> {t.mannequins.newMannequin}
        </Button>
      </div>
      <p className="text-ink-muted text-sm mb-6">{t.mannequins.subtitle}</p>

      {loading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-[2/3] bg-surface rounded-2xl animate-pulse" />)}
        </div>
      ) : mannequins.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t.mannequins.empty}
          action={
            <Button onClick={() => router.push('/studio/mannequin')}>
              <Plus size={16} /> {t.mannequins.createFirst}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {mannequins.map((m) => (
            <Card key={m.id} interactive className="overflow-hidden group relative p-0">
              <div className="aspect-[2/3] bg-canvas flex items-center justify-center relative">
                {m.referencePhotoUrl ? (
                  <ImageZoom
                    src={m.referencePhotoUrl}
                    alt={m.name}
                    onClick={() => setLightboxImage(m.referencePhotoUrl)}
                    className="w-full h-full overflow-hidden"
                    zoomLevel={2.5}
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-brand/15 flex items-center justify-center text-brand-hi text-3xl font-bold">
                    {m.name[0]}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center gap-2 p-4 pointer-events-none">
                  <Button
                    size="sm"
                    className="pointer-events-auto w-full"
                    onClick={() => router.push(`/studio/mannequin?mannequinId=${m.id}`)}
                  >
                    <Sparkles size={12} /> {t.mannequins.generateWith}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="pointer-events-auto w-full"
                    onClick={() => setDeleteTarget(m)}
                  >
                    <Trash2 size={12} /> {t.common.delete}
                  </Button>
                </div>
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-ink text-sm font-bold truncate">{m.name}</p>
                  <Badge tone={m.gender === 'Kadın' || m.gender === 'Female' ? 'brand' : 'neutral'}>
                    {m.gender}
                  </Badge>
                </div>
                <p className="text-ink-faint text-xs mt-1">{m.height || '-'} • {m.size || '-'}</p>
                <div className="flex items-center justify-between mt-2">
                  <Badge tone="neutral">
                    {m.createdFrom === 'photo' ? t.mannequins.fromPhoto : t.mannequins.manual}
                  </Badge>
                  <span className="text-xs text-ink-faint">
                    {new Date(m.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ImageLightbox
        imageUrl={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  )
}
