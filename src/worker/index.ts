import 'dotenv/config'
import http from 'http'
import { processQuickSet } from './processors/quickSet'
import { processQuickSetRevision } from './processors/quickSetRevision'
import { processMannequinSet } from './processors/mannequinSet'
import { processMannequin } from './processors/mannequin'
import { processTrendyolSet } from './processors/trendyolSet'
import { prisma } from '@/lib/prisma'
import { refundCredits } from '@/lib/credits'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration } from '@/lib/devStore'
import { hydrateTaskImages } from '@/lib/taskImages'
import fs from 'fs'

// Cloud Tasks push consumer: Cloud Tasks bu servise `POST /tasks/process` ile
// { name, data } gönderir; ilgili processor çalışır. BullMQ/Redis KULLANILMAZ.
const LOG_FILE = '/tmp/worker.log'
const PORT = Number(process.env.PORT) || 8080
const MAX_BODY = 8 * 1024 * 1024 // 8 MB (referans görseller base64)

function log(msg: string) {
  const line = `[${new Date().toISOString()}] ${msg}\n`
  try { process.stdout.write(line) } catch {}
  try { fs.appendFileSync(LOG_FILE, line) } catch {}
}

// Cloud Tasks teslimi "en az bir kez"dir: aynı görev (retry / ağ kopması) iki kez
// gelebilir. İşi yalnızca 'pending' → 'processing' geçişini kazanan teslim üstlenir;
// ikinci teslim hiçbir şey üretmeden 200 döner. Çift üretim = çift Vertex maliyeti.
// Çökme sonrası 'processing'te asılı kalan işler STALE_MS sonra yeniden alınabilir
// (normal iş dispatch deadline'ından — 15 dk — çok önce biter).
const STALE_MS = 30 * 60 * 1000

async function claimJob(jobId: string): Promise<boolean> {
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

async function markFailed(jobId: string, errorMsg: string) {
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
async function processTask(name: string, data: any) {
  const job = { name, data, id: data?.jobId }
  if (name === 'quick_set') return processQuickSet(job)
  if (name === 'quick_set_revision') return processQuickSetRevision(job)
  if (name === 'mannequin_set') return processMannequinSet(job)
  if (name === 'mannequin') return processMannequin(job)
  if (name === 'trendyol_set') return processTrendyolSet(job)
  if (name === 'ecommerce') return processQuickSet(job)
  throw new Error(`Bilinmeyen iş tipi: ${name}`)
}

function readBody(req: any): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    let size = 0
    req.on('data', (chunk: any) => {
      size += chunk.length
      if (size > MAX_BODY) { reject(new Error('payload too large')); req.destroy() }
      else body += chunk
    })
    req.on('end', () => resolve(body))
    req.on('error', reject)
  })
}

const server = http.createServer(async (req: any, res: any) => {
  // Sağlık kontrolü (Cloud Run startup probe + GET /)
  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('Worker is running\n')
    return
  }

  if (req.method === 'POST' && (req.url === '/tasks/process' || req.url === '/')) {
    let payload: any
    try {
      payload = JSON.parse(await readBody(req))
    } catch (e: any) {
      log(`Bad task payload: ${e?.message ?? e}`)
      res.writeHead(400, { 'Content-Type': 'text/plain' })
      res.end('bad request')
      return
    }

    const name: string = payload?.name
    const rawData: any = payload?.data ?? {}
    const jobId: string | undefined = rawData?.jobId
    log(`Task received: ${name} — jobId: ${jobId}`)

    // Idempotency: bu görevi daha önce başka bir teslim üstlendiyse tekrar üretme.
    if (jobId && !(await claimJob(jobId).catch(() => true))) {
      log(`Task ${jobId} (${name}) zaten üstlenilmiş — atlanıyor (idempotent)`)
      res.writeHead(200, { 'Content-Type': 'text/plain' })
      res.end('duplicate-skipped')
      return
    }

    try {
      // Referans görselleri GCS'ten geri yükle (payload'da yalnız yol taşınıyor —
      // Cloud Tasks 1 MB limiti). Eski, base64 gömülü payload'lar aynen geçer.
      const data = await hydrateTaskImages(rawData)
      await processTask(name, data)
      log(`Task ${jobId} (${name}) completed`)
      res.writeHead(200, { 'Content-Type': 'text/plain' })
      res.end('done')
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err)
      log(`Task ${jobId} (${name}) failed: ${msg}`)
      if (jobId) {
        await markFailed(jobId, msg).catch((e: any) => log(`markFailed error: ${e?.message ?? e}`))
        if (rawData?.userId && rawData?.creditCost) {
          await refundCredits(rawData.userId, rawData.creditCost, jobId).catch((e: any) => log(`refund error: ${e?.message ?? e}`))
        }
      }
      // 200: hata ele alındı (markFailed + refund yapıldı) — Cloud Tasks yeniden
      // DENEMESİN; aksi halde çift iade + tekrar üretim olur. (İdempotent retry
      // ileride eklenebilir; queue maxAttempts=1 ile başlıyoruz.)
      res.writeHead(200, { 'Content-Type': 'text/plain' })
      res.end('handled-failure')
    }
    return
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' })
  res.end('not found')
})

server.listen(PORT, () => log(`Worker HTTP server listening on port ${PORT} (Cloud Tasks push consumer)`))

process.on('uncaughtException', (err) => log(`Uncaught exception: ${err.message}`))
process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.message : String(reason)
  log(`Unhandled rejection: ${msg}`)
})
process.on('SIGTERM', () => { log('SIGTERM received — shutting down'); server.close(() => process.exit(0)) })
process.on('SIGINT', () => { log('SIGINT received — shutting down'); server.close(() => process.exit(0)) })
