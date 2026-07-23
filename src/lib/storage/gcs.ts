// NOT: bu dosya bilinçli olarak üst-seviye import KULLANMAZ (storage/index.ts onu
// `require('./gcs')` ile yükler; üst-seviye ESM import'u constructor interop'unu bozar).
// LOCAL_MODE için process.env doğrudan okunur.
function localModeOn(): boolean {
  return process.env.LOCAL_MODE === 'true';
}

const PREVIEWS_BUCKET = process.env.GCS_BUCKET_PREVIEWS ?? process.env.GCS_BUCKET_NAME ?? '';
const FINALS_BUCKET = process.env.GCS_BUCKET_FINALS ?? process.env.GCS_BUCKET_NAME ?? '';
function getGCSClient() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Storage } = require('@google-cloud/storage');
  return new Storage();
}

// LOCAL_MODE proxy: `gcloud auth application-default login` (kullanıcı kimliği)
// V4 imzalı URL üretemez (client_email yok). Bu yüzden lokal modda görseller
// uygulama üzerinden proxy edilir (okuma imza gerektirmez). Bkz. /api/local/image.
function localProxyUrl(which: 'finals' | 'previews', storagePath: string) {
  return `/api/local/image?b=${which}&p=${encodeURIComponent(storagePath)}`;
}

/** Proxy route için: istenen bucket'tan ham bayt oku (imza gerektirmez). */
export async function readObjectFromBucket(
  which: 'finals' | 'previews',
  storagePath: string,
): Promise<Buffer> {
  const bucket = which === 'previews' ? PREVIEWS_BUCKET : FINALS_BUCKET;
  if (!bucket) throw new Error(`GCS bucket tanımlı değil: ${which}`);
  const { Storage } = require('@google-cloud/storage'); // eslint-disable-line @typescript-eslint/no-require-imports
  const [buf] = await new Storage().bucket(bucket).file(storagePath).download();
  return buf;
}
export class GCSStorageAdapter {
  private client: any;
  constructor() {
    this.client = getGCSClient();
  }
  async uploadFinal(storagePath: string, buffer: Buffer) {
    if (!FINALS_BUCKET)
      throw new Error('GCS_BUCKET_FINALS is not set');
    await this.client.bucket(FINALS_BUCKET).file(storagePath).save(buffer, {
      contentType: 'image/jpeg',
      resumable: false,
    });
  }
  async uploadPreview(storagePath: string, buffer: Buffer) {
    if (!PREVIEWS_BUCKET)
      throw new Error('GCS_BUCKET_PREVIEWS is not set');
    await this.client.bucket(PREVIEWS_BUCKET).file(storagePath).save(buffer, {
      contentType: 'image/jpeg',
      resumable: false,
    });
  }
  async downloadObject(storagePath: string) {
    if (!FINALS_BUCKET)
      throw new Error('GCS_BUCKET_FINALS is not set');
    const [buf] = await this.client.bucket(FINALS_BUCKET).file(storagePath).download();
    return buf;
  }
  async getSignedDownloadUrl(storagePath: string, expiresInSec = 3600) {
    if (localModeOn()) return localProxyUrl('finals', storagePath);
    const [url] = await this.client
      .bucket(FINALS_BUCKET)
      .file(storagePath)
      .getSignedUrl({
      action: 'read',
      version: 'v4',
      expires: Date.now() + expiresInSec * 1000,
    });
    return url;
  }
  getPreviewPublicUrl(storagePath: string) {
    if (localModeOn()) return localProxyUrl('previews', storagePath);
    return `https://storage.googleapis.com/${PREVIEWS_BUCKET}/${storagePath}`;
  }
  async deleteFile(storagePath: string) {
    await this.client.bucket(PREVIEWS_BUCKET).file(storagePath).delete().catch(() => { });
    await this.client.bucket(FINALS_BUCKET).file(storagePath).delete().catch(() => { });
  }
}
