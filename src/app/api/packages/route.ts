import { prisma } from '@/lib/prisma'

// Public: aktif kredi paketleri (fiyatlar DB'den). Landing + /pricing bunu kullanır.
export async function GET() {
  try {
    const packages = await prisma.creditPackage.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, credits: true, priceTRY: true, highlight: true },
    })
    return Response.json({ packages })
  } catch {
    return Response.json({ packages: [] }, { status: 200 })
  }
}
