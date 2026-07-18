import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

// Satın alma için fatura bilgilerini kaydet (mesafeli satış zorunlu alanları).
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(request)
    if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

    const body = (await request.json()) as {
      fullName?: string
      phone?: string
      address?: string
      city?: string
    }

    const fullName = (body.fullName || '').trim()
    const phone = (body.phone || '').trim()
    const address = (body.address || '').trim()
    const city = (body.city || '').trim()

    const missing = Object.entries({ fullName, phone, address, city })
      .filter(([, v]) => !v)
      .map(([k]) => k)
    if (missing.length) {
      return Response.json({ error: 'billing_incomplete', missing }, { status: 400 })
    }

    await prisma.user.update({
      where: { id: session.id },
      data: { fullName, phone, address, city } as any,
    })

    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: 'server_error' }, { status: 500 })
  }
}
