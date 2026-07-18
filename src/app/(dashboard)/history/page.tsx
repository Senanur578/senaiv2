'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import JSZip from 'jszip'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Clock, Download, ImageIcon, Wand2, CornerDownRight } from 'lucide-react'
import { ImageZoom } from '@/components/ui/ImageZoom'
import { ImageLightbox } from '@/components/ui/ImageLightbox'
import { ReviseModal } from '@/components/studio/ReviseModal'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, Skeleton } from '@/components/ui/Feedback'

interface Generation {
  id: string
  jobId: string
  type: string
  status: string
  productName: string | null
  prompt: string | null
  outputUrls: string[]
  creditCost: number
  createdAt: string
  parentGenerationId: string | null
}

// Kök + altındaki revizyon zinciri (parentGenerationId ile). Zincir istemcide tek fetch'ten kurulur (N+1 yok).
interface Chain {
  root: Generation
  revisions: Generation[] // tarihe göre artan; girintili gösterilir
  lastActivity: number // gruptaki en yeni createdAt (sıralama için)
  orphanRevision: boolean // kök aslında bir revizyon ama ebeveyni bu sayfada yok
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function HistoryPage() {
  const { token } = useAuth()
  const { t } = useLanguage()
  const [generations, setGenerations] = useState<Generation[]>([])
  const [loading, setLoading] = useState(true)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)
  const [reviseSource, setReviseSource] = useState<Generation | null>(null)
  const [reviseBusy, setReviseBusy] = useState(false)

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

  // Zincirleri istemcide kur: her üretim için yüklü küme içinde kökünü bul, köke göre grupla.
  const chains = useMemo<Chain[]>(() => {
    const byId = new Map(generations.map((g) => [g.id, g]))
    const rootOf = (g: Generation): Generation => {
      let cur = g
      let guard = 0
      while (cur.parentGenerationId && byId.has(cur.parentGenerationId) && guard++ < 50) {
        cur = byId.get(cur.parentGenerationId)!
      }
      return cur
    }
    const groups = new Map<string, Chain>()
    for (const g of generations) {
      const root = rootOf(g)
      if (!groups.has(root.id)) {
        groups.set(root.id, {
          root,
          revisions: [],
          lastActivity: new Date(root.createdAt).getTime(),
          orphanRevision: Boolean(root.parentGenerationId), // ebeveyni yüklü kümede yok
        })
      }
      const chain = groups.get(root.id)!
      if (g.id !== root.id) chain.revisions.push(g)
      chain.lastActivity = Math.max(chain.lastActivity, new Date(g.createdAt).getTime())
    }
    const list = Array.from(groups.values())
    for (const c of list) c.revisions.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    // En son etkinliğe göre azalan (aktif zincirler üstte). Sayfalama korunur (tek fetch, limit backend'de).
    list.sort((a, b) => b.lastActivity - a.lastActivity)
    return list
  }, [generations])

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

  // "Bundan yeniden üret" — mevcut revize akışını parentGenerationId (sourceGenerationId) ile açar.
  const submitRevision = async (data: { revisionPrompt: string; quality: string; customWidth: number; customHeight: number }) => {
    if (!reviseSource || !token) return
    setReviseBusy(true)
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          type: 'quick_set_revision',
          productName: reviseSource.productName ?? '',
          quality: data.quality,
          revisionPrompt: data.revisionPrompt,
          sourceGenerationId: reviseSource.id,
          width: data.customWidth,
          height: data.customHeight,
        }),
      })
      if (res.status === 402) throw new Error('Yetersiz kredi')
      const body = await res.json()
      if (!res.ok) throw new Error(body.error ?? 'Revize başlatılamadı')
      // Kısa poll: yeni revizyon tamamlanınca geçmişi tazele.
      const jid = body.jobId as string
      for (let i = 0; i < 100; i++) {
        await sleep(3000)
        const st = await fetch(`/api/generate/status/${jid}`, { headers: { Authorization: `Bearer ${token}` } })
        if (!st.ok) continue
        const sd = await st.json() as { status: string }
        if (sd.status === 'completed' || sd.status === 'failed') break
      }
      await fetchHistory()
    } finally {
      setReviseBusy(false)
    }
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

  // Tek üretim satırı (kök veya revizyon). isRevision → girintili + R rozeti.
  const Row = ({ gen, isRevision }: { gen: Generation; isRevision: boolean }) => (
    <div className={`flex items-center gap-4 ${isRevision ? 'pl-6 sm:pl-10' : ''}`}>
      {isRevision && <CornerDownRight size={16} className="text-ink-faint flex-shrink-0 -ml-4 sm:-ml-6" />}
      <div className="flex gap-1.5">
        {gen.outputUrls.slice(0, 4).map((url, i) => (
          <ImageZoom
            key={i}
            src={url}
            onClick={() => setLightboxImage(url)}
            className={`${isRevision ? 'w-10 h-10' : 'w-12 h-12'} rounded-lg overflow-hidden flex-shrink-0`}
            zoomLevel={3}
          />
        ))}
        {gen.outputUrls.length === 0 && (
          <div className={`${isRevision ? 'w-10 h-10' : 'w-12 h-12'} bg-white/5 rounded-lg flex items-center justify-center`}>
            <ImageIcon size={16} className="text-ink-faint" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          {isRevision && <Badge tone="brand">R</Badge>}
          <p className="text-ink text-sm font-medium truncate">{gen.productName ?? t.common.untitled}</p>
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {!isRevision && <Badge tone="brand">{getTypeLabel(gen.type)}</Badge>}
          <span className="text-xs text-ink-faint">{new Date(gen.createdAt).toLocaleDateString()}</span>
          <span className="text-xs text-warn">{gen.creditCost} {t.history.credit}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge tone={getStatusTone(gen.status)}>{getStatusLabel(gen.status)}</Badge>
        {gen.status === 'completed' && gen.outputUrls.length > 0 && (
          <>
            <button
              onClick={() => setReviseSource(gen)}
              title={t.history.reviseFrom}
              className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg transition text-ink-muted hover:text-brand-hi"
            >
              <Wand2 size={14} />
            </button>
            <button
              onClick={() => downloadZip(gen)}
              title={t.history.downloadVersion}
              className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg transition text-ink-muted hover:text-ink"
            >
              <Download size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  )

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
      ) : chains.length === 0 ? (
        <EmptyState icon={ImageIcon} title={t.history.empty} />
      ) : (
        <div className="space-y-3">
          {chains.map((chain) => (
            <Card key={chain.root.id} className="p-4">
              <Row gen={chain.root} isRevision={chain.orphanRevision} />
              {chain.revisions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-line-soft space-y-3">
                  <p className="text-[11px] text-ink-faint pl-1">
                    {chain.revisions.length} {chain.revisions.length === 1 ? t.history.revisionOne : t.history.revisionMany}
                  </p>
                  {chain.revisions.map((rev) => <Row key={rev.id} gen={rev} isRevision />)}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <ImageLightbox
        imageUrl={lightboxImage}
        onClose={() => setLightboxImage(null)}
        onDownload={lightboxImage ? () => { const a = document.createElement('a'); a.href = lightboxImage; a.download = 'image.jpg'; a.click() } : undefined}
      />

      {reviseSource && (
        <ReviseModal
          isOpen={!!reviseSource}
          onClose={() => { if (!reviseBusy) setReviseSource(null) }}
          sourceImage={{
            id: reviseSource.id,
            url: reviseSource.outputUrls[0] ?? '',
            productName: reviseSource.productName ?? '',
            prompt: reviseSource.prompt ?? '',
            width: 1024,
            height: 1536,
          }}
          onSubmit={submitRevision}
        />
      )}
    </div>
  )
}
