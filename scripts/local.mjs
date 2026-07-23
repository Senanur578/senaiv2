#!/usr/bin/env node
/**
 * `npm run local` — LOCAL_MODE tek komut (web + in-process worker aynı Next
 * process'inde). İki MacBook ortak Neon + ortak GCS kullanır.
 *
 * Bu betik:
 *  1. origin/main ile yerel arasında fark varsa TERMİNALE uyarı yazar (engellemez).
 *  2. LOCAL_MODE + NEXT_PUBLIC_LOCAL_MODE bayraklarını zorla açar.
 *  3. `next dev` başlatır. Üretim işleri Cloud Tasks yerine bu process içinde
 *     çalışır (bkz. src/lib/queue.ts → src/worker/runner.ts).
 *
 * Gerekli ayarlar .env.local dosyasından gelir (DATABASE_URL=Neon, GCS bucket'ları,
 * Vertex proje/lokasyon). Bkz. README "İki Mac Kurulumu".
 */
import { spawn, execSync } from 'node:child_process'

function gitFreshnessCheck() {
  try {
    execSync('git fetch origin main --quiet', { stdio: 'ignore', timeout: 8000 })
    const behind = execSync('git rev-list --count HEAD..origin/main', {
      encoding: 'utf8',
      timeout: 5000,
    }).trim()
    if (behind && behind !== '0') {
      console.log(
        `\n\x1b[33m⚠  Yeni sürüm var: origin/main ${behind} commit önde. ` +
          `Kullanmadan önce 'git pull' önerilir.\x1b[0m\n`,
      )
    } else {
      console.log('\x1b[2m✓ Sürüm güncel (origin/main).\x1b[0m')
    }
  } catch {
    // Ağ yok / git yok / remote erişilemez → sessizce geç (engelleme yok).
  }
}

gitFreshnessCheck()

console.log('\x1b[35m▶ LOCAL_MODE başlatılıyor (web + in-process üretim)…\x1b[0m')

const child = spawn('npx', ['next', 'dev'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    LOCAL_MODE: 'true',
    NEXT_PUBLIC_LOCAL_MODE: 'true',
  },
})

child.on('exit', (code) => process.exit(code ?? 0))
process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))
