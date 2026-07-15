const PREVIEWS_BUCKET = process.env.GCS_BUCKET_PREVIEWS ?? process.env.GCS_BUCKET_NAME ?? '';
const FINALS_BUCKET = process.env.GCS_BUCKET_FINALS ?? process.env.GCS_BUCKET_NAME ?? '';
function getGCSClient() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Storage } = require('@google-cloud/storage');
  return new Storage();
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
    return `https://storage.googleapis.com/${PREVIEWS_BUCKET}/${storagePath}`;
  }
  async deleteFile(storagePath: string) {
    await this.client.bucket(PREVIEWS_BUCKET).file(storagePath).delete().catch(() => { });
    await this.client.bucket(FINALS_BUCKET).file(storagePath).delete().catch(() => { });
  }
}
