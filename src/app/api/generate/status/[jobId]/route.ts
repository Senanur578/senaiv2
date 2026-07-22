import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isDatabaseUnavailable } from '@/lib/database'
import { getDevGenerationByJobId } from '@/lib/devStore'
import { resolveOutputUrl } from '@/lib/storage'

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ jobId: string }> }
) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { jobId } = await ctx.params

  const generation = await (async () => {
    try {
      return await prisma.generation.findUnique({ where: { jobId } })
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        return getDevGenerationByJobId(jobId)
      }
      throw error
    }
  })()

  if (!generation || generation.userId !== user.id) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  // Ham GCS storage path'lerini kullanıcıya imzalı (indirilebilir) URL olarak döndür.
  const signed = await Promise.all(
    (generation.outputUrls || []).map((p) => resolveOutputUrl(p).catch(() => null))
  )

  return Response.json({
    // generationId: kare revizesinde sürüm zinciri (parentGenerationId) için istemciye gerekli.
    generationId: generation.id,
    status: generation.status,
    outputUrls: signed.filter((u): u is string => Boolean(u)),
    errorMsg: generation.errorMsg,
  })
}
