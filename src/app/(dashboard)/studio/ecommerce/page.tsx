'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import {
  Download, ShoppingBag, ImageIcon, AlertCircle, RefreshCw, Sparkles,
  User, Package, Home, Wand2, Maximize2,
} from 'lucide-react'
import { fetchWithAuth } from '@/lib/fetchWithAuth'
import { toVertexCompatibleDataUrl } from '@/lib/browserImage'
import { RoleUpload } from '@/components/studio/RoleUpload'
import { ProductImagesUpload, type ProductItem } from '@/components/studio/ProductImagesUpload'
import { ModelSection } from '@/components/studio/ModelSection'
import { FrameReviseModal } from '@/components/studio/FrameReviseModal'
import PromptGeneratorButton from '@/components/studio/PromptGeneratorButton'
import { ImageZoom } from '@/components/ui/ImageZoom'
import { ImageLightbox } from '@/components/ui/ImageLightbox'
import {
  FRAME_PLANS, CATEGORY_OPTIONS, CATEGORY_LABELS, FRAME_TYPE_BADGE, TOTAL_FRAMES,
  guessCategoryFromName, framePosition, type Category, type FrameSlot,
} from '@/lib/framePlans'
import { hasModelSpec, type ModelSpec } from '@/lib/modelSpec'
import { cn } from '@/lib/cn'

const STYLE_OPTIONS = [
  { id: 'marketplace', label: 'Satılık' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'hero', label: 'Hero' },
  { id: 'studio', label: 'Stüdyo' },
] as const

const FULL_COST = 1.2
const creditFor = (n: number) => Math.max(0.05, Math.round((FULL_COST * n / TOTAL_FRAMES) * 100) / 100)
const REVISE_COST = creditFor(1)

// Kare id'si dosya adından okunur (slug rakam içerebilir: 03-yan-45).
const frameIdFromUrl = (u: string): string | null => {
  const m = u.match(/(\d{2}-[a-z0-9-]+)\.jpg/i)
  return m ? m[1]!.toLowerCase() : null
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const TYPE_ICON = { person: User, box: Package, home: Home } as const

// Niyet uyarısı: promptta model/insan kelimeleri var ama seçili karelerde ON_MODEL yok.
const MODEL_WORDS = /\b(model|manken|ki[sş]i|insan|giy(en|mi[sş])|poz|mankeni|kadin|kad[ıi]n|erkek)\b/i

export default function EcommercePage() {
  const { token, refreshCredits } = useAuth()
  const router = useRouter()

  // (1) Görseller
  const [products, setProducts] = useState<ProductItem[]>([])
  const [modelFile, setModelFile] = useState<File | null>(null)
  const [modelSpec, setModelSpec] = useState<ModelSpec>({})
  const [sceneFile, setSceneFile] = useState<File | null>(null)
  // (2) Ürün adı + stil + kategori
  const [productName, setProductName] = useState('')
  const [styleType, setStyleType] = useState<string>('marketplace')
  const [category, setCategory] = useState<'auto' | Category>('auto')
  // (3) Kareler  (4) Gelişmiş prompt
  const [selected, setSelected] = useState<string[]>([])
  const [extraPrompt, setExtraPrompt] = useState('')

  const effectiveCategory: Category = category !== 'auto' ? category : (guessCategoryFromName(productName) ?? 'GENEL')
  const FRAMES = FRAME_PLANS[effectiveCategory]

  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [generationId, setGenerationId] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'failed'>('idle')
  const [frameUrls, setFrameUrls] = useState<Record<string, string>>({})
  const [busyFrames, setBusyFrames] = useState<Record<string, boolean>>({})
  const [reviseFrame, setReviseFrame] = useState<FrameSlot | null>(null)
  const [error, setError] = useState('')
  const [capNotice, setCapNotice] = useState('')
  const [showCreditModal, setShowCreditModal] = useState(false)
  const [creditMsg, setCreditMsg] = useState('')
  const [exporting, setExporting] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  // Plan değişince tüm kareler seçili gelir (üretim sırasında dokunulmaz).
  useEffect(() => {
    if (status === 'processing') return
    setSelected(FRAMES.map((f) => f.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCategory])

  const orderedSelected = useMemo(() => FRAMES.filter((f) => selected.includes(f.id)), [FRAMES, selected])
  const cost = creditFor(selected.length)
  const producedCount = orderedSelected.filter((f) => frameUrls[framePosition(f.id)]).length
  const produced = orderedSelected
    .filter((f) => frameUrls[framePosition(f.id)])
    .map((f) => ({ id: f.id, url: frameUrls[framePosition(f.id)]! }))

  const intentWarning = useMemo(() => {
    if (!extraPrompt.trim() || !MODEL_WORDS.test(extraPrompt)) return null
    if (orderedSelected.some((f) => f.frameType === 'ON_MODEL')) return null
    const modelFrame = FRAMES.find((f) => f.frameType === 'ON_MODEL')
    return modelFrame ?? null
  }, [extraPrompt, orderedSelected, FRAMES])

  const toggleFrame = (id: string) => {
    if (status === 'processing') return
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const buildPayloadRefs = async () => {
    const inputUrls = await Promise.all(products.map((p) => toVertexCompatibleDataUrl(p.file)))
    const productLabels = products.map((p) => p.label)
    const modelRefImage = modelFile ? await toVertexCompatibleDataUrl(modelFile) : undefined
    const sceneRefImage = sceneFile ? await toVertexCompatibleDataUrl(sceneFile) : undefined
    return { inputUrls, productLabels, modelRefImage, sceneRefImage }
  }

  const mergeOutputs = (outputUrls: string[] | undefined) => {
    if (!outputUrls || !outputUrls.length) return
    setFrameUrls((prev) => {
      const next = { ...prev }
      for (const u of outputUrls) {
        const id = frameIdFromUrl(u)
        if (id) next[framePosition(id)] = u
      }
      return next
    })
  }

  const pollLoop = async (jid: string, maxSec = 420): Promise<{ status: string; errorMsg?: string; generationId?: string }> => {
    for (let i = 0; i < maxSec / 3; i++) {
      await sleep(3000)
      const res = await fetchWithAuth(`/api/generate/status/${jid}`, token, { method: 'GET' })
      if (!res.ok) continue
      const data = await res.json() as { status: string; outputUrls?: string[]; errorMsg?: string; generationId?: string }
      mergeOutputs(data.outputUrls)
      if (data.status === 'completed' || data.status === 'failed') return data
    }
    return { status: 'timeout', errorMsg: 'Zaman aşımı — üretim beklenenden uzun sürdü.' }
  }

  // Hata gövdesini ayrıştır: yetersiz kredi / günlük tavan / üretim hatası ayrı ayrı gösterilir.
  const handleErrorResponse = async (res: Response): Promise<boolean> => {
    if (res.ok) return false
    const data = await res.json().catch(() => ({} as any))
    if (res.status === 402 || data?.code === 'INSUFFICIENT_CREDITS') {
      setCreditMsg(data?.error ?? '')
      setShowCreditModal(true)
      return true
    }
    if (data?.code === 'DAILY_CAP_REACHED') {
      setCapNotice(data?.error ?? 'Günlük üretim tavanına ulaşıldı.')
      return true
    }
    setError(data?.error ?? 'Üretim başlatılamadı')
    return true
  }

  const handleGenerate = async () => {
    if (!productName.trim()) { setError('Ürün adı gerekli'); return }
    if (!products.length) { setError('En az bir ürün görseli gerekli'); return }
    if (selected.length === 0) { setError('En az bir kare seçin'); return }
    setLoading(true); setError(''); setCapNotice(''); setFrameUrls({}); setGenerationId(null)
    try {
      const refs = await buildPayloadRefs()
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'trendyol_set', productName, quality: '1k',
          inputUrls: refs.inputUrls, productLabels: refs.productLabels,
          modelRefImage: refs.modelRefImage, sceneRefImage: refs.sceneRefImage,
          modelSpec: modelFile ? undefined : (hasModelSpec(modelSpec) ? modelSpec : undefined),
          styleType, category,
          prompt: extraPrompt.trim() ? extraPrompt.trim() : undefined,
          selectedFrames: selected,
        }),
      })
      if (await handleErrorResponse(res)) return
      const data = await res.json()
      setJobId(data.jobId)
      setStatus('processing')
      const final = await pollLoop(data.jobId)
      refreshCredits()
      if (final.generationId) setGenerationId(final.generationId)
      if (final.status === 'completed') setStatus('completed')
      else { setStatus('failed'); setError(final.errorMsg ?? 'Set üretilemedi') }
    } catch (err) {
      setStatus('failed')
      setError(err instanceof Error ? err.message : 'Üretim hatası')
    } finally {
      setLoading(false)
    }
  }

  // Tek kare yeniden üretimi — orijinal set klasörüne yazar (storageJobId), böylece set + ZIP güncel kalır.
  // instruction verilirse kare bazlı REVİZE olur (7. katman); verilmezse hızlı yenileme.
  const regenerateFrame = async (frame: FrameSlot, instruction?: string) => {
    if (!jobId || !products.length || busyFrames[frame.id]) return
    setBusyFrames((p) => ({ ...p, [frame.id]: true }))
    setError('')
    try {
      const refs = await buildPayloadRefs()
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'trendyol_set', productName, quality: '1k',
          inputUrls: refs.inputUrls, productLabels: refs.productLabels,
          modelRefImage: refs.modelRefImage, sceneRefImage: refs.sceneRefImage,
          modelSpec: modelFile ? undefined : (hasModelSpec(modelSpec) ? modelSpec : undefined),
          styleType, category,
          prompt: extraPrompt.trim() ? extraPrompt.trim() : undefined,
          selectedFrames: [frame.id], storageJobId: jobId,
          revisionInstruction: instruction || undefined,
          sourceGenerationId: generationId ?? undefined,
        }),
      })
      if (await handleErrorResponse(res)) return
      const data = await res.json()
      setReviseFrame(null)
      const final = await pollLoop(data.jobId, 240)
      refreshCredits()
      // Hata olursa eski görsel korunur (frameUrls'e dokunulmaz).
      if (final.status !== 'completed') setError(`${frame.label} yeniden üretilemedi — önceki görsel korundu.`)
      else await refreshFrameUrl(frame)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yeniden üretim hatası')
    } finally {
      setBusyFrames((p) => { const n = { ...p }; delete n[frame.id]; return n })
    }
  }

  // Aynı depolama yoluna yazıldığı için imzalı URL değişmeyebilir → cache kırıcı ekle.
  const refreshFrameUrl = async (frame: FrameSlot) => {
    if (!jobId) return
    const res = await fetchWithAuth(`/api/generate/status/${jobId}`, token, { method: 'GET' }).catch(() => null)
    if (!res || !res.ok) return
    const data = await res.json() as { outputUrls?: string[] }
    const pos = framePosition(frame.id)
    const match = (data.outputUrls ?? []).find((u) => frameIdFromUrl(u) && framePosition(frameIdFromUrl(u)!) === pos)
    if (match) setFrameUrls((prev) => ({ ...prev, [pos]: `${match}${match.includes('?') ? '&' : '?'}v=${Date.now()}` }))
  }

  const downloadPackage = async () => {
    if (!jobId) return
    setExporting(true)
    try {
      const res = await fetchWithAuth('/api/export', token, {
        method: 'POST', body: JSON.stringify({ jobId, raw: true }),
      })
      if (!res.ok) throw new Error('export')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${productName || 'urun'}-seti.zip`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Paket indirilemedi')
    } finally {
      setExporting(false)
    }
  }

  const openLightbox = (fid: string) => {
    const idx = produced.findIndex((p) => p.id === fid)
    if (idx < 0) return
    setLightboxIndex(idx)
    setLightboxUrl(produced[idx]!.url)
  }

  const reset = () => {
    setStatus('idle'); setJobId(null); setGenerationId(null); setFrameUrls({}); setError(''); setBusyFrames({})
  }

  const stepBadge = (n: number, title: string) => (
    <div className="flex items-center gap-2 mb-2">
      <span className="w-5 h-5 rounded-full bg-brand/15 text-brand-hi text-[10.5px] font-semibold flex items-center justify-center shrink-0">{n}</span>
      <span className="text-sm font-semibold text-ink">{title}</span>
    </div>
  )

  return (
    <div>
      {showCreditModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-line rounded-2xl p-8 max-w-sm w-full text-center shadow-[var(--shadow-pop)]">
            <div className="w-12 h-12 rounded-2xl bg-warn/10 border border-warn/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={22} className="text-warn" />
            </div>
            <h3 className="text-ink font-semibold text-base mb-2">Yetersiz kredi</h3>
            <p className="text-ink-muted text-sm mb-6 leading-relaxed">{creditMsg || 'Bu seti üretmek için yeterli krediniz yok.'}</p>
            <div className="flex gap-2">
              <button onClick={() => setShowCreditModal(false)} className="flex-1 border border-line text-ink-muted py-2.5 rounded-xl text-sm hover:border-line-strong hover:text-ink transition">Vazgeç</button>
              <button onClick={() => router.push('/pricing')} className="flex-1 bg-brand hover:bg-brand-lo text-white py-2.5 rounded-xl text-sm font-semibold transition">Kredi Al</button>
            </div>
          </div>
        </div>
      )}

      {reviseFrame && frameUrls[framePosition(reviseFrame.id)] && (
        <FrameReviseModal
          frame={reviseFrame}
          imageUrl={frameUrls[framePosition(reviseFrame.id)]!}
          cost={REVISE_COST}
          busy={Boolean(busyFrames[reviseFrame.id])}
          onClose={() => { if (!busyFrames[reviseFrame.id]) setReviseFrame(null) }}
          onSubmit={(instruction) => regenerateFrame(reviseFrame, instruction)}
        />
      )}

      <div className="mb-4">
        <h1 className="text-xl font-semibold text-ink tracking-tight">E-Ticaret Çekimi <span className="text-ink-faint font-normal">— pazaryeri seti</span></h1>
        <p className="text-ink-muted text-sm mt-0.5">Ürün görsellerinden 6 kareli, satışa hazır set. Kategoriye göre doğru kareler, 1200×1800 dikey, set içi tutarlı ışık ve zemin.</p>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2.5 bg-danger/10 border border-danger/25 rounded-xl px-4 py-3">
          <AlertCircle size={14} className="text-danger shrink-0" />
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}
      {capNotice && (
        <div className="mb-4 flex items-center gap-2.5 bg-warn/10 border border-warn/25 rounded-xl px-4 py-3">
          <AlertCircle size={14} className="text-warn shrink-0" />
          <p className="text-sm text-warn">{capNotice}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Sol — 4 adımlı form */}
        <div className="w-full lg:w-[440px] shrink-0 bg-surface border border-line rounded-2xl p-5 space-y-5">
          {/* (1) Görseller */}
          <section>
            {stepBadge(1, 'Görseller')}
            <div className="space-y-3">
              <ProductImagesUpload items={products} onChange={setProducts} max={4} />
              <ModelSection file={modelFile} onFile={setModelFile} onClear={() => setModelFile(null)}
                spec={modelSpec} onSpec={setModelSpec} />
              <RoleUpload file={sceneFile} onFile={setSceneFile} onClear={() => setSceneFile(null)}
                title="Stil / sahne referansı" hint="Yalnız ortam, ışık ve atmosfer için kullanılır. Ürün aynı kalır." badge="opsiyonel" />
            </div>
          </section>

          {/* (2) Ürün adı + stil + kategori */}
          <section className="border-t border-line-soft pt-4">
            {stepBadge(2, 'Ürün ve plan')}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">Ürün adı <span className="text-danger">*</span></label>
                <input value={productName} onChange={(e) => setProductName(e.target.value)}
                  className="w-full h-9 bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition"
                  placeholder="örn. mavi kot ceket" />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">Stil</label>
                <div className="grid grid-cols-4 gap-2">
                  {STYLE_OPTIONS.map((s) => (
                    <button key={s.id} onClick={() => setStyleType(s.id)}
                      className={cn('py-2 rounded-xl text-xs font-medium transition-colors', styleType === s.id ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-ink-muted">Kategori</label>
                  <span className="text-[10.5px] text-ink-faint">Plan: {CATEGORY_LABELS[effectiveCategory]}</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {CATEGORY_OPTIONS.map((c) => (
                    <button key={c.value} onClick={() => setCategory(c.value)} disabled={status === 'processing'}
                      className={cn('py-2 px-1 rounded-xl text-[10px] font-medium leading-tight transition-colors disabled:opacity-60', category === c.value ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}>
                      {c.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10.5px] text-ink-faint mt-1 leading-snug">Kare planı kategoriye göre değişir (ör. ayakkabıda taban ve üstten kare). Otomatik: ürün adından, gerekirse görselden tespit.</p>
              </div>
            </div>
          </section>

          {/* (3) Kareler */}
          <section className="border-t border-line-soft pt-4">
            {stepBadge(3, 'Kareler')}
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] text-ink-faint">{selected.length}/{FRAMES.length} seçili</span>
              <button onClick={() => setSelected(selected.length === FRAMES.length ? [] : FRAMES.map((f) => f.id))}
                className="text-[11px] text-brand-hi hover:text-brand transition">
                {selected.length === FRAMES.length ? 'Hiçbiri' : 'Tümü'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FRAMES.map((f) => {
                const badge = FRAME_TYPE_BADGE[f.frameType]
                const Icon = TYPE_ICON[badge.icon]
                const on = selected.includes(f.id)
                return (
                  <button key={f.id} onClick={() => toggleFrame(f.id)} disabled={status === 'processing'}
                    title={`${badge.label} — ${f.tip}`}
                    className={cn(
                      'flex items-center gap-1.5 text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors border disabled:opacity-60',
                      on ? 'bg-brand/90 border-brand text-white' : 'bg-elevated border-line text-ink-muted hover:border-line-strong',
                    )}>
                    <Icon size={11} className={on ? 'text-white/80 shrink-0' : 'text-ink-faint shrink-0'} />
                    <span className="truncate">{f.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* (4) Gelişmiş prompt */}
          <section className="border-t border-line-soft pt-4">
            {stepBadge(4, 'Gelişmiş prompt')}
            <p className="text-[11px] text-ink-faint leading-snug mb-2">
              Her kareye eklenecek ek sanat yönetimi talimatı. Ürün sadakati, kare tipi, set tutarlılığı ve model kimliği sistem tarafından korunur — bu metin onları ezemez.
            </p>
            <textarea value={extraPrompt} onChange={(e) => setExtraPrompt(e.target.value)}
              className="w-full bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 py-2 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition resize-none"
              style={{ minHeight: 80, maxHeight: 140 }}
              placeholder="örn. sıcak altın saat ışığı, minimal kompozisyon" />
            <div className="flex justify-end mt-1.5">
              <PromptGeneratorButton productName={productName} hasReference={products.length > 0}
                currentPrompt={extraPrompt} onPromptGenerated={(p) => setExtraPrompt(p)} />
            </div>

            {intentWarning && (
              <div className="mt-2 flex items-start gap-2 bg-brand/10 border border-brand/25 rounded-xl px-3 py-2">
                <Wand2 size={12} className="text-brand-hi shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[11px] text-ink-muted leading-snug">Promptunuzda modelden söz ediliyor ama seçili karelerin hiçbiri modelli değil.</p>
                  <button onClick={() => setSelected((prev) => [...prev, intentWarning.id])}
                    className="text-[11px] font-medium text-brand-hi hover:text-brand transition mt-0.5">
                    “{intentWarning.label}” karesini ekle
                  </button>
                </div>
              </div>
            )}
          </section>

          <button onClick={handleGenerate} disabled={loading || status === 'processing' || !productName.trim() || !products.length || selected.length === 0}
            className="w-full py-2.5 bg-brand hover:bg-brand-lo disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 text-sm">
            {loading || status === 'processing' ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Üretiliyor…</>
            ) : (
              <><ShoppingBag size={16} /> Seti Üret <span className="text-warn text-xs ml-1">({cost} Kredi)</span></>
            )}
          </button>
        </div>

        {/* Sağ — kare grid'i */}
        <div className="flex-1 min-w-0 space-y-3 w-full">
          <div className="border border-line rounded-2xl overflow-hidden bg-canvas">
            <div className="flex items-center justify-between px-4 py-2 border-b border-line-soft">
              <div className="flex items-center gap-2 min-w-0">
                {status === 'processing' ? (
                  <>
                    <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-hi opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-brand" /></span>
                    <span className="text-xs text-ink-muted">{producedCount}/{orderedSelected.length} kare üretildi…</span>
                  </>
                ) : status === 'completed' ? (
                  <span className="text-xs text-ink-muted">{producedCount}/{orderedSelected.length} kare hazır</span>
                ) : (
                  <span className="text-xs text-ink-faint">Pazaryeri seti</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {(status === 'completed' || (status === 'processing' && producedCount > 0)) && (
                  <button onClick={downloadPackage} disabled={exporting || producedCount === 0}
                    title="Kareleri sıralı ZIP olarak indir"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-ink-muted hover:text-ink transition-colors h-7 disabled:opacity-50">
                    <Download size={11} /> {exporting ? '...' : 'Paketi indir'}
                  </button>
                )}
                {status === 'completed' && (
                  <button onClick={reset} className="px-2 py-1 rounded-lg text-xs text-ink-faint hover:text-ink-muted hover:bg-white/5 transition-colors h-7">Yeni set</button>
                )}
              </div>
            </div>

            <div className="p-4 bg-canvas min-h-[300px]">
              {status === 'idle' && (
                <div className="flex flex-col items-center justify-center text-center py-16">
                  <div className="w-14 h-14 rounded-2xl bg-elevated border border-line flex items-center justify-center mb-4"><ImageIcon size={22} className="text-ink-faint" /></div>
                  <p className="text-sm text-ink-muted font-medium">Ürün görsellerini yükle, kareleri seç, seti üret</p>
                  <p className="text-xs text-ink-faint mt-1.5 max-w-sm leading-relaxed">Her kare 1200×1800 (pazaryeri 2:3 oranı), 4:4:4 yüksek kalite. Ürün ve model kimliği set boyunca korunur.</p>
                </div>
              )}

              {(status === 'processing' || status === 'completed' || status === 'failed') && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {orderedSelected.map((f) => {
                    const url = frameUrls[framePosition(f.id)]
                    const busy = busyFrames[f.id]
                    const badge = FRAME_TYPE_BADGE[f.frameType]
                    const Icon = TYPE_ICON[badge.icon]
                    return (
                      <div key={f.id} className="space-y-1">
                        <div className="group relative aspect-[2/3] rounded-xl overflow-hidden bg-elevated border border-line">
                          {url ? (
                            <>
                              <ImageZoom src={url} alt={f.label} objectFit="cover" className="w-full h-full" onClick={() => openLightbox(f.id)} />
                              {busy && <div className="absolute inset-0 bg-black/60 flex items-center justify-center"><div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /></div>}
                              <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                                <button onClick={(e) => { e.stopPropagation(); openLightbox(f.id) }} title="Büyüt"
                                  className="w-6 h-6 rounded-md bg-black/70 hover:bg-black/90 flex items-center justify-center"><Maximize2 size={11} className="text-white" /></button>
                                <a href={url} download={`${f.id}.jpg`} onClick={(e) => e.stopPropagation()} title="İndir"
                                  className="w-6 h-6 rounded-md bg-black/70 hover:bg-black/90 flex items-center justify-center"><Download size={11} className="text-white" /></a>
                                <button onClick={(e) => { e.stopPropagation(); regenerateFrame(f) }} disabled={busy} title="Hızlı yenile"
                                  className="w-6 h-6 rounded-md bg-black/70 hover:bg-black/90 flex items-center justify-center disabled:opacity-50"><RefreshCw size={11} className={cn('text-white', busy && 'animate-spin')} /></button>
                              </div>
                            </>
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                              {status === 'failed' ? <span className="text-[10px] text-danger/70">—</span> :
                                <div className="w-5 h-5 border-2 border-brand/30 border-t-brand-hi rounded-full animate-spin" />}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-[10px] text-ink-faint truncate flex items-center gap-1" title={badge.label}>
                            <Icon size={9} className="shrink-0" />{f.label}
                          </p>
                          {url && status !== 'processing' && (
                            <button onClick={() => setReviseFrame(f)} disabled={busy}
                              className="shrink-0 text-[10px] font-medium text-brand-hi hover:text-brand transition disabled:opacity-50">
                              Revize et
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {status === 'processing' && producedCount < orderedSelected.length && (
                <p className="text-center text-xs text-ink-faint mt-4 flex items-center justify-center gap-1.5">
                  <Sparkles size={12} className="text-brand-hi" /> Kareler tek tek üretiliyor, tamamlananlar anında görünür…
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <ImageLightbox
        imageUrl={lightboxUrl}
        onClose={() => { setLightboxUrl(null); setLightboxIndex(null) }}
        onDownload={lightboxUrl ? () => { const a = document.createElement('a'); a.href = lightboxUrl; a.download = 'kare.jpg'; a.click() } : undefined}
        onPrev={lightboxIndex !== null && lightboxIndex > 0 ? () => { const p = produced[lightboxIndex - 1]; if (p) { setLightboxUrl(p.url); setLightboxIndex(lightboxIndex - 1) } } : undefined}
        onNext={lightboxIndex !== null && lightboxIndex < produced.length - 1 ? () => { const n = produced[lightboxIndex + 1]; if (n) { setLightboxUrl(n.url); setLightboxIndex(lightboxIndex + 1) } } : undefined}
      />
    </div>
  )
}
