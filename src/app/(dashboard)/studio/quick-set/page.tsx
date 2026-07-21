'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Upload, X, Download, Sparkles, ImageIcon, AlertCircle, Wand2, LayoutGrid, Star, Save, Trash2, Loader2 } from 'lucide-react'
import { ImageZoom } from '@/components/ui/ImageZoom'
import { fetchWithAuth } from '@/lib/fetchWithAuth'
import { toVertexCompatibleDataUrl } from '@/lib/browserImage'
import PromptGeneratorButton from '@/components/studio/PromptGeneratorButton'
import { ReviseModal } from '@/components/studio/ReviseModal'
import { ImageLightbox } from '@/components/ui/ImageLightbox'
import { FormatSelector } from '@/components/studio/FormatSelector'
import { IMAGE_FORMATS, ImageFormat, getClosestAspectRatio } from '@/lib/imageFormats'
import { cn } from '@/lib/cn'

const QUALITY_OPTIONS = ['draft', '1k', '2k', '4k'] as const
type QualityOption = typeof QUALITY_OPTIONS[number]
const QUALITY_COSTS: Record<QualityOption, number> = { draft: 0.05, '1k': 0.1, '2k': 0.3, '4k': 0.5 }
const QUALITY_LABELS: Record<QualityOption, string> = { draft: 'Taslak', '1k': '1K', '2k': '2K', '4k': '4K' }
// Stil (madde 1) — worker STYLE_PROMPTS ile eşleşir.
const STYLE_OPTIONS = [
  { id: 'marketplace', label: 'Satılık' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'hero', label: 'Hero' },
  { id: 'studio', label: 'Stüdyo' },
] as const
// Arka plan (madde 6).
const BACKGROUND_OPTIONS = [
  { id: 'white', label: 'Beyaz' },
  { id: 'studio', label: 'Stüdyo' },
  { id: 'home', label: 'Ev' },
  { id: 'outdoor', label: 'Dış Mekân' },
  { id: 'custom', label: 'Özel' },
] as const

// Madde 4 — rol-etiketli tek-görsel yükleme alanı. Ürün / Model / Sahne için ayrı ayrı kullanılır.
function RoleUpload({ file, onFile, onClear, title, hint, accent, badge }: {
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
        {badge && <span className={cn('text-[9px] px-1.5 py-0.5 rounded-full', accent ? 'bg-brand/15 text-brand-hi' : 'bg-white/5 text-ink-faint')}>{badge}</span>}
      </div>
      <p className="text-[10.5px] text-ink-faint mb-1.5 leading-snug">{hint}</p>
      {!file ? (
        <div
          {...getRootProps()}
          className={cn(
            'border border-dashed rounded-xl py-2.5 px-3 text-center cursor-pointer transition min-h-[58px] flex flex-col items-center justify-center',
            isDragActive ? 'border-brand bg-brand/10' : accent ? 'border-brand/25 hover:border-brand/45' : 'border-line hover:border-line-strong',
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

interface GenerationHistoryItem {
  id: string
  url: string
  prompt: string
  productName: string
  width: number
  height: number
  format: string
  createdAt: Date
  parentGenerationId?: string | null
}

// Madde 27 — favori ayar (kullanıcıya bağlı, DB'de saklanır).
interface FavoriteSetting {
  id: string
  name: string
  style: string
  background: string
  quality: string
  format: string
  shotType: string
  customWidth: number
  customHeight: number
  prompt: string
}

// Madde 15 — varyasyon tek üretim durumu.
interface VarJob { jobId: string; genId: string | null; url: string | null; done: boolean; failed: boolean }

const VAR_COUNT = 4
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function QuickSetPage() {
  const { token, refreshCredits, user } = useAuth()
  const { t, language } = useLanguage()
  const router = useRouter()
  // Madde 4 — rol-etiketli üç referans. Ürün ana referans; model/sahne opsiyonel.
  const [productFile, setProductFile] = useState<File | null>(null)
  const [modelFile, setModelFile] = useState<File | null>(null)
  const [sceneFile, setSceneFile] = useState<File | null>(null)
  const [productName, setProductName] = useState('')
  const [customPrompt, setCustomPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [pendingGenInfo, setPendingGenInfo] = useState<{ jobId: string; width: number; height: number; format: string; productName: string; prompt: string; sourceGenerationId?: string } | null>(null)
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'failed'>('idle')
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [showCreditModal, setShowCreditModal] = useState(false)
  // Sunucudan gelen gerçek sebep ("bu üretim X kredi, bakiyeniz Y") — generic metnin yerine geçer.
  const [creditMsg, setCreditMsg] = useState('')
  const [selectedFormat, setSelectedFormat] = useState<ImageFormat>(IMAGE_FORMATS[0]!)
  const [customWidth, setCustomWidth] = useState(1200)
  const [customHeight, setCustomHeight] = useState(1800)
  const [sessionHistory, setSessionHistory] = useState<GenerationHistoryItem[]>([])
  const [displayedImage, setDisplayedImage] = useState<GenerationHistoryItem | null>(null)
  const [showReviseModal, setShowReviseModal] = useState(false)
  const [quality, setQuality] = useState<QualityOption>('1k')
  const [styleType, setStyleType] = useState<string>('marketplace')
  const [background, setBackground] = useState<string>('white')
  const [shotType, setShotType] = useState<'normal' | 'flatlay'>('normal') // madde 22
  const [exporting, setExporting] = useState(false)
  const pollRef = useRef<NodeJS.Timeout | null>(null)
  // Madde 15 — varyasyon
  const [variationsOn, setVariationsOn] = useState(false)
  const [varMode, setVarMode] = useState(false)
  const [varJobs, setVarJobs] = useState<VarJob[]>([])
  const [varPending, setVarPending] = useState<{ width: number; height: number; productName: string; prompt: string; format: string } | null>(null)
  // Madde 27 — favoriler
  const [favorites, setFavorites] = useState<FavoriteSetting[]>([])
  const [favMenuOpen, setFavMenuOpen] = useState(false)

  const handleExport = async () => {
    const genId = displayedImage?.id
    const jid = pendingGenInfo?.jobId
    if (!genId && !jid) return
    setExporting(true)
    try {
      const res = await fetchWithAuth('/api/export', token, {
        method: 'POST',
        body: JSON.stringify(genId ? { generationId: genId } : { jobId: jid }),
      })
      if (!res.ok) throw new Error('export')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'posemod-export.zip'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Dışa aktarma başarısız')
    } finally {
      setExporting(false)
    }
  }

  const getFormatDimensions = () => {
    if (selectedFormat.id === 'custom') return { width: customWidth, height: customHeight }
    return { width: selectedFormat.width, height: selectedFormat.height }
  }

  useEffect(() => {
    if (!user?.id) return
    const saved = localStorage.getItem(`ps_quickset_history_${user.id}`)
    if (saved) {
      try {
        const parsed: GenerationHistoryItem[] = JSON.parse(saved)
        const withDates = parsed.map((item) => ({ ...item, createdAt: new Date(item.createdAt) }))
        setSessionHistory(withDates)
        if (withDates.length > 0) setDisplayedImage(withDates[0]!)
      } catch {}
    }
  }, [user?.id])

  useEffect(() => {
    if (!token) return
    async function loadHistory() {
      try {
        const res = await fetchWithAuth('/api/history?type=quick_set&limit=20&status=completed', token!, { method: 'GET' })
        if (!res.ok) return
        const data = await res.json() as { generations?: Array<{ id: string; outputUrls: string[]; prompt: string | null; productName: string; parentGenerationId?: string | null; metadata?: { width?: number; height?: number; format?: string }; createdAt: string }> }
        if (data.generations && data.generations.length > 0) {
          const formatted: GenerationHistoryItem[] = data.generations
            .filter((g) => g.outputUrls && g.outputUrls.length > 0)
            .map((g) => ({
              id: g.id,
              url: g.outputUrls[0]!,
              prompt: g.prompt ?? '',
              productName: g.productName,
              width: g.metadata?.width ?? 1200,
              height: g.metadata?.height ?? 1800,
              format: g.metadata?.format ?? 'trendyol',
              createdAt: new Date(g.createdAt),
              parentGenerationId: g.parentGenerationId ?? null,
            }))
          if (formatted.length > 0) {
            setSessionHistory(formatted)
            setDisplayedImage(formatted[0]!)
          }
        }
      } catch {}
    }
    loadHistory()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    if (!user?.id || sessionHistory.length === 0) return
    localStorage.setItem(`ps_quickset_history_${user.id}`, JSON.stringify(sessionHistory.slice(0, 20)))
  }, [sessionHistory, user?.id])

  const handleGenerate = async () => {
    if (!productName.trim()) return
    setLoading(true)
    setError('')
    try {
      // Ürün = ana referans (inputUrls[0]). Model/sahne rol-etiketli ayrı alanlar (Madde 4).
      const inputUrls = productFile ? [await toVertexCompatibleDataUrl(productFile)] : []
      const modelRefImage = modelFile ? await toVertexCompatibleDataUrl(modelFile) : undefined
      const sceneRefImage = sceneFile ? await toVertexCompatibleDataUrl(sceneFile) : undefined
      const { width, height } = getFormatDimensions()
      const aspectRatio = getClosestAspectRatio(width, height)
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({ type: 'quick_set', productName, quality, prompt: customPrompt || undefined, inputUrls, modelRefImage, sceneRefImage, width, height, aspectRatio, language, styleType, background }),
      })
      const data = await res.json()
      if (res.status === 402) { setCreditMsg(data?.error ?? ''); setShowCreditModal(true); return }
      if (!res.ok) throw new Error(data.error ?? t.common.error)
      setJobId(data.jobId)
      setPendingGenInfo({ jobId: data.jobId, width, height, format: selectedFormat.id, productName, prompt: customPrompt })
      setStatus('processing')
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!jobId || status !== 'processing') return
    pollRef.current = setInterval(async () => {
      const res = await fetchWithAuth(`/api/generate/status/${jobId}`, token, { method: 'GET' })
      if (res.ok) {
        const data = await res.json() as { status: string; outputUrls?: string[]; errorMsg?: string; id?: string }
        if (data.status === 'completed') {
          setStatus('completed')
          const url = data.outputUrls?.[0] ?? null
          setOutputUrl(url)
          refreshCredits()
          clearInterval(pollRef.current!)
          if (url && pendingGenInfo) {
            const newItem: GenerationHistoryItem = {
              id: data.id ?? pendingGenInfo.jobId,
              url, prompt: pendingGenInfo.prompt, productName: pendingGenInfo.productName,
              width: pendingGenInfo.width, height: pendingGenInfo.height, format: pendingGenInfo.format,
              createdAt: new Date(), parentGenerationId: pendingGenInfo.sourceGenerationId ?? null,
            }
            setSessionHistory((prev) => [newItem, ...prev.slice(0, 19)])
            setDisplayedImage(newItem)
          }
        } else if (data.status === 'failed') {
          setStatus('failed')
          setError(data.errorMsg ?? t.common.error)
          refreshCredits()
          clearInterval(pollRef.current!)
        }
      }
    }, 3000)
    return () => clearInterval(pollRef.current!)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, status, token, refreshCredits, t])

  const reset = () => {
    setStatus('idle'); setJobId(null); setOutputUrl(null); setError(''); setPendingGenInfo(null)
  }

  const loadSettings = (item: GenerationHistoryItem) => {
    setProductName(item.productName)
    setCustomPrompt(item.prompt)
    const fmt = IMAGE_FORMATS.find((f) => f.id === item.format)
    if (fmt) { setSelectedFormat(fmt) } else {
      setSelectedFormat(IMAGE_FORMATS.find((f) => f.id === 'custom')!)
      setCustomWidth(item.width); setCustomHeight(item.height)
    }
  }

  const handleRevise = async (data: { revisionPrompt: string; quality: string; format: ImageFormat; customWidth: number; customHeight: number }) => {
    if (!displayedImage) return
    const width = data.format.id === 'custom' ? data.customWidth : data.format.width
    const height = data.format.id === 'custom' ? data.customHeight : data.format.height
    const aspectRatio = getClosestAspectRatio(width, height)
    const res = await fetchWithAuth('/api/generate', token, {
      method: 'POST',
      body: JSON.stringify({ type: 'quick_set_revision', productName: displayedImage.productName, quality, sourceImageUrl: displayedImage.url, sourceGenerationId: displayedImage.id, revisionPrompt: data.revisionPrompt, width, height, aspectRatio, language }),
    })
    // Not: buradaki `data` revize formu — sunucu mesajı için yanıtın kendisi okunmalı.
    if (res.status === 402) {
      const errJson = await res.json().catch(() => null)
      setCreditMsg(errJson?.error ?? '')
      setShowCreditModal(true)
      throw new Error('insufficient_credits')
    }
    const json = await res.json()
    if (!res.ok) { console.error('[handleRevise] API error:', json); throw new Error(json.error ?? t.common.error) }
    const newJobId = json.jobId as string
    setPendingGenInfo({ jobId: newJobId, width, height, format: data.format.id, productName: displayedImage.productName, prompt: data.revisionPrompt, sourceGenerationId: displayedImage.id })
    setJobId(newJobId); setStatus('processing'); setOutputUrl(null); setShowReviseModal(false)
  }

  const handleDeleteHistory = async (item: GenerationHistoryItem, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm(t.common.deleteConfirm)) return
    setSessionHistory((prev) => prev.filter((h) => h.id !== item.id))
    if (displayedImage?.id === item.id) setDisplayedImage(sessionHistory.filter((h) => h.id !== item.id)[0] ?? null)
    try { await fetchWithAuth(`/api/history/${item.id}`, token, { method: 'DELETE' }) } catch {}
  }

  // ---- Madde 15: Varyasyon (4 alternatif) ----
  const handleGenerateVariations = async () => {
    if (!productName.trim()) return
    setLoading(true); setError(''); setVarMode(true); setStatus('idle'); setOutputUrl(null); setJobId(null)
    try {
      const inputUrls = productFile ? [await toVertexCompatibleDataUrl(productFile)] : []
      const modelRefImage = modelFile ? await toVertexCompatibleDataUrl(modelFile) : undefined
      const sceneRefImage = sceneFile ? await toVertexCompatibleDataUrl(sceneFile) : undefined
      const { width, height } = getFormatDimensions()
      const aspectRatio = getClosestAspectRatio(width, height)
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({ type: 'quick_set', variations: VAR_COUNT, productName, quality, prompt: customPrompt || undefined, inputUrls, modelRefImage, sceneRefImage, width, height, aspectRatio, language, styleType, background, shotType }),
      })
      const data = await res.json()
      if (res.status === 402) { setCreditMsg(data?.error ?? ''); setShowCreditModal(true); setVarMode(false); return }
      if (!res.ok) throw new Error(data.error ?? t.common.error)
      const jobIds: string[] = data.jobIds ?? (data.jobId ? [data.jobId] : [])
      setVarPending({ width, height, productName, prompt: customPrompt, format: selectedFormat.id })
      setVarJobs(jobIds.map((j) => ({ jobId: j, genId: null, url: null, done: false, failed: false })))
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error); setVarMode(false)
    } finally {
      setLoading(false)
    }
  }

  // 4 işi tek geçişte poll et (kuyrukta paralel işlenir); her tamamlananı canlı göster; hepsi bitince geçmişe ekle.
  const varKey = varJobs.map((j) => j.jobId).join(',')
  useEffect(() => {
    if (!varMode || varJobs.length === 0) return
    if (varJobs.every((j) => j.done || j.failed)) return
    let cancelled = false
    const ids = varJobs.map((j) => j.jobId)
    const st: Record<string, VarJob> = {}
    varJobs.forEach((j) => { st[j.jobId] = { ...j } })
    ;(async () => {
      for (let i = 0; i < 120 && !cancelled; i++) {
        await sleep(3000)
        await Promise.all(ids.map(async (id) => {
          if (st[id]!.done || st[id]!.failed) return
          const r = await fetchWithAuth(`/api/generate/status/${id}`, token, { method: 'GET' })
          if (!r.ok) return
          const d = await r.json() as { status: string; outputUrls?: string[]; id?: string }
          if (d.status === 'completed') st[id] = { jobId: id, done: true, failed: false, url: d.outputUrls?.[0] ?? null, genId: d.id ?? null }
          else if (d.status === 'failed') st[id] = { ...st[id]!, done: false, failed: true }
        }))
        if (cancelled) return
        setVarJobs(ids.map((id) => ({ ...st[id]! })))
        if (ids.every((id) => st[id]!.done || st[id]!.failed)) break
      }
      if (cancelled) return
      refreshCredits()
      // Tamamlanan alternatifleri oturum geçmişine ekle (revize + tekrar görüntüleme için).
      const done = ids.map((id) => st[id]!).filter((j) => j.done && j.url)
      if (done.length && varPending) {
        const items: GenerationHistoryItem[] = done.map((j) => ({
          id: j.genId ?? j.jobId, url: j.url!, prompt: varPending.prompt, productName: varPending.productName,
          width: varPending.width, height: varPending.height, format: varPending.format, createdAt: new Date(), parentGenerationId: null,
        }))
        setSessionHistory((prev) => {
          const existing = new Set(prev.map((p) => p.id))
          return [...items.filter((it) => !existing.has(it.id)), ...prev].slice(0, 20)
        })
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [varMode, varKey, token])

  // Bir alternatifi "baz al" → normal revize akışını o alternatifin generation'ı ile açar.
  const reviseVariation = (j: VarJob) => {
    if (!j.url) return
    const item: GenerationHistoryItem = {
      id: j.genId ?? j.jobId, url: j.url, prompt: varPending?.prompt ?? '', productName: varPending?.productName ?? productName,
      width: varPending?.width ?? 1024, height: varPending?.height ?? 1536, format: varPending?.format ?? 'trendyol', createdAt: new Date(), parentGenerationId: null,
    }
    setDisplayedImage(item)
    setVarMode(false)
    setShowReviseModal(true)
  }

  const exitVariations = () => { setVarMode(false); setVarJobs([]); setVarPending(null) }

  // ---- Madde 27: Favori ayarlar ----
  useEffect(() => {
    if (!token) return
    fetchWithAuth('/api/favorites', token, { method: 'GET' })
      .then((r) => r.ok ? r.json() : { favorites: [] })
      .then((d) => setFavorites(d.favorites ?? []))
      .catch(() => {})
  }, [token])

  const saveFavorite = async () => {
    const name = window.prompt(language === 'tr' ? 'Favori adı:' : 'Favorite name:')
    if (!name || !name.trim()) return
    const { width, height } = getFormatDimensions()
    const res = await fetchWithAuth('/api/favorites', token, {
      method: 'POST',
      body: JSON.stringify({ name: name.trim(), style: styleType, background, quality, format: selectedFormat.id, shotType, customWidth: width, customHeight: height, prompt: customPrompt }),
    })
    if (res.ok) {
      const d = await res.json()
      if (d.favorite) setFavorites((prev) => [d.favorite, ...prev])
    }
  }

  const applyFavorite = (f: FavoriteSetting) => {
    setStyleType(f.style); setBackground(f.background); setQuality((QUALITY_OPTIONS as readonly string[]).includes(f.quality) ? f.quality as QualityOption : '1k')
    setShotType(f.shotType === 'flatlay' ? 'flatlay' : 'normal')
    setCustomPrompt(f.prompt ?? '')
    const fmt = IMAGE_FORMATS.find((x) => x.id === f.format)
    if (fmt && fmt.id !== 'custom') { setSelectedFormat(fmt) }
    else { setSelectedFormat(IMAGE_FORMATS.find((x) => x.id === 'custom')!); setCustomWidth(f.customWidth || 1200); setCustomHeight(f.customHeight || 1800) }
    setFavMenuOpen(false)
  }

  const deleteFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setFavorites((prev) => prev.filter((f) => f.id !== id))
    try { await fetchWithAuth(`/api/favorites/${id}`, token, { method: 'DELETE' }) } catch {}
  }

  const varDoneCount = varJobs.filter((j) => j.done || j.failed).length
  const varAllDone = varJobs.length > 0 && varJobs.every((j) => j.done || j.failed)

  const activeItem = status === 'completed' && outputUrl
    ? { url: outputUrl, width: pendingGenInfo?.width ?? getFormatDimensions().width, height: pendingGenInfo?.height ?? getFormatDimensions().height, productName }
    : displayedImage
      ? { url: displayedImage.url, width: displayedImage.width, height: displayedImage.height, productName: displayedImage.productName }
      : null

  return (
    <>
      {showCreditModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-line rounded-2xl p-8 max-w-sm w-full text-center shadow-[var(--shadow-pop)]">
            <div className="w-12 h-12 rounded-2xl bg-warn/10 border border-warn/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={22} className="text-warn" />
            </div>
            <h3 className="text-ink font-semibold text-base mb-2">{t.credits.insufficient}</h3>
            <p className="text-ink-muted text-sm mb-6 leading-relaxed">{creditMsg || t.credits.insufficientDesc}</p>
            <div className="flex gap-2">
              <button onClick={() => setShowCreditModal(false)} className="flex-1 border border-line text-ink-muted py-2.5 rounded-xl text-sm hover:border-line-strong hover:text-ink transition">
                {t.common.cancel}
              </button>
              <button onClick={() => router.push('/pricing')} className="flex-1 bg-brand hover:bg-brand-lo text-white py-2.5 rounded-xl text-sm font-semibold transition">
                {t.credits.buyButton}
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="mb-4">
          <h1 className="text-xl font-semibold text-ink tracking-tight">{t.studio.quickSet.title}</h1>
          <p className="text-ink-muted text-sm mt-0.5">{t.studio.quickSet.subtitle}</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-start">

          {/* Left column — form */}
          <div className="w-full lg:w-[420px] shrink-0 bg-surface border border-line rounded-2xl p-5 space-y-4">

            {/* Favori ayarlar (madde 27) — kaydet + uygula (DB, cihazlar arası) */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <button
                  onClick={() => setFavMenuOpen((v) => !v)}
                  className="w-full h-8 flex items-center justify-between gap-1.5 px-2.5 rounded-xl bg-elevated border border-line text-xs text-ink-muted hover:border-line-strong transition"
                >
                  <span className="flex items-center gap-1.5 min-w-0"><Star size={12} className="text-brand-hi shrink-0" /><span className="truncate">{language === 'tr' ? 'Favori uygula' : 'Apply favorite'}</span></span>
                  <span className="text-ink-faint tabular-nums">{favorites.length}</span>
                </button>
                {favMenuOpen && (
                  <div className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-xl bg-surface border border-line shadow-[var(--shadow-pop)] py-1">
                    {favorites.length === 0 ? (
                      <p className="px-3 py-2 text-[11px] text-ink-faint">{language === 'tr' ? 'Kayıtlı favori yok' : 'No saved favorites'}</p>
                    ) : favorites.map((f) => (
                      <div key={f.id} className="flex items-center group hover:bg-white/5">
                        <button onClick={() => applyFavorite(f)} className="flex-1 text-left px-3 py-1.5 text-xs text-ink truncate">{f.name}</button>
                        <button onClick={(e) => deleteFavorite(f.id, e)} className="px-2 py-1.5 text-ink-faint hover:text-danger opacity-0 group-hover:opacity-100 transition"><Trash2 size={12} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={saveFavorite}
                title={language === 'tr' ? 'Mevcut ayarları favori kaydet' : 'Save current settings'}
                className="h-8 px-2.5 flex items-center gap-1.5 rounded-xl bg-elevated border border-line text-xs text-ink-muted hover:border-brand/40 hover:text-brand-hi transition"
              >
                <Save size={12} /> {language === 'tr' ? 'Kaydet' : 'Save'}
              </button>
            </div>

            {/* Rol-etiketli referanslar (Madde 4) */}
            <div className="space-y-3">
              <RoleUpload
                file={productFile}
                onFile={setProductFile}
                onClear={() => setProductFile(null)}
                title="Ürün görseli"
                hint="Korunacak ürün. Renk, logo, yazı ve desen birebir aynı kalır."
                badge="önerilir"
                accent
              />
              <RoleUpload
                file={modelFile}
                onFile={setModelFile}
                onClear={() => setModelFile(null)}
                title="Model / poz referansı"
                hint="Modelin görünümü ve duruşu buradan alınır. Üründen hiçbir şey değişmez."
                badge="opsiyonel"
              />
              <RoleUpload
                file={sceneFile}
                onFile={setSceneFile}
                onClear={() => setSceneFile(null)}
                title="Stil / sahne referansı"
                hint="Ortam, ışık ve kompozisyon buradan alınır. Ürün aynı kalır."
                badge="opsiyonel"
              />
              {(modelFile || sceneFile) && !productFile && (
                <p className="text-[10.5px] text-warn/90 leading-snug">
                  Model/sahne referansı ürün görseliyle birlikte çalışır — en iyi sonuç için bir ürün görseli de ekleyin.
                </p>
              )}
            </div>

            {/* Product name */}
            <div>
              <label className="block text-sm font-medium text-ink-muted mb-1.5">{t.studio.quickSet.productName} <span className="text-danger">*</span></label>
              <input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full h-9 bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition"
                placeholder={t.studio.quickSet.productNamePlaceholder}
              />
            </div>

            {/* Prompt */}
            <div>
              <label className="block text-sm font-medium text-ink-muted mb-1.5">{t.studio.quickSet.prompt}</label>
              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="w-full bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 py-2 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition resize-none"
                style={{ minHeight: 110, maxHeight: 160 }}
                placeholder={t.studio.quickSet.promptPlaceholder}
              />
              <div className="flex justify-end mt-1.5">
                <PromptGeneratorButton
                  productName={productName}
                  hasReference={!!productFile}
                  currentPrompt={customPrompt}
                  onPromptGenerated={(newPrompt) => setCustomPrompt(newPrompt)}
                />
              </div>
            </div>

            {/* Stil (madde 1) */}
            <div>
              <label className="block text-sm font-medium text-ink-muted mb-1.5">Stil</label>
              <div className="grid grid-cols-4 gap-2">
                {STYLE_OPTIONS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStyleType(s.id)}
                    className={cn('py-2 rounded-xl text-xs font-medium transition-colors', styleType === s.id ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Arka plan (madde 6) */}
            <div>
              <label className="block text-sm font-medium text-ink-muted mb-1.5">Arka Plan</label>
              <div className="grid grid-cols-5 gap-1.5">
                {BACKGROUND_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setBackground(b.id)}
                    className={cn('py-2 rounded-xl text-[11px] font-medium transition-colors', background === b.id ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Çekim tipi (madde 22) — flat lay = üstten, ürün-only */}
            <div>
              <label className="block text-sm font-medium text-ink-muted mb-1.5">{language === 'tr' ? 'Çekim Tipi' : 'Shot Type'}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setShotType('normal')}
                  className={cn('py-2 rounded-xl text-xs font-medium transition-colors', shotType === 'normal' ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}
                >
                  {language === 'tr' ? 'Normal' : 'Normal'}
                </button>
                <button
                  onClick={() => setShotType('flatlay')}
                  className={cn('py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-1.5', shotType === 'flatlay' ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}
                >
                  <LayoutGrid size={12} /> {language === 'tr' ? 'Flat Lay (üstten)' : 'Flat Lay (top-down)'}
                </button>
              </div>
            </div>

            {/* Format */}
            <FormatSelector
              selectedFormat={selectedFormat}
              customWidth={customWidth}
              customHeight={customHeight}
              onFormatChange={setSelectedFormat}
              onCustomChange={(w, h) => { setCustomWidth(w); setCustomHeight(h) }}
              compact
            />

            {/* Quality */}
            <div>
              <label className="block text-sm font-medium text-ink-muted mb-1.5">{t.studio.quickSet.quality}</label>
              <div className="grid grid-cols-4 gap-2">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    className={cn('py-2 rounded-xl text-xs font-medium transition-colors', quality === q ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}
                  >
                    {QUALITY_LABELS[q]}
                    <div className="text-[10px] text-warn mt-0.5">{QUALITY_COSTS[q]} K</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Varyasyon (madde 15) — 4 alternatif */}
            <button
              onClick={() => setVariationsOn((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-elevated border border-line hover:border-line-strong transition"
            >
              <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <LayoutGrid size={13} className="text-brand-hi" />
                {language === 'tr' ? '4 alternatif üret' : 'Generate 4 variations'}
              </span>
              <span className="flex items-center gap-2">
                {variationsOn && <span className="text-[10px] text-warn tabular-nums">{Math.round(QUALITY_COSTS[quality] * VAR_COUNT * 100) / 100} K</span>}
                <span className={cn('relative w-8 h-[18px] rounded-full transition-colors', variationsOn ? 'bg-brand' : 'bg-white/10')}>
                  <span className={cn('absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-all', variationsOn ? 'left-[15px]' : 'left-0.5')} />
                </span>
              </span>
            </button>

            {/* Generate */}
            <button
              onClick={variationsOn ? handleGenerateVariations : handleGenerate}
              disabled={!productName.trim() || loading || status === 'processing' || (varMode && !varAllDone)}
              className="w-full py-2.5 bg-brand hover:bg-brand-lo disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 text-sm"
            >
              {loading || status === 'processing' || (varMode && !varAllDone) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t.common.loading}
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  {t.studio.quickSet.generateButton}
                  <span className="text-warn text-xs ml-1">({variationsOn ? Math.round(QUALITY_COSTS[quality] * VAR_COUNT * 100) / 100 : QUALITY_COSTS[quality]} K)</span>
                </>
              )}
            </button>
          </div>

          {/* Right column — output */}
          <div className="w-full lg:w-[520px] shrink-0 space-y-3">

            {error && status !== 'failed' && (
              <div className="flex items-center gap-2.5 bg-danger/10 border border-danger/25 rounded-xl px-4 py-3">
                <AlertCircle size={14} className="text-danger shrink-0" />
                <p className="text-sm text-danger">{error}</p>
              </div>
            )}

            {/* Varyasyon grid (madde 15) — 2x2, her karede büyüt + indir + baz al */}
            {varMode && (
              <div className="border border-line rounded-2xl overflow-hidden bg-canvas">
                <div className="flex items-center justify-between px-4 py-2 border-b border-line-soft">
                  <div className="flex items-center gap-2">
                    {!varAllDone ? (
                      <>
                        <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-hi opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-brand" /></span>
                        <span className="text-xs text-ink-muted">{varDoneCount}/{varJobs.length} {language === 'tr' ? 'alternatif üretildi' : 'variations ready'}</span>
                      </>
                    ) : (
                      <span className="text-xs text-ink-muted">{language === 'tr' ? '4 alternatif hazır — birini baz alıp yeniden üretebilirsiniz' : '4 variations ready'}</span>
                    )}
                  </div>
                  {varAllDone && (
                    <button onClick={exitVariations} className="px-2 py-1 rounded-lg text-xs text-ink-faint hover:text-ink-muted hover:bg-white/5 transition h-7">{t.studio.quickSet.newImage}</button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 p-3">
                  {varJobs.map((j, idx) => (
                    <div key={j.jobId} className="relative rounded-lg overflow-hidden bg-elevated border border-line" style={{ aspectRatio: `${varPending?.width ?? 2}/${varPending?.height ?? 3}` }}>
                      {j.url ? (
                        <>
                          <img src={j.url} alt="" onClick={() => { setLightboxImage(j.url); setLightboxIndex(null) }} className="w-full h-full object-cover cursor-zoom-in" />
                          <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                            <button onClick={() => reviseVariation(j)} title={language === 'tr' ? 'Bunu baz al' : 'Use as base'} className="w-6 h-6 rounded-md bg-black/70 hover:bg-black/90 flex items-center justify-center text-white"><Wand2 size={12} /></button>
                            <a href={j.url} download={`alternatif-${idx + 1}.jpg`} className="w-6 h-6 rounded-md bg-black/70 hover:bg-black/90 flex items-center justify-center text-white"><Download size={12} /></a>
                          </div>
                        </>
                      ) : j.failed ? (
                        <div className="w-full h-full flex items-center justify-center text-danger text-xs">{t.studio.mannequin.failed}</div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Loader2 size={20} className="text-brand-hi animate-spin" /></div>
                      )}
                      <span className="absolute top-1 left-1 text-[10px] px-1.5 py-0.5 rounded bg-black/60 text-white">{idx + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Image viewer */}
            {!varMode && (
            <div className="border border-line rounded-2xl overflow-hidden bg-canvas">

              {/* Toolbar */}
              {(activeItem || status === 'processing' || status === 'failed') && (
                <div className="flex items-center justify-between px-4 py-2 border-b border-line-soft">
                  <div className="flex items-center gap-2 min-w-0">
                    {status === 'processing' ? (
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-hi opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
                        </span>
                        <span className="text-xs text-ink-muted">{t.studio.quickSet.processing}</span>
                      </div>
                    ) : status === 'failed' ? (
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-danger shrink-0" />
                        <span className="text-xs text-ink-muted">{t.studio.mannequin.failed}</span>
                      </div>
                    ) : activeItem ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs text-ink-muted">{t.studio.quickSet.currentGeneration}</span>
                        <span className="text-[10px] text-ink-faint shrink-0 tabular-nums">{activeItem.width}×{activeItem.height}</span>
                      </div>
                    ) : null}
                  </div>
                  {activeItem && status !== 'processing' && (
                    <div className="flex items-center gap-1 shrink-0 ml-3">
                      <button
                        onClick={() => setShowReviseModal(true)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border border-brand/20 bg-brand/10 text-brand-hi hover:bg-brand/20 hover:border-brand/30 transition-colors h-7"
                      >
                        <Wand2 size={10} />
                        {t.studio.quickSet.revise}
                      </button>
                      <a
                        href={activeItem.url}
                        download="product-studio.jpg"
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-ink-muted hover:text-ink transition-colors h-7"
                      >
                        <Download size={10} />
                        {t.common.download}
                      </a>
                      <button
                        onClick={handleExport}
                        disabled={exporting}
                        title="Trendyol / IG / Story / Banner boyutlarında zip indir"
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-ink-muted hover:text-ink transition-colors h-7 disabled:opacity-50"
                      >
                        <Download size={10} />
                        {exporting ? '...' : 'Set indir'}
                      </button>
                      {status === 'completed' && (
                        <button onClick={reset} className="px-2 py-1 rounded-lg text-xs text-ink-faint hover:text-ink-muted hover:bg-white/5 transition-colors h-7">
                          {t.studio.quickSet.newImage}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Image area */}
              <div className="bg-canvas min-h-[200px]">
                {status === 'idle' && !displayedImage && (
                  <div className="flex flex-col items-center text-center py-12 px-6">
                    <div className="w-14 h-14 rounded-2xl bg-elevated border border-line flex items-center justify-center mb-4">
                      <ImageIcon size={22} className="text-ink-faint" />
                    </div>
                    <p className="text-sm text-ink-muted font-medium">{t.studio.quickSet.emptyState}</p>
                    <p className="text-xs text-ink-faint mt-1.5 max-w-xs leading-relaxed">{t.studio.quickSet.emptyHint}</p>
                  </div>
                )}

                {status === 'processing' && (
                  <div className="flex flex-col items-center text-center py-16 px-6">
                    <div className="relative mb-6">
                      <div className="w-16 h-16 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center">
                        <Sparkles size={24} className="text-brand-hi" />
                      </div>
                      <div className="absolute inset-0 rounded-2xl border border-brand/25 animate-ping" />
                    </div>
                    <p className="text-sm text-ink font-medium mb-1.5">{t.studio.quickSet.processing}</p>
                    <p className="text-xs text-ink-faint">{t.studio.quickSet.processingHint}</p>
                    <div className="mt-5 w-36 h-[2px] bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full w-3/5 bg-gradient-to-r from-brand-lo to-brand-hi rounded-full animate-pulse" />
                    </div>
                  </div>
                )}

                {status === 'failed' && (
                  <div className="flex flex-col items-center text-center py-16 px-6">
                    <div className="mb-4 px-5 py-3.5 rounded-xl bg-danger/10 border border-danger/20">
                      <p className="text-sm text-danger font-medium">{t.studio.mannequin.failed}</p>
                      {error && <p className="text-xs text-ink-faint mt-1">{error}</p>}
                    </div>
                    <button onClick={reset} className="text-xs text-brand-hi hover:text-brand transition">
                      {t.studio.mannequin.tryAgain}
                    </button>
                  </div>
                )}

                {activeItem && status !== 'processing' && (
                  <div
                    style={{
                      aspectRatio: `${activeItem.width}/${activeItem.height}`,
                      maxHeight: 'calc(100vh - 200px)',
                      width: '100%',
                    }}
                  >
                    <ImageZoom
                      src={activeItem.url}
                      alt={activeItem.productName}
                      objectFit="contain"
                      className="w-full h-full"
                      onClick={() => {
                        const idx = displayedImage ? sessionHistory.findIndex(h => h.id === displayedImage.id) : -1
                        setLightboxIndex(idx >= 0 ? idx : null)
                        setLightboxImage(activeItem.url)
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Bottom meta */}
              {displayedImage && status !== 'completed' && status !== 'processing' && (
                <div className="px-3 py-2 border-t border-line-soft flex items-center gap-1.5">
                  <span className="text-xs text-ink-faint truncate">{displayedImage.productName}</span>
                  <span className="text-ink-faint text-xs">·</span>
                  <span className="text-xs text-ink-faint shrink-0 tabular-nums">{displayedImage.width}×{displayedImage.height}</span>
                  <button onClick={() => loadSettings(displayedImage)} className="ml-auto shrink-0 text-xs text-brand-hi hover:text-brand transition">
                    {t.studio.quickSet.restoreSettings}
                  </button>
                </div>
              )}
            </div>
            )}

            {/* History grid */}
            {sessionHistory.length > 0 && (
              <div className="bg-surface border border-line rounded-2xl px-4 py-3">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-ink-muted">{t.studio.quickSet.previousGenerations}</span>
                  <span className="text-xs text-ink-faint tabular-nums">{sessionHistory.length}</span>
                </div>
                <div className="grid grid-cols-8 gap-2 lg:grid-cols-10">
                  {sessionHistory.map((item) => (
                    <div key={item.id} className="relative group">
                      <div
                        onClick={() => { setDisplayedImage(item); if (status === 'completed') reset(); setLightboxImage(item.url); setLightboxIndex(sessionHistory.findIndex(h => h.id === item.id)) }}
                        className={cn(
                          'aspect-[2/3] rounded-md overflow-hidden cursor-pointer ring-1 transition-all duration-150',
                          displayedImage?.id === item.id && status !== 'completed'
                            ? 'ring-brand brightness-100'
                            : 'ring-transparent hover:ring-line-strong brightness-75 hover:brightness-100',
                        )}
                      >
                        <img src={item.url} alt={item.productName} className="w-full h-full object-cover" />
                        {item.parentGenerationId && (
                          <div className="absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-sm bg-brand flex items-center justify-center">
                            <span className="text-[6px] font-bold text-white leading-none">R</span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={(e) => handleDeleteHistory(item, e)}
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-sm bg-black/80 border border-line flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <X className="w-2 h-2 text-ink-muted" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      <ImageLightbox
        imageUrl={lightboxImage}
        onClose={() => { setLightboxImage(null); setLightboxIndex(null) }}
        onDownload={lightboxImage ? () => {
          const a = document.createElement('a')
          a.href = lightboxImage
          a.download = 'product-studio.jpg'
          a.click()
        } : undefined}
        onPrev={lightboxIndex !== null && lightboxIndex > 0 ? () => {
          const prev = sessionHistory[lightboxIndex - 1]
          if (prev) { setLightboxImage(prev.url); setLightboxIndex(lightboxIndex - 1) }
        } : undefined}
        onNext={lightboxIndex !== null && lightboxIndex < sessionHistory.length - 1 ? () => {
          const next = sessionHistory[lightboxIndex + 1]
          if (next) { setLightboxImage(next.url); setLightboxIndex(lightboxIndex + 1) }
        } : undefined}
      />

      {showReviseModal && activeItem && (
        <ReviseModal
          isOpen={showReviseModal}
          onClose={() => setShowReviseModal(false)}
          sourceImage={{
            id: displayedImage?.id ?? '',
            url: activeItem.url,
            productName: activeItem.productName,
            prompt: displayedImage?.prompt ?? '',
            width: activeItem.width,
            height: activeItem.height,
          }}
          onSubmit={handleRevise}
        />
      )}
    </>
  )
}
