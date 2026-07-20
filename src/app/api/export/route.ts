import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getStorage } from '@/lib/storage'
import { getErrorStatus, getPublicErrorMessage } from '@/lib/serverError'
import sharp from 'sharp'
import JSZip from 'jszip'

// Dışa aktarma boyutları (madde 11). fit:'contain' + beyaz pad → ürün asla kırpılmaz.
const EXPORT_PRESETS: Record<string, { w: number; h: number; label: string }> = {
  trendyol: { w: 1200, h: 1800, label: 'trendyol' },
  instagram_post: { w: 1080, h: 1080, label: 'instagram-kare' },
  story: { w: 1080, h: 1920, label: 'story-reels' },
  web_banner: { w: 1920, h: 600, label: 'web-banner' },
  product: { w: 1000, h: 1000, label: 'urun-detay' },
}

export async function POST(request: NextRequest) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { generationId, jobId, formats, raw } = await request.json() as {
      generationId?: string
      jobId?: string
      formats?: string[]
      // raw:true → kareleri boyutlandırmadan, orijinal adıyla (01-ana.jpg…06-ghost.jpg) sıralı paketle (Trendyol seti).
      raw?: boolean
    }

    const gen = generationId
      ? await prisma.generation.findUnique({ where: { id: generationId } })
      : jobId ? await prisma.generation.findUnique({ where: { jobId } }) : null
    if (!gen || gen.userId !== user.id) return Response.json({ error: 'Görsel bulunamadı' }, { status: 404 })
    if (!gen.outputUrls || gen.outputUrls.length === 0) return Response.json({ error: 'Çıktı görseli yok' }, { status: 400 })

    const zip = new JSZip()
    const storage = getStorage()

    if (raw) {
      // Trendyol paketi: kareleri orijinal adıyla, boyutlandırmadan, sıralı ekle.
      const sorted = [...gen.outputUrls].sort((a, b) => {
        const an = a.split('/').pop() || a
        const bn = b.split('/').pop() || b
        return an.localeCompare(bn)
      })
      let added = 0
      for (const storagePath of sorted) {
        let src: Buffer
        try {
          src = await storage.downloadObject(storagePath)
        } catch {
          continue
        }
        const baseName = storagePath.split('/').pop() || `kare-${added + 1}.jpg`
        zip.file(baseName, src)
        added++
      }
      if (added === 0) return Response.json({ error: 'Paketlenecek kare bulunamadı' }, { status: 400 })
    } else {
      const presetIds = (formats && formats.length ? formats : Object.keys(EXPORT_PRESETS)).filter((f) => EXPORT_PRESETS[f])
      if (presetIds.length === 0) return Response.json({ error: 'Geçerli format seçilmedi' }, { status: 400 })

      for (let gi = 0; gi < gen.outputUrls.length; gi++) {
        const storagePath = gen.outputUrls[gi]
        let src: Buffer
        try {
          src = await storage.downloadObject(storagePath)
        } catch {
          continue // erişilemeyen kareyi atla
        }
        const baseName = storagePath.split('/').pop()?.replace(/\.[a-z]+$/i, '') || `gorsel-${gi + 1}`
        for (const pid of presetIds) {
          const p = EXPORT_PRESETS[pid]!
          const out = await sharp(src)
            .resize(p.w, p.h, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
            .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
            .toBuffer()
          zip.file(`${p.label}/${baseName}-${p.w}x${p.h}.jpg`, out)
        }
      }
    }

    const zipBuf = await zip.generateAsync({ type: 'nodebuffer' })
    return new Response(new Uint8Array(zipBuf), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="posemod-${gen.jobId}.zip"`,
      },
    })
  } catch (error) {
    return Response.json(
      { error: getPublicErrorMessage(error, 'Dışa aktarma başarısız') },
      { status: getErrorStatus(error) }
    )
  }
}
