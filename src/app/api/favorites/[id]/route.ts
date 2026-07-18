import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isDatabaseUnavailable } from '@/lib/database'
import { getErrorStatus, getPublicErrorMessage } from '@/lib/serverError'

// Madde 27 — favori sil (yalnız sahibi).
export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { id } = await ctx.params
    await prisma.favoriteSetting.deleteMany({ where: { id, userId: user.id } })
    return Response.json({ ok: true })
  } catch (error) {
    if (isDatabaseUnavailable(error)) return Response.json({ ok: true })
    return Response.json({ error: getPublicErrorMessage(error, 'Silinemedi') }, { status: getErrorStatus(error) })
  }
}
