'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Upload, Trash2, Download, ImageIcon, AlertCircle } from 'lucide-react'
import { fetchWithAuth } from '@/lib/fetchWithAuth'
import { toVertexCompatibleDataUrl } from '@/lib/browserImage'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, Spinner } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'

export default function RemoveBgPage() {
  const { token, refreshCredits } = useAuth()
  const { t } = useLanguage()
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'failed'>('idle')
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [showCreditModal, setShowCreditModal] = useState(false)
  const pollRef = useRef<NodeJS.Timeout | null>(null)

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) setFile(accepted[0])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  })

  const handleGenerate = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const base64 = await toVertexCompatibleDataUrl(file)
      const res = await fetchWithAuth('/api/generate', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'remove_bg',
          productName: file.name.replace(/\.[^.]+$/, ''),
          quality: '1k',
          inputUrls: [base64],
        }),
      })
      const data = await res.json()
      if (res.status === 402) {
        setShowCreditModal(true)
        return
      }
      if (!res.ok) throw new Error(data.error ?? t.common.error)
      setJobId(data.jobId)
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
        const data = await res.json()
        if (data.status === 'completed') {
          setStatus('completed')
          setOutputUrl(data.outputUrls[0] ?? null)
          refreshCredits()
          clearInterval(pollRef.current!)
        } else if (data.status === 'failed') {
          setStatus('failed')
          setError(data.errorMsg ?? t.common.error)
          refreshCredits()
          clearInterval(pollRef.current!)
        }
      }
    }, 3000)
    return () => clearInterval(pollRef.current!)
  }, [jobId, status, token, refreshCredits, t])

  const reset = () => {
    setFile(null)
    setStatus('idle')
    setJobId(null)
    setOutputUrl(null)
    setError('')
  }

  return (
    <div className="max-w-2xl mx-auto">
      {showCreditModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="bg-overlay p-8 max-w-sm w-full text-center shadow-[var(--shadow-pop)]">
            <div className="w-14 h-14 rounded-2xl bg-warn/12 border border-warn/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={26} className="text-warn" />
            </div>
            <h3 className="text-ink font-bold text-lg mb-2 tracking-tight">{t.credits.insufficient}</h3>
            <p className="text-ink-muted text-sm mb-6">{t.credits.insufficientDesc}</p>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowCreditModal(false)} className="flex-1">
                {t.common.cancel}
              </Button>
              <Button onClick={() => router.push('/pricing')} className="flex-1">
                {t.credits.buyButton}
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-ink tracking-tight">{t.studio.removeBg.title}</h1>
        {status === 'completed' && outputUrl && (
          <a
            href={outputUrl}
            download
            className="inline-flex items-center gap-1.5 bg-elevated border border-line hover:border-line-strong text-ink text-sm px-4 py-2 rounded-xl transition"
          >
            <Download size={14} /> {t.common.download}
          </a>
        )}
      </div>
      <p className="text-ink-muted text-sm mb-6">{t.studio.removeBg.subtitle}</p>

      {error && status !== 'failed' && (
        <div className="mb-6 bg-danger/10 border border-danger/20 rounded-xl px-4 py-3">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        {!file ? (
          <div
            {...getRootProps()}
            className={cn(
              'border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition',
              isDragActive ? 'border-brand bg-brand/12' : 'border-line hover:border-brand/50',
            )}
          >
            <input {...getInputProps()} />
            <div className="w-14 h-14 rounded-2xl bg-elevated border border-line flex items-center justify-center mx-auto mb-4">
              <Upload size={26} className="text-ink-faint" />
            </div>
            <p className="text-ink-muted">{t.studio.removeBg.uploadHint}</p>
            <p className="text-ink-faint text-sm mt-1">{t.studio.removeBg.maxSize}</p>
          </div>
        ) : (
          <Card className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <img src={URL.createObjectURL(file)} alt="" className="w-20 h-20 object-cover rounded-xl border border-line" />
              <div className="flex-1">
                <p className="text-ink text-sm font-medium">{file.name}</p>
                <p className="text-ink-faint text-xs mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button onClick={() => { setFile(null); setStatus('idle') }} className="text-ink-faint hover:text-ink transition">
                <Trash2 size={16} />
              </button>
            </div>
            <Button
              onClick={handleGenerate}
              disabled={loading || status === 'processing'}
              loading={loading || status === 'processing'}
              className="w-full"
              size="lg"
            >
              {loading || status === 'processing' ? t.common.loading : t.studio.removeBg.processButton}
            </Button>
          </Card>
        )}

        {status === 'processing' && (
          <Card className="p-8 flex flex-col items-center">
            <Spinner size={40} className="mb-3" />
            <p className="text-ink-muted text-sm">{t.studio.removeBg.processing}</p>
          </Card>
        )}

        {status === 'completed' && outputUrl && (
          <Card className="p-6">
            <p className="text-ink font-medium mb-4">{t.studio.removeBg.resultTitle}</p>
            <div className="relative group inline-block w-full">
              <img src={outputUrl} alt={t.studio.removeBg.resultTitle} className="w-full rounded-xl max-h-96 object-contain bg-elevated border border-line" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition rounded-xl flex items-center justify-center">
                <a href={outputUrl} download className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl transition">
                  <Download size={16} /> {t.common.download}
                </a>
              </div>
            </div>
            <Button variant="secondary" onClick={reset} className="w-full mt-4">
              {t.studio.removeBg.newImage}
            </Button>
          </Card>
        )}

        {status === 'failed' && (
          <div className="bg-danger/10 border border-danger/20 rounded-2xl p-6 text-center">
            <p className="text-danger font-medium mb-1">{t.studio.mannequin.failed}</p>
            <p className="text-ink-faint text-sm mb-4">{error}</p>
            <button onClick={reset} className="text-brand-hi hover:text-brand-hi/80 text-sm">{t.studio.mannequin.tryAgain}</button>
          </div>
        )}

        {status === 'idle' && !file && (
          <EmptyState icon={ImageIcon} title={t.studio.removeBg.emptyState} />
        )}
      </div>
    </div>
  )
}
