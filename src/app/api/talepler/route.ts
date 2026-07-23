// LOCAL_MODE talep görünümü API'si. /iletisim formundan gelen ContactRequest
// kayıtlarını (ortak Neon) listeler ve okundu işaretini günceller.
// Yalnız LOCAL_MODE'da erişilebilir; kamu (posemod-web) dağıtımında 404.
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isLocalMode } from '@/lib/localMode'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!isLocalMode()) return new NextResponse('not found', { status: 404 })
  const items = await prisma.contactRequest.findMany({
    orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
    take: 500,
  })
  const unread = await prisma.contactRequest.count({ where: { isRead: false } })
  return NextResponse.json({ items, unread })
}

export async function PATCH(request: Request) {
  if (!isLocalMode()) return new NextResponse('not found', { status: 404 })
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }
  const id = typeof body?.id === 'string' ? body.id : ''
  if (!id) return NextResponse.json({ error: 'id gerekli' }, { status: 400 })
  const isRead = body?.isRead !== false // varsayılan: okundu işaretle
  const updated = await prisma.contactRequest.update({
    where: { id },
    data: { isRead },
  })
  return NextResponse.json({ ok: true, item: updated })
}
