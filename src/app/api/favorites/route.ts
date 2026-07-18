import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isDatabaseUnavailable } from '@/lib/database'
import { getErrorStatus, getPublicErrorMessage } from '@/lib/serverError'

// Madde 27 — favori üretim ayarları (kullanıcıya bağlı, cihazlar arası). Ödeme/kredi ile ilgisi yok.
export async function GET(request: NextRequest) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const favorites = await prisma.favoriteSetting.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    })
    return Response.json({ favorites })
  } catch (error) {
    if (isDatabaseUnavailable(error)) return Response.json({ favorites: [] })
    return Response.json({ error: getPublicErrorMessage(error, 'Favoriler yüklenemedi') }, { status: getErrorStatus(error) })
  }
}

export async function POST(request: NextRequest) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await request.json() as {
      name?: string; style?: string; background?: string; quality?: string
      format?: string; shotType?: string; customWidth?: number; customHeight?: number; prompt?: string
    }
    const name = (body.name ?? '').trim()
    if (!name) return Response.json({ error: 'İsim gerekli' }, { status: 400 })

    const count = await prisma.favoriteSetting.count({ where: { userId: user.id } })
    if (count >= 50) return Response.json({ error: 'Favori limiti (50) doldu' }, { status: 400 })

    const favorite = await prisma.favoriteSetting.create({
      data: {
        userId: user.id,
        name: name.slice(0, 60),
        style: body.style ?? 'marketplace',
        background: body.background ?? 'white',
        quality: body.quality ?? '1k',
        format: body.format ?? 'trendyol',
        shotType: body.shotType === 'flatlay' ? 'flatlay' : 'normal',
        customWidth: Number(body.customWidth) || 1200,
        customHeight: Number(body.customHeight) || 1800,
        prompt: (body.prompt ?? '').slice(0, 2000),
      },
    })
    return Response.json({ favorite })
  } catch (error) {
    if (isDatabaseUnavailable(error)) return Response.json({ error: 'Veritabanı kullanılamıyor' }, { status: 503 })
    return Response.json({ error: getPublicErrorMessage(error, 'Favori kaydedilemedi') }, { status: getErrorStatus(error) })
  }
}
