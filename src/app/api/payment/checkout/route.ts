import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { paymentsEnabled, checkoutFormInitialize } from '@/lib/payments'

export const runtime = 'nodejs'

const BILLING_FIELDS = ['fullName', 'phone', 'address', 'city'] as const

function clientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0]!.trim()
  return request.headers.get('x-real-ip') || '85.34.78.112'
}

export async function POST(request: NextRequest) {
  // Bayrak kapalıysa entegrasyon tamamen devre dışı.
  if (!paymentsEnabled()) {
    return Response.json({ error: 'payments_disabled' }, { status: 503 })
  }
  try {
    const session = await getServerSession(request)
    if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

    const { packageId, contractAccepted } = (await request.json()) as {
      packageId?: string
      contractAccepted?: boolean
    }

    // Mesafeli satış onayı zorunlu.
    if (!contractAccepted) {
      return Response.json({ error: 'contract_not_accepted' }, { status: 400 })
    }

    const pkg = packageId
      ? await prisma.creditPackage.findUnique({ where: { id: packageId } })
      : null
    if (!pkg || !pkg.isActive) {
      return Response.json({ error: 'package_not_found' }, { status: 404 })
    }

    // Fatura bilgisi kontrolü (mesafeli satış için zorunlu). iyzico çağrısından ÖNCE.
    const user = await prisma.user.findUnique({ where: { id: session.id } })
    const missing = BILLING_FIELDS.filter((k) => !((user as any)?.[k] as string | null)?.trim())
    if (missing.length) {
      return Response.json({ error: 'billing_incomplete', missing }, { status: 400 })
    }

    const price = (pkg.priceTRY / 100).toFixed(2)
    const buyerSnapshot = {
      fullName: user!.fullName,
      email: user!.email,
      phone: user!.phone,
      address: user!.address,
      city: user!.city,
    }

    const purchase = await prisma.purchase.create({
      data: {
        userId: user!.id,
        packageId: pkg.id,
        credits: pkg.credits,
        amountTRY: pkg.priceTRY,
        contractAcceptedAt: new Date(),
        buyerSnapshot,
      },
    })

    const [firstName, ...rest] = (user!.fullName || user!.name || 'Musteri').trim().split(' ')
    const lastName = rest.join(' ') || firstName

    const iyzicoReq = {
      locale: 'tr',
      conversationId: purchase.id,
      price,
      paidPrice: price,
      currency: 'TRY',
      basketId: purchase.id,
      paymentGroup: 'PRODUCT',
      callbackUrl: 'https://posemod.com/api/payment/callback',
      enabledInstallments: [1],
      buyer: {
        id: user!.id,
        name: firstName,
        surname: lastName,
        gsmNumber: user!.phone || '+905000000000',
        email: user!.email,
        identityNumber: '11111111111',
        registrationAddress: user!.address,
        ip: clientIp(request),
        city: user!.city,
        country: 'Turkey',
      },
      shippingAddress: {
        contactName: user!.fullName || user!.name || 'Musteri',
        city: user!.city,
        country: 'Turkey',
        address: user!.address,
      },
      billingAddress: {
        contactName: user!.fullName || user!.name || 'Musteri',
        city: user!.city,
        country: 'Turkey',
        address: user!.address,
      },
      basketItems: [
        {
          id: pkg.id,
          name: `${pkg.name} — ${pkg.credits} kredi`,
          category1: 'Kredi Paketi',
          itemType: 'VIRTUAL',
          price,
        },
      ],
    }

    const form = await checkoutFormInitialize(iyzicoReq)
    if (form.status !== 'success') {
      await prisma.purchase.update({ where: { id: purchase.id }, data: { status: 'FAILED' } })
      console.error('[payment/checkout] iyzico init failed', purchase.id, form.errorMessage)
      return Response.json({ error: 'iyzico_init_failed', detail: form.errorMessage ?? null }, { status: 502 })
    }

    await prisma.purchase.update({
      where: { id: purchase.id },
      data: { iyzicoToken: form.token, conversationId: purchase.id },
    })
    console.log('[payment/checkout] initialized', purchase.id)

    return Response.json({
      token: form.token,
      checkoutFormContent: form.checkoutFormContent,
      paymentPageUrl: form.paymentPageUrl,
    })
  } catch (e) {
    const err = e as Error & { code?: string }
    if (err.code === 'iyzico_keys_missing') {
      return Response.json({ error: 'payments_misconfigured' }, { status: 503 })
    }
    console.error('[payment/checkout] error', err.message)
    return Response.json({ error: 'server_error' }, { status: 500 })
  }
}
