export interface StorageAdapter {
  uploadFinal(storagePath: string, buffer: Buffer): Promise<void>;
  uploadPreview(storagePath: string, buffer: Buffer): Promise<void>;
  downloadObject(storagePath: string): Promise<Buffer>;
  getSignedDownloadUrl(storagePath: string, expiresInSec?: number): Promise<string>;
  getPreviewPublicUrl(storagePath: string): string;
  deleteFile(storagePath: string): Promise<void>;
}

let _instance: StorageAdapter | null = null;
export function getStorage(): StorageAdapter {
  if (_instance)
    return _instance;
  // LOCAL_MODE: iki Mac ortak GCS bucket'ını kullanır (lokal disk driver YAZMAZ).
  if (process.env.NODE_ENV === 'production' || process.env.LOCAL_MODE === 'true') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { GCSStorageAdapter } = require('./gcs');
    _instance = new GCSStorageAdapter();
  }
  else {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { LocalStorageAdapter } = require('./local');
    _instance = new LocalStorageAdapter();
  }
  return _instance as StorageAdapter;
}
/**
 * Resolves a stored path to a frontend-usable URL.
 * Storage path format: `${userId}/${generationId}/pose-${n}.jpg`.
 * Returns null for legacy paths (those that start with `/`).
 */
export async function resolveOutputUrl(storagePath: string | null | undefined): Promise<string | null> {
  if (!storagePath)
    return null;
  if (storagePath.startsWith('/'))
    return null; // legacy local path, no longer accessible
  return getStorage().getSignedDownloadUrl(storagePath);
}
