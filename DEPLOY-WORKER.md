# posemod-worker — kaynak-tabanlı build & deploy runbook

Canonical kaynak: bu repo, `canonical-reconstruction` dalı. Canlı hedef: `posemod-worker:1f98c85-fix5`
ile **işlevsel eşdeğer** (derlenmiş çıktı 29/32 birebir + 3 işlevsel-0). Worker: `node dist-worker/worker/index.js`.

## Tek komut: build (gate'ler + image + push)
```bash
SHA=$(git rev-parse --short HEAD)
gcloud builds submit --project marjinx-sena --region us-central1 \
  --config cloudbuild.worker.yaml --substitutions=_SHA=$SHA
```
Gate'ler (biri fail ederse image ÜRETİLMEZ):
1. `npm ci`
2. `prisma generate`
3. **tsc --noEmit** (worker+lib) — hatasız olmalı
4. **prisma drift** — `prisma db pull --print` ile canlı DB karşılaştırması; **drift varsa DUR**
5. docker build (`Dockerfile.worker`) + push → `posemod-worker:<sha>`

## Deploy (env/secret/kaynak korunur)
```bash
# Önce mevcut revizyonu kaydet (rollback için):
gcloud run services describe posemod-worker --project marjinx-sena --region us-central1 \
  --format="value(status.latestReadyRevisionName, spec.template.spec.containers[0].image)"

gcloud run services update posemod-worker --project marjinx-sena --region us-central1 \
  --image us-central1-docker.pkg.dev/marjinx-sena/posemod/posemod-worker:$SHA
```

## Rollback (tek komut)
```bash
gcloud run services update-traffic posemod-worker --project marjinx-sena --region us-central1 \
  --to-revisions=<ESKI_REVIZYON>=100
```

## Deploy sonrası doğrulama
```bash
# Worker açılışı (hatasız "listening for jobs" + health check 8080):
gcloud logging read 'resource.type="cloud_run_revision" AND resource.labels.service_name="posemod-worker" AND resource.labels.revision_name="<YENI_REVIZYON>"' \
  --project marjinx-sena --limit 20 --format="value(textPayload)" --order asc
```
Canlı test üretiminde loglarda beklenen (fix5 davranışı):
`imageConfig: {...}` · model `Nano Banana Pro / gemini-3-pro-image` · `Resized to WxH (jpeg quality: 95, chroma: 4:4:4, sharpen: 0.8, mode: mozjpeg, size: N KB)`

## Yerel build (isteğe bağlı)
```bash
npm ci && npm run build:worker   # prisma generate + tsc + tsc-alias -> dist-worker/{config,lib,worker}
npm run start:worker             # node dist-worker/worker/index.js
```

## ⚠️ Kritik tuzaklar (bu hattı kurarken çözülenler — tekrar etmesin)
- **Hedef fix5'tir, fix4/lowrisk-4 değil.** Registry tag'leri fix1→fix5; canlı = fix5. lowrisk-4 deploy edilmemiş bir daldı.
- **Prisma şema drift'i:** nisan24 şeması 4 model içeriyordu; canlı DB 13 model + UserRole enum (`20250423_production_ready` migration). `prisma db pull` ile giderildi. Client eksik şemadan üretilirse `prisma.notification/activityLog/userSession` runtime'da undefined → worker çöker. **Drift gate bunu yakalar.**
- **incremental/tsbuildinfo:** `tsconfig.json` `incremental:true` + stale `*.tsbuildinfo` upload'a girince container'da tsc **partial emit** yapar (13/32 dosya, `@/` importlar çözülmez). Çözüm: `tsconfig.worker.json` `incremental:false` + `.gcloudignore`/`.dockerignore` `*.tsbuildinfo`.
- **Prod deps:** worker `@google-cloud/storage` + `dotenv` (prod) gerektirir — devDep'te kalırsa `--omit=dev` ile prune edilip çöker.
- **tsconfig.worker.json scope:** yalnızca `src/{config,lib,worker}` derlenir (web `src/app` hariç) → `dist-worker/{config,lib,worker}` (canlı yapı), tsc web hatalarına takılmaz.

## Kurtarılan modüller (kaynağı hiçbir repoda yoktu, canlı JS'ten TS'e)
config/env, lib/{logger, monitoring, activity, notifications, session, rate-limit, watermark,
errors, api-response, auth/guards}, lib/storage/{index, gcs, local} — hepsi canlı fix5 ile 0 fark.
