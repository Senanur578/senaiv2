/**
 * LOCAL_MODE — iki MacBook'ta ortak veri (Neon) + ortak depolama (GCS) ile
 * lokal üretim modu. Kamu sitesi (posemod-web) bu bayrak KAPALI çalışır.
 *
 * Açıkken:
 *  - AUTH bypass: tek yerel kullanıcı otomatik giriş.
 *  - KREDİ bypass: düşüm loglanır ama engellemez (bkz. lib/credits.ts).
 *  - KUYRUK: Cloud Tasks yerine in-process üretim (bkz. lib/queue.ts).
 *  - DEPOLAMA: GCS aynen kalır; imzalı URL yerine proxy (bkz. lib/storage).
 *  - Günlük görsel tavanı DB üzerinden korunur (iki cihaz TOPLAMI).
 */
import type { User } from '@prisma/client'
import { prisma } from './prisma'

export function isLocalMode(): boolean {
  return process.env.LOCAL_MODE === 'true'
}

export const LOCAL_USER_ID = 'local-user'
export const LOCAL_USER_EMAIL = 'local@posemod.local'
export const LOCAL_USER_NAME = 'Yerel Kullanıcı'

/** Konsola LOCAL_MODE etiketiyle bilgi logu (yalnız lokal modda). */
export function localLog(msg: string): void {
  if (isLocalMode()) {
    // eslint-disable-next-line no-console
    console.log(`[LOCAL_MODE] ${msg}`)
  }
}

// Ortak Neon veritabanında tek bir yerel kullanıcı satırı garanti et (FK'ler için).
let _ensured: Promise<User> | null = null

export function ensureLocalUser(): Promise<User> {
  if (!_ensured) {
    _ensured = prisma.user
      .upsert({
        where: { id: LOCAL_USER_ID },
        update: {},
        create: {
          id: LOCAL_USER_ID,
          email: LOCAL_USER_EMAIL,
          name: LOCAL_USER_NAME,
          fullName: LOCAL_USER_NAME,
          role: 'USER',
          credits: 0,
          plan: 'local',
          isActive: true,
          emailVerified: true,
        },
      })
      .catch((err) => {
        _ensured = null
        throw err
      })
  }
  return _ensured
}

/** İstemci (tarayıcı) için yerel oturum kullanıcısı — AuthContext tohumlar. */
export const LOCAL_CLIENT_USER = {
  id: LOCAL_USER_ID,
  name: LOCAL_USER_NAME,
  email: LOCAL_USER_EMAIL,
  credits: 999999,
}
