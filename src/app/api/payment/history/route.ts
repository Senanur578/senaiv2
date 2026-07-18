import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

// Kullanıcının satın alma geçmişi (Krediler sayfası tablosu).
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(request)
    if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

    const rows = await prisma.purchase.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { CreditPackage: { select: { name: true } } },
    })

    const purchases = rows.map((p) => ({
      id: p.id,
      packageName: p.CreditPackage?.name ?? '—',
      credits: p.credits,
      amountTRY: p.amountTRY,
      status: p.status,
      createdAt: p.createdAt,
      paidAt: p.paidAt,
    }))

    return Response.json({ purchases })
  } catch {
    return Response.json({ purchases: [] }, { status: 200 })
  }
}
