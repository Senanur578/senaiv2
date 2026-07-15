import promises from 'fs/promises';
import path from 'path';
const ROOT = path.join(process.cwd(), 'public', '.uploads-dev');
async function ensureDir(dir: string) {
  await promises.mkdir(dir, { recursive: true });
}
export class LocalStorageAdapter {
  async uploadFinal(storagePath: string, buffer: Buffer) {
    const full = path.join(ROOT, 'finals', storagePath);
    await ensureDir(path.dirname(full));
    await promises.writeFile(full, buffer);
  }
  async uploadPreview(storagePath: string, buffer: Buffer) {
    const full = path.join(ROOT, 'previews', storagePath);
    await ensureDir(path.dirname(full));
    await promises.writeFile(full, buffer);
  }
  async downloadObject(storagePath: string) {
    return promises.readFile(path.join(ROOT, 'finals', storagePath));
  }
  async getSignedDownloadUrl(storagePath: string, _expiresInSec?: number) {
    return `/.uploads-dev/finals/${storagePath}`;
  }
  getPreviewPublicUrl(storagePath: string) {
    return `/.uploads-dev/previews/${storagePath}`;
  }
  async deleteFile(storagePath: string) {
    await promises.unlink(path.join(ROOT, 'finals', storagePath)).catch(() => { });
    await promises.unlink(path.join(ROOT, 'previews', storagePath)).catch(() => { });
  }
}
