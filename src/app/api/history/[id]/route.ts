import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isDatabaseUnavailable } from '@/lib/database'
import { getErrorStatus, getPublicErrorMessage } from '@/lib/serverError'
import { getStorage } from '@/lib/storage'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getServerSession(request)
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const generation = await prisma.generation.findUnique({ where: { id } })
    if (!generation) return Response.json({ error: 'Not found' }, { status: 404 })
    if (generation.userId !== user.id) return Response.json({ error: 'Forbidden' }, { status: 403 })

    // Üretilen görselleri GCS'ten sil (artık diskte tutulmuyor).
    for (const storagePath of generation.outputUrls || []) {
      try {
        await getStorage().deleteFile(storagePath)
      } catch {
        // Eksik/erişilemeyen nesneleri yok say
      }
    }

    await prisma.generation.delete({ where: { id } })

    return Response.json({ success: true })
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return Response.json({ success: true })
    }
    return Response.json(
      { error: getPublicErrorMessage(error, 'Silme işlemi başarısız') },
      { status: getErrorStatus(error) }
    )
  }
}
