// LOCAL_MODE görsel proxy: ortak GCS bucket'larından (finals/previews) ham baytı
// uygulama üzerinden servis eder. `gcloud auth application-default login` kullanıcı
// kimliği V4 imzalı URL üretemediğinden imzalı URL yerine bu proxy kullanılır.
// Okuma imza gerektirmez (yalnız storage.objects.get izni). Kamu (posemod-web)
// dağıtımında LOCAL_MODE kapalı olduğundan bu route 404 döner.
import { NextResponse } from 'next/server'
import { isLocalMode } from '@/lib/localMode'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!isLocalMode()) {
    return new NextResponse('not found', { status: 404 })
  }

  const url = new URL(request.url)
  const which = url.searchParams.get('b') === 'previews' ? 'previews' : 'finals'
  const path = url.searchParams.get('p')
  if (!path) return new NextResponse('missing path', { status: 400 })

  // Yol doğrulama: yalnız bucket-içi göreli yollar (path traversal / mutlak yok).
  if (path.startsWith('/') || path.includes('..')) {
    return new NextResponse('bad path', { status: 400 })
  }

  try {
    const { readObjectFromBucket } = await import('@/lib/storage/gcs')
    const buf = await readObjectFromBucket(which, path)
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type': path.endsWith('.png') ? 'image/png' : 'image/jpeg',
        'Cache-Control': 'private, max-age=300',
      },
    })
  } catch (err: any) {
    const msg = err instanceof Error ? err.message : String(err)
    // eslint-disable-next-line no-console
    console.error(`[LOCAL_MODE] görsel proxy hatası (${which}/${path}): ${msg}`)
    return new NextResponse('not found', { status: 404 })
  }
}
