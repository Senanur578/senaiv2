import { prisma } from '@/lib/prisma'
import { paymentsEnabled } from '@/lib/payments'

// Public: aktif kredi paketleri (fiyatlar DB'den) + ödeme bayrağı. Landing + /pricing bunu kullanır.
export async function GET() {
  try {
    const packages = await prisma.creditPackage.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, credits: true, priceTRY: true, highlight: true },
    })
    return Response.json({ packages, paymentsEnabled: paymentsEnabled() })
  } catch {
    return Response.json({ packages: [], paymentsEnabled: paymentsEnabled() }, { status: 200 })
  }
}
