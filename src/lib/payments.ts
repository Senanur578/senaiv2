import { prisma } from './prisma'

// Ödeme özelliği bayrağı. Anahtar/entegrasyon hazır ama canlıda kapalı olabilir.
export function paymentsEnabled(): boolean {
  return process.env.PAYMENTS_ENABLED === 'true'
}

export function iyzicoBaseUrl(): string {
  return process.env.IYZICO_BASE_URL || 'https://sandbox-api.iyzipay.com'
}

// Lazy init — anahtar yoksa uygulama ÇÖKMEZ; yalnızca gerçek ödeme çağrısında kontrol edilir.
let _client: any = null
async function getClient(): Promise<any> {
  const apiKey = process.env.IYZICO_API_KEY
  const secretKey = process.env.IYZICO_SECRET_KEY
  if (!apiKey || !secretKey) {
    const err = new Error('iyzico_keys_missing') as Error & { code?: string }
    err.code = 'iyzico_keys_missing'
    throw err
  }
  if (_client) return _client
  const mod: any = await import('iyzipay')
  const Iyzipay = mod.default ?? mod
  _client = new Iyzipay({ apiKey, secretKey, uri: iyzicoBaseUrl() })
  return _client
}

export async function checkoutFormInitialize(req: any): Promise<any> {
  const client = await getClient()
  return new Promise((resolve, reject) => {
    client.checkoutFormInitialize.create(req, (err: any, result: any) => (err ? reject(err) : resolve(result)))
  })
}

export async function checkoutFormRetrieve(token: string): Promise<any> {
  const client = await getClient()
  return new Promise((resolve, reject) => {
    client.checkoutForm.retrieve({ locale: 'tr', token }, (err: any, result: any) => (err ? reject(err) : resolve(result)))
  })
}

// Ödeme başarılı olduğunda Purchase'ı PAID yapar ve krediyi TEK KEZ yükler.
// IDEMPOTENT: aynı satın alma ikinci kez gelirse (status zaten PAID) kredi tekrar eklenmez.
export async function fulfillPurchase(
  purchaseId: string,
  paymentId?: string,
): Promise<'fulfilled' | 'already' | 'notfound'> {
  return prisma.$transaction(async (tx) => {
    // Sadece PENDING → PAID geçişi kredi ekler; ikinci çağrıda count=0.
    const upd = await tx.purchase.updateMany({
      where: { id: purchaseId, status: 'PENDING' },
      data: { status: 'PAID', paidAt: new Date(), iyzicoPaymentId: paymentId ?? null },
    })
    if (upd.count === 0) {
      const existing = await tx.purchase.findUnique({ where: { id: purchaseId } })
      return existing ? 'already' : 'notfound'
    }
    const purchase = await tx.purchase.findUnique({ where: { id: purchaseId } })
    if (!purchase) return 'notfound'
    await tx.user.update({ where: { id: purchase.userId }, data: { credits: { increment: purchase.credits } } })
    await tx.creditTransaction.create({
      data: { userId: purchase.userId, amount: purchase.credits, type: 'purchase', reference: purchase.id },
    })
    return 'fulfilled'
  })
}
