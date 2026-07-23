// Üretim çekirdeği: iş sahiplenme (idempotent claim), hata işaretleme ve
// processor yönlendirme. HTTP sunucusu YOK — hem Cloud Tasks worker'ı
// (src/worker/index.ts) hem de LOCAL_MODE in-process üretici (lib/queue.ts)
// buradan import eder. Bu dosyayı import etmek yan etki (server.listen) yaratmaz.
import { processQuickSet } from './processors/quickSet'
import { processQuickSetRevision } from './processors/quickSetRevision'
import { processMannequinSet } from './processors/mannequinSet'
import { processMannequin } from './processors/mannequin'
import { processTrendyolSet } from './processors/trendyolSet'
import { prisma } from '@/lib/prisma'
import { refundCredits } from '@/lib/credits'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration } from '@/lib/devStore'

// Teslimat "en az bir kez"dir: aynı iş iki kez gelebilir (Cloud Tasks retry
// ya da iki Mac aynı anda). İşi yalnız 'pending' → 'processing' geçişini kazanan
// üstlenir; ikinci teslim üretmeden döner. Çökme sonrası 'processing'te asılı
// kalan işler STALE_MS sonra yeniden alınabilir.
const STALE_MS = 30 * 60 * 1000

export async function claimJob(jobId: string): Promise<boolean> {
  try {
    const claimed = await prisma.generation.updateMany({
      where: { jobId, status: 'pending' },
      data: { status: 'processing' },
    })
    if (claimed.count > 0) return true

    const stale = await prisma.generation.updateMany({
      where: { jobId, status: 'processing', createdAt: { lt: new Date(Date.now() - STALE_MS) } },
      data: { status: 'processing' },
    })
    return stale.count > 0
  } catch (error) {
    if (isDatabaseUnavailable(error)) return true // dev-store yolu: eski davranış
    throw error
  }
}

export async function markFailed(jobId: string, errorMsg: string) {
  try {
    await prisma.generation.update({
      where: { jobId },
      data: { status: 'failed', errorMsg },
    })
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      await updateDevGeneration(jobId, (generation) => ({
        ...generation,
        status: 'failed',
        errorMsg,
      })).catch(() => {})
      return
    }
    throw error
  }
}

// İş adına göre ilgili processor'a yönlendir. Processor'lar bullmq Job benzeri
// { name, data } bekliyor (job.data, job.name kullanıyorlar).
export async function processTask(name: string, data: any) {
  const job = { name, data, id: data?.jobId }
  if (name === 'quick_set') return processQuickSet(job)
  if (name === 'quick_set_revision') return processQuickSetRevision(job)
  if (name === 'mannequin_set') return processMannequinSet(job)
  if (name === 'mannequin') return processMannequin(job)
  if (name === 'trendyol_set') return processTrendyolSet(job)
  if (name === 'ecommerce') return processQuickSet(job)
  throw new Error(`Bilinmeyen iş tipi: ${name}`)
}

/**
 * LOCAL_MODE in-process üretim. Cloud Tasks HTTP hop'u yerine işi bu process
 * içinde çalıştırır. Fire-and-forget: enqueue eden istek (POST /api/generate)
 * bloklanmaz; UI durum sorgusuyla (status) ilerlemeyi izler.
 * Referans görseller inline (base64) taşınır — offload/hydrate yoktur.
 * İdempotent claim korunur: iki Mac aynı işi ÜRETMEZ.
 */
export function runLocalTask(name: string, data: any): void {
  const jobId: string | undefined = data?.jobId
  void (async () => {
    try {
      if (jobId && !(await claimJob(jobId).catch(() => true))) {
        // eslint-disable-next-line no-console
        console.log(`[LOCAL_MODE] iş zaten üstlenilmiş — atlanıyor: ${jobId}`)
        return
      }
      await processTask(name, data)
      // eslint-disable-next-line no-console
      console.log(`[LOCAL_MODE] iş tamamlandı: ${name} ${jobId ?? ''}`)
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err)
      // eslint-disable-next-line no-console
      console.error(`[LOCAL_MODE] iş hatası: ${name} ${jobId ?? ''} — ${msg}`)
      if (jobId) {
        await markFailed(jobId, msg).catch(() => {})
        if (data?.userId && data?.creditCost) {
          // Kredi bypass olduğundan iade no-op; yine de tutarlılık için çağrılır.
          await refundCredits(data.userId, data.creditCost, jobId).catch(() => {})
        }
      }
    }
  })()
}
