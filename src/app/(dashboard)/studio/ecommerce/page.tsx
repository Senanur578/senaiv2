'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { Download, ShoppingBag, ImageIcon, AlertCircle, RefreshCw, Sparkles } from 'lucide-react'
import { fetchWithAuth } from '@/lib/fetchWithAuth'
import { toVertexCompatibleDataUrl } from '@/lib/browserImage'
import { RoleUpload } from '@/components/studio/RoleUpload'
import PromptGeneratorButton from '@/components/studio/PromptGeneratorButton'
import { ImageZoom } from '@/components/ui/ImageZoom'
import { ImageLightbox } from '@/components/ui/ImageLightbox'
import { FRAME_PLANS, CATEGORY_OPTIONS, CATEGORY_LABELS, guessCategoryFromName, type Category } from '@/lib/framePlans'
import { cn } from '@/lib/cn'

const STYLE_OPTIONS = [
  { id: 'marketplace', label: 'Satılık' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'hero', label: 'Hero' },
  { id: 'studio', label: 'Stüdyo' },
] as const

const TOTAL_FRAMES = 6
const FULL_COST = 1.2
const creditFor = (n: number) => Math.max(0.05, Math.round((FULL_COST * n / TOTAL_FRAMES) * 100) / 100)
const frameIdFromUrl = (u: string): string | null => {
  const m = u.match(/(\d\d-[a-z-]+)\.jpg/i)
  return m ? m[1]!.toLowerCase() : null
}
// Kareler pozisyon önekiyle (NN) eşlenir → kategori auto tespitte slug farklı olsa da doğru gösterir.
const nn = (id: string): string => id.slice(0, 2)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function EcommercePage() {
  const { token, refreshCredits } = useAuth()
  const router = useRouter()

  const [productFile, setProductFile] = useState<File | null>(null)
  const [modelFile, setModelFile] = useState<File | null>(null)
  const [sceneFile, setSceneFile] = useState<File | null>(null)
  const [productName, setProductName] = useState('')
  const [styleType, setStyleType] = useState<string>('marketplace')
  const [category, setCategory] = useState<'auto' | Category>('auto')
  const [selected, setSelected] = useState<string[]>([])
  const [extraPrompt, setExtraPrompt] = useState('')

  // Etkin kategori: manuel seçim > isimden tahmin > GENEL. Çipler ve plan buna göre.
  const effectiveCategory: Category = category !== 'auto' ? category : (guessCategoryFromName(productName) ?? 'GENEL')
  const FRAMES = FRAME_PLANS[effectiveCategory]
  // Plan değişince tüm kareleri seç (kullanıcı üretimdeyken değiştirmesin).
  useEffect(() => {
    if (status === 'processing') return
    setSelected(FRAMES.map((f) => f.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCategory])

  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'failed'>('idle')
  const [frameUrls, setFrameUrls] = useState<Record<string, string>>({})
  const [regenerating, setRegenerating] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [showCreditModal, setShowCreditModal] = useState(false)
  // Sunucudan gelen gerçek sebep ("bu üretim X kredi, bakiyeniz Y") — generic metnin yerine geçer.
  const [creditMsg, setCreditMsg] = useState('')
  const [exporting, setExporting] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const orderedSelected = useMemo(() => FRAMES.filter((f) => selected.includes(f.id)), [FRAMES, selected])
  const cost = creditFor(selected.length)
  const producedCount = orderedSelected.filter((f) => frameUrls[nn(f.id)]).length
  // Lightbox gezinme listesi: üretilmiş kareler, sıralı.
  const produced = orderedSelected.filter((f) => frameUrls[nn(f.id)]).map((f) => ({ id: f.id, url: frameUrls[nn(f.id)]! }))

  const toggleFrame = (id: string) => {
    if (status === 'processing') return
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const buildRefs = async () => {
    const inputUrls = productFile ? [await toVertexCompatibleDataUrl(productFile)] : []
    const modelRefImage = modelFile ? await toVertexCompatibleDataUrl(modelFile) : undefined
    const sceneRefImage = sceneFile ? await toVertexCompatibleDataUrl(sceneFile) : undefined
    return { inputUrls, modelRefImage, sceneRefImage }
  }

  const mergeOutputs = (outputUrls: string[] | undefined) => {
    if (!outputUrls || !outputUrls.length) return
    setFrameUrls((prev) => {
      const next = { ...prev }
      for (const u of outputUrls) {
        const id = frameIdFromUrl(u)
        if (id) next[nn(id)] = u // pozisyon önekiyle sakla
      }
      return next
    })
  }

  // Bir işi tamamlanana/başarısız olana kadar takip et; her adımda kareleri güncelle.
  const pollLoop = async (jid: string, maxSec = 420): Promise<{ status: string; errorMsg?: string }> => {
    for (let i = 0; i < maxSec / 3; i++) {
      await sleep(3000)
      const res = await fetchWithAuth(`/api/generate/status/${jid}`, token, { method: 'GET' })
      if (!res.ok) continue
      const data = await res.json() as { status: string; outputUrls?: string[]; errorMsg?: string }
      mergeOutputs(data.outputUrls)
      if (data.status === 'completed' || data.status === 'failed') return data
    }
    return { status: 'timeout', errorMsg: 'Zaman aşımı' }
  }

  const handleGenerate = async () => {
    if (!productName.trim()) { setError('Ürün adı gerekli'); return }
    if (!productFile) { setError('Ürün görseli gerekli (set için)'); return }
    if (selected.length === 0) { setError('En az bir kare seçin'); return }
    setLoading(true)
    setError('')
    setFrameUrls({})
    try {
      const { inputUrls, modelRefImage, sceneRefImage } = await buildRefs()
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'trendyol_set', productName, quality: '1k', inputUrls,
          modelRefImage, sceneRefImage, styleType, category,
          prompt: extraPrompt.trim() ? extraPrompt.trim() : undefined,
          selectedFrames: selected,
        }),
      })
      const data = await res.json()
      if (res.status === 402) { setCreditMsg(data?.error ?? ''); setShowCreditModal(true); return }
      if (!res.ok) throw new Error(data.error ?? 'Üretim başlatılamadı')
      setJobId(data.jobId)
      setStatus('processing')
      const final = await pollLoop(data.jobId)
      refreshCredits()
      if (final.status === 'completed') setStatus('completed')
      else { setStatus('failed'); setError(final.errorMsg ?? 'Set üretilemedi') }
    } catch (err) {
      setStatus('failed')
      setError(err instanceof Error ? err.message : 'Hata')
    } finally {
      setLoading(false)
    }
  }

  // Tek kareyi yeniden üret — orijinal set klasörüne yazar (storageJobId), böylece set + zip tutarlı kalır.
  const regenerateFrame = async (fid: string) => {
    if (!jobId || !productFile || regenerating[fid]) return
    setRegenerating((p) => ({ ...p, [fid]: true }))
    try {
      const { inputUrls, modelRefImage, sceneRefImage } = await buildRefs()
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'trendyol_set', productName, quality: '1k', inputUrls,
          modelRefImage, sceneRefImage, styleType, category,
          prompt: extraPrompt.trim() ? extraPrompt.trim() : undefined,
          selectedFrames: [fid], storageJobId: jobId,
        }),
      })
      const data = await res.json()
      if (res.status === 402) { setCreditMsg(data?.error ?? ''); setShowCreditModal(true); return }
      if (!res.ok) throw new Error(data.error ?? 'Yeniden üretim başlatılamadı')
      const final = await pollLoop(data.jobId, 240)
      refreshCredits()
      if (final.status !== 'completed') setError(`${fid} yeniden üretilemedi`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yeniden üretim hatası')
    } finally {
      setRegenerating((p) => { const n = { ...p }; delete n[fid]; return n })
    }
  }

  const downloadPackage = async () => {
    if (!jobId) return
    setExporting(true)
    try {
      const res = await fetchWithAuth('/api/export', token, {
        method: 'POST',
        body: JSON.stringify({ jobId, raw: true }),
      })
      if (!res.ok) throw new Error('export')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${productName || 'trendyol'}-set.zip`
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
    setStatus('idle'); setJobId(null); setFrameUrls({}); setError(''); setRegenerating({})
  }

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

      <div className="mb-4">
        <h1 className="text-xl font-semibold text-ink tracking-tight">E-Ticaret Çekimi — Pazaryeri Seti <span className="text-ink-faint font-normal">(Trendyol uyumlu)</span></h1>
        <p className="text-ink-muted text-sm mt-0.5">Tek üründen 6 kareli, satışa hazır profesyonel ürün seti (ön, arka, yan, detay, model üzeri, ghost). Trendyol, Hepsiburada, Amazon ve diğer pazaryerlerine uygun.</p>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2.5 bg-danger/10 border border-danger/25 rounded-xl px-4 py-3">
          <AlertCircle size={14} className="text-danger shrink-0" />
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Sol — form */}
        <div className="w-full lg:w-[420px] shrink-0 bg-surface border border-line rounded-2xl p-5 space-y-4">
          <div className="space-y-3">
            <RoleUpload file={productFile} onFile={setProductFile} onClear={() => setProductFile(null)}
              title="Ürün görseli" hint="Korunacak ürün. Renk, logo, yazı ve desen birebir aynı kalır." badge="zorunlu" accent />
            <RoleUpload file={modelFile} onFile={setModelFile} onClear={() => setModelFile(null)}
              title="Model / poz referansı" hint="Model karelerinin (ön/arka) görünümü buradan alınır." badge="opsiyonel" />
            <RoleUpload file={sceneFile} onFile={setSceneFile} onClear={() => setSceneFile(null)}
              title="Stil / sahne referansı" hint="Model karelerinin ortam/ışığı buradan alınır. Ürün aynı kalır." badge="opsiyonel" />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-muted mb-1.5">Ürün adı <span className="text-danger">*</span></label>
            <input value={productName} onChange={(e) => setProductName(e.target.value)}
              className="w-full h-9 bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition"
              placeholder="örn. mavi kot ceket" />
          </div>

          {/* Stil */}
          <div>
            <label className="block text-sm font-medium text-ink-muted mb-1.5">Stil</label>
            <div className="grid grid-cols-4 gap-2">
              {STYLE_OPTIONS.map((s) => (
                <button key={s.id} onClick={() => setStyleType(s.id)}
                  className={cn('py-2 rounded-xl text-xs font-medium transition-colors', styleType === s.id ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kategori (kare planını belirler) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-ink-muted">Kategori</label>
              {category === 'auto' && (
                <span className="text-[10.5px] text-ink-faint">Plan: {CATEGORY_LABELS[effectiveCategory]}</span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {CATEGORY_OPTIONS.map((c) => (
                <button key={c.value} onClick={() => setCategory(c.value)} disabled={status === 'processing'}
                  className={cn('py-2 rounded-xl text-[10.5px] font-medium transition-colors disabled:opacity-60', category === c.value ? 'bg-brand text-white' : 'bg-elevated border border-line text-ink-muted hover:border-line-strong')}>
                  {c.label}
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-ink-faint mt-1 leading-snug">Kare planı kategoriye göre değişir (ör. ayakkabıda taban karesi). Otomatik: ürün adından tespit.</p>
          </div>

          {/* Kare seçimi */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-ink-muted">Kareler ({selected.length}/{FRAMES.length})</label>
              <button onClick={() => setSelected(selected.length === FRAMES.length ? [] : FRAMES.map((f) => f.id))}
                className="text-[11px] text-brand-hi hover:text-brand transition">
                {selected.length === FRAMES.length ? 'Hiçbiri' : 'Tümü'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FRAMES.map((f) => (
                <button key={f.id} onClick={() => toggleFrame(f.id)} disabled={status === 'processing'}
                  className={cn(
                    'text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors border disabled:opacity-60',
                    selected.includes(f.id) ? 'bg-brand/90 border-brand text-white' : 'bg-elevated border-line text-ink-muted hover:border-line-strong',
                  )}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gelişmiş mod (madde 2) — her zaman açık, düz bölüm (accordion değil) */}
          <div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-ink">
              <Sparkles size={14} className="text-brand" />
              Gelişmiş mod (prompt)
            </div>
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] text-ink-faint leading-snug">
                Her kareye eklenecek ek sanat yönetimi talimatı. Ürün, stil ve kare kompozisyonu korunur; bu metin ince ayar içindir. Set tutarlılığı (beyaz zemin, ışık/renk dengesi) sistem tarafından her zaman uygulanır.
              </p>
              <textarea value={extraPrompt} onChange={(e) => setExtraPrompt(e.target.value)}
                className="w-full bg-elevated border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-xl px-3 py-2 text-ink text-sm placeholder:text-ink-faint focus:outline-none transition resize-none"
                style={{ minHeight: 80, maxHeight: 140 }}
                placeholder="örn. sıcak altın saat ışığı, minimal kompozisyon" />
              <div className="flex justify-end">
                <PromptGeneratorButton productName={productName} hasReference={!!productFile}
                  currentPrompt={extraPrompt} onPromptGenerated={(p) => setExtraPrompt(p)} />
              </div>
            </div>
          </div>

          <button onClick={handleGenerate} disabled={loading || status === 'processing' || !productName.trim() || !productFile || selected.length === 0}
            className="w-full py-2.5 bg-brand hover:bg-brand-lo disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 text-sm">
            {loading || status === 'processing' ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Üretiliyor…</>
            ) : (
              <><ShoppingBag size={16} /> E-Ticaret Seti Üret <span className="text-warn text-xs ml-1">({cost} Kredi)</span></>
            )}
          </button>
        </div>

        {/* Sağ — çıktı */}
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
                    title="6 kareyi 01-ana.jpg…06-ghost.jpg sıralı zip olarak indir"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-ink-muted hover:text-ink transition-colors h-7 disabled:opacity-50">
                    <Download size={11} /> {exporting ? '...' : 'Pazaryeri paketini indir'}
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
                  <p className="text-sm text-ink-muted font-medium">Ürün görselini yükle, kareleri seç, seti üret</p>
                  <p className="text-xs text-ink-faint mt-1.5 max-w-sm leading-relaxed">Her kare 1200×1800 (pazaryeri 2:3 oranı), 4:4:4 yüksek kalite. Ürün birebir korunur.</p>
                </div>
              )}

              {(status === 'processing' || status === 'completed' || status === 'failed') && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {orderedSelected.map((f) => {
                    const url = frameUrls[nn(f.id)]
                    const isRegen = regenerating[f.id]
                    return (
                      <div key={f.id} className="space-y-1">
                        <div className="group relative aspect-[2/3] rounded-xl overflow-hidden bg-elevated border border-line">
                          {url ? (
                            <>
                              <ImageZoom src={url} alt={f.label} objectFit="cover" className="w-full h-full" onClick={() => openLightbox(f.id)} />
                              {isRegen && <div className="absolute inset-0 bg-black/60 flex items-center justify-center"><div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /></div>}
                              <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                                <a href={url} download={`${f.id}.jpg`} onClick={(e) => e.stopPropagation()}
                                  className="w-6 h-6 rounded-md bg-black/70 hover:bg-black/90 flex items-center justify-center" title="İndir"><Download size={11} className="text-white" /></a>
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
                          <p className="text-[10px] text-ink-faint truncate">{f.label}</p>
                          {url && status !== 'processing' && (
                            <button onClick={() => regenerateFrame(f.id)} disabled={isRegen}
                              title="Bu kareyi yeniden üret" className="shrink-0 text-ink-faint hover:text-brand-hi transition disabled:opacity-50">
                              <RefreshCw size={11} className={isRegen ? 'animate-spin' : ''} />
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
