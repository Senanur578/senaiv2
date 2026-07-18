import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { paymentsEnabled, checkoutFormRetrieve, fulfillPurchase } from '@/lib/payments'

export const runtime = 'nodejs'

const BASE = 'https://posemod.com'

// iyzico ödeme sonrası buraya form-post yapar. Sonuç MUTLAKA sunucuda doğrulanır.
export async function POST(request: NextRequest) {
  if (!paymentsEnabled()) {
    return Response.json({ error: 'payments_disabled' }, { status: 503 })
  }
  try {
    const form = await request.formData()
    const token = String(form.get('token') || '')
    if (!token) return Response.redirect(`${BASE}/payment/failed`, 303)

    // Sunucu tarafı doğrulama — client'a asla güvenilmez.
    const result = await checkoutFormRetrieve(token)
    const purchase = await prisma.purchase.findFirst({ where: { iyzicoToken: token } })
    if (!purchase) {
      console.error('[payment/callback] purchase not found for token')
      return Response.redirect(`${BASE}/payment/failed`, 303)
    }

    const success = result?.status === 'success' && result?.paymentStatus === 'SUCCESS'
    if (success) {
      const outcome = await fulfillPurchase(purchase.id, result.paymentId)
      console.log('[payment/callback] success', purchase.id, 'outcome=', outcome)
      return Response.redirect(`${BASE}/payment/success`, 303)
    }

    await prisma.purchase.updateMany({ where: { id: purchase.id, status: 'PENDING' }, data: { status: 'FAILED' } })
    console.log('[payment/callback] not successful', purchase.id, result?.errorMessage ?? result?.paymentStatus)
    return Response.redirect(`${BASE}/payment/failed`, 303)
  } catch (e) {
    console.error('[payment/callback] error', (e as Error).message)
    return Response.redirect(`${BASE}/payment/failed`, 303)
  }
}
