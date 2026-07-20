import { NextRequest } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { requireAdmin } from '@/lib/auth/guards'
import { prisma } from '@/lib/prisma'
import { getErrorStatus, getPublicErrorMessage } from '@/lib/serverError'
import {
  estimateVertexUsd, PRIMARY_IMAGE_MODEL, USD_TRY, TL_PER_CREDIT,
  VERTEX_IMAGE_USD, usdToTry, creditsToTry,
} from '@/lib/costs'

// Sunucu-sunucu erişim köprüsü: posemod-admin paneli bu endpoint'i ADMIN_API_TOKEN (Secret Manager)
// ile çağırır. Token VEYA User.role=ADMIN — ikisi de geçerli (rol guard'ı kaldırılmadı).
function hasValidApiToken(request: NextRequest): boolean {
  const expected = process.env.ADMIN_API_TOKEN
  if (!expected || expected.length < 16) return false // token yapılandırılmamışsa köprü kapalı
  const got = request.headers.get('x-admin-api-token') ?? ''
  const a = Buffer.from(got)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  try { return timingSafeEqual(a, b) } catch { return false }
}

// Admin maliyet özeti (JSON): gün/hafta bazında üretim adedi + tahmini Vertex maliyeti + kredi geliri.
// costEstimate alanı dolu olan kayıtlar onu kullanır; eski/boş kayıtlar için model+kalite+görsel
// sayısından anlık tahmin yapılır (geriye dönük uyumlu). posemod-admin "Maliyet" sekmesi bunu okur.
// Kullanım: GET /api/admin/costs?bucket=day|week&since=YYYY-MM-DD  (admin rolü VEYA x-admin-api-token)
export async function GET(request: NextRequest) {
  try {
    // Token yoksa admin rolü şart; token geçerliyse rol guard'ı atlanır (sunucu-sunucu).
    if (!hasValidApiToken(request)) {
      await requireAdmin(request)
    }
    const url = new URL(request.url)
    const bucket = url.searchParams.get('bucket') === 'week' ? 'week' : 'day'
    const sinceParam = url.searchParams.get('since')
    const since = sinceParam && !isNaN(Date.parse(sinceParam))
      ? new Date(sinceParam)
      : new Date(Date.now() - 30 * 864e5) // varsayılan son 30 gün

    const gens = await prisma.generation.findMany({
      where: { createdAt: { gte: since }, status: 'completed' },
      select: {
        createdAt: true, type: true, quality: true, model: true,
        outputUrls: true, creditCost: true, costEstimate: true,
      },
    })

    // ISO gün (YYYY-MM-DD) veya ISO hafta (YYYY-Www) kova anahtarı.
    const keyOf = (d: Date): string => {
      if (bucket === 'day') return d.toISOString().slice(0, 10)
      const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
      const day = (t.getUTCDay() + 6) % 7 // Pazartesi = 0
      t.setUTCDate(t.getUTCDate() - day + 3) // haftanın perşembesi
      const week1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4))
      const wk = 1 + Math.round(((t.getTime() - week1.getTime()) / 864e5 - 3 + ((week1.getUTCDay() + 6) % 7)) / 7)
      return `${t.getUTCFullYear()}-W${String(wk).padStart(2, '0')}`
    }

    type Row = { period: string; gens: number; images: number; costUsd: number; creditRevenue: number }
    const map = new Map<string, Row>()
    let totGens = 0, totImages = 0, totUsd = 0, totCredits = 0
    let estimated = 0 // costEstimate boş olup anlık hesaplanan kayıt sayısı

    for (const g of gens) {
      const images = Array.isArray(g.outputUrls) ? g.outputUrls.length : 0
      let costUsd = g.costEstimate ?? null
      if (costUsd == null) {
        costUsd = estimateVertexUsd(g.model ?? PRIMARY_IMAGE_MODEL, g.quality, images)
        estimated++
      }
      const k = keyOf(g.createdAt)
      const r = map.get(k) ?? { period: k, gens: 0, images: 0, costUsd: 0, creditRevenue: 0 }
      r.gens += 1; r.images += images; r.costUsd += costUsd; r.creditRevenue += g.creditCost
      map.set(k, r)
      totGens += 1; totImages += images; totUsd += costUsd; totCredits += g.creditCost
    }

    const buckets = [...map.values()]
      .sort((a, b) => a.period < b.period ? 1 : -1) // en yeni önce
      .map((r) => ({
        period: r.period,
        gens: r.gens,
        images: r.images,
        costUsd: Math.round(r.costUsd * 10000) / 10000,
        costTry: usdToTry(r.costUsd),
        creditRevenue: Math.round(r.creditRevenue * 100) / 100,
        revenueTry: creditsToTry(r.creditRevenue),
        marginTry: Math.round((creditsToTry(r.creditRevenue) - usdToTry(r.costUsd)) * 100) / 100,
      }))

    return Response.json({
      bucket,
      since: since.toISOString(),
      unitPrices: { model: PRIMARY_IMAGE_MODEL, usdPerImage: VERTEX_IMAGE_USD, usdTry: USD_TRY, tlPerCredit: TL_PER_CREDIT },
      totals: {
        gens: totGens,
        images: totImages,
        costUsd: Math.round(totUsd * 10000) / 10000,
        costTry: usdToTry(totUsd),
        creditRevenue: Math.round(totCredits * 100) / 100,
        revenueTry: creditsToTry(totCredits),
        marginTry: Math.round((creditsToTry(totCredits) - usdToTry(totUsd)) * 100) / 100,
        onTheFlyEstimated: estimated, // costEstimate alanı boş olup anlık hesaplanan kayıt sayısı
      },
      buckets,
    })
  } catch (error) {
    // AppError (UnauthorizedError 401 / ForbiddenError 403) statusCode'unu koru; diğerleri getErrorStatus'a düşer.
    const appStatus = (error as { statusCode?: number })?.statusCode
    const status = appStatus ?? getErrorStatus(error)
    const message = appStatus
      ? (error as Error).message // yetki hatası mesajı (401/403) doğrudan
      : getPublicErrorMessage(error, 'Maliyet özeti alınamadı')
    return Response.json({ error: message }, { status })
  }
}
