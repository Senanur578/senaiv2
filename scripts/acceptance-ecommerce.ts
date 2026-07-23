/**
 * KABUL KAPISI koşucusu (Bölüm G) — e-ticaret çekimi setlerini gerçek üretimle çalıştırır.
 *
 * Cloud Tasks/DB olmadan, worker processor'ı doğrudan çağırır: prompt derleyicisi, akıllı
 * ürün referansı eşleme, model kimliği zinciri ve depolama yolları canlı akışın aynısıdır.
 * Çıktılar: public/.uploads-dev/finals/<userId>/<jobId>/NN-slug.jpg
 *
 * Kullanım:  npx ts-node --project tsconfig.worker.json scripts/acceptance-ecommerce.ts set1
 */
import 'dotenv/config'
import path from 'path'
import fs from 'fs/promises'
import sharp from 'sharp'
import { createDevGeneration } from '../src/lib/devStore'
import { processTrendyolSet } from '../src/worker/processors/trendyolSet'
import type { ProductLabel } from '../src/lib/framePlans'
import type { ModelSpec } from '../src/lib/modelSpec'

process.env.SKIP_CREDIT_CHECK = 'true'

const DL = path.join(process.env.HOME || '', 'Downloads')
const USER_ID = 'acceptance-user'

async function toBase64(file: string): Promise<string> {
  const buf = await fs.readFile(file)
  const jpeg = await sharp(buf).jpeg({ quality: 92 }).toBuffer()
  return jpeg.toString('base64')
}

interface SetDef {
  id: string
  productName: string
  category: string
  products: { file: string; label: ProductLabel }[]
  modelRef?: string
  modelSpec?: ModelSpec
  styleType?: string
}

const SETS: Record<string, SetDef> = {
  // SET 1 — Giyim + model REFERANSLI + 2 ürün görseli (ön + yan; elde arka fotoğrafı yok, bkz. rapor)
  set1: {
    id: 'set1-giyim-modelref',
    productName: 'pembe uzun kollu bağcıklı elbise',
    category: 'GIYIM',
    products: [
      { file: path.join(DL, 'ChatGPT Image 22 Tem 2026 20_29_37.png'), label: 'ON' },
      { file: path.join(DL, 'ChatGPT Image 22 Tem 2026 20_36_36.png'), label: 'YAN' },
    ],
    modelRef: path.join(DL, 'WhatsApp Image 2026-07-22 at 20.17.50 (3).jpeg'),
  },
  // SET 2 — Giyim referanssız + model TARİFİ (kadın, 25-35, sarışın uzun saç, açık ten)
  set2: {
    id: 'set2-giyim-tarif',
    productName: 'beyaz halter yaka mini elbise',
    category: 'GIYIM',
    products: [{ file: path.join(DL, '07760111251-e1.jpg'), label: 'ON' }],
    modelSpec: { gender: 'FEMALE', age: '25-35', hairColor: 'BLONDE', hairLength: 'LONG', skinTone: 'FAIR', build: 'STANDARD' },
  },
  // SET 3 — Ayakkabı (tek ürün görseli)
  set3: {
    id: 'set3-ayakkabi',
    productName: 'bej hasır işlemeli topuklu ayakkabı',
    category: 'AYAKKABI',
    products: [{ file: path.join(DL, 'WhatsApp Image 2026-07-22 at 20.20.36.jpeg'), label: 'ON' }],
  },
  // SET 5 — Referans hijyeni: mağaza çekimi (askıda, kahverengi askı etiketi + mağaza zemini).
  // Beklenen: etiket, askı ve mağaza arka planı çıktıda YOK; ürün birebir aynı.
  set5: {
    id: 'set5-etiket-hijyen',
    productName: 'pembe uzun kollu bağcıklı elbise',
    category: 'GIYIM',
    products: [{ file: path.join(DL, 'WhatsApp Image 2026-07-22 at 20.17.50 (2).jpeg'), label: 'ON' }],
  },
  // SET 4 (şartname) — Çanta. Elde çanta ürün fotoğrafı bulunmadığı için referans,
  // scripts/acceptance-fixture.ts ile üretilen sentetik stüdyo çekimidir (yalnız test fixture'ı).
  set6: {
    id: 'set6-canta',
    productName: 'taba rengi deri omuz çantası',
    category: 'CANTA',
    products: [{ file: path.join(process.cwd(), 'public', '.uploads-dev', 'fixtures', 'canta-ref.jpg'), label: 'ON' }],
  },
  // ADVERSARIAL — kimlik referansındaki KIYAFET sızıntısı (kullanıcı bulgusu). Ürün = PEMBE elbise
  // (yalnız ÖN; arka referansta YOK), kimlik referansı = KIRMIZI elbiseli kişi. Fixture'lar
  // scripts/acceptance-fixture.ts ile üretilir. Beklenen: arka kare PEMBE (ürün), asla kırmızı değil.
  setleak: {
    id: 'setleak-kiyafet-sizinti',
    productName: 'pembe uzun kollu bağcıklı elbise',
    category: 'GIYIM',
    // Ürün referansları MODEL ÜZERİNDE (ön + yan), arka YOK — gerçek SET 1 koşulu.
    products: [
      { file: path.join(process.cwd(), 'public', '.uploads-dev', 'fixtures', 'pembe-model-on.jpg'), label: 'ON' },
      { file: path.join(process.cwd(), 'public', '.uploads-dev', 'fixtures', 'pembe-model-yan.jpg'), label: 'YAN' },
    ],
    modelRef: path.join(process.cwd(), 'public', '.uploads-dev', 'fixtures', 'model-kirmizi-ref.jpg'),
  },
  // İç giyim (ghost form; canlı model YOK) — ek kapsam
  set4: {
    id: 'set4-ic-giyim',
    productName: 'saks mavi büstiyer bikini takımı',
    category: 'IC_GIYIM',
    products: [{ file: path.join(DL, '1_org_zoom (1).webp'), label: 'ON' }],
  },
}

async function run(setKey: string, opts: { frames?: string[]; storageJobId?: string; revision?: string; tag?: string } = {}) {
  const def = SETS[setKey]
  if (!def) throw new Error(`Bilinmeyen set: ${setKey}`)

  // tag= → aynı seti bağımsız bir klasöre koşar (tekrarlanabilirlik testi; eski kanıt korunur).
  const baseId = opts.tag ? `${def.id}-${opts.tag}` : def.id
  const jobId = opts.revision ? `${baseId}-rev-${opts.frames?.[0] ?? 'x'}` : baseId
  const referenceImagesBase64 = await Promise.all(def.products.map((p) => toBase64(p.file)))
  const modelRefBase64 = def.modelRef ? await toBase64(def.modelRef) : undefined

  await createDevGeneration({
    userId: USER_ID, jobId, type: 'trendyol_set', creditCost: 1.2,
    productName: def.productName, prompt: null, quality: '1k', inputUrls: [],
    mannequinId: null, outputUrls: [], status: 'pending', negPrompt: null, errorMsg: null,
  } as any)

  const started = Date.now()
  await processTrendyolSet({
    name: 'trendyol_set',
    data: {
      jobId, userId: USER_ID, productName: def.productName, quality: '1k', creditCost: 1.2,
      referenceImagesBase64,
      productLabels: def.products.map((p) => p.label),
      modelRefBase64,
      modelSpec: def.modelSpec,
      category: def.category,
      styleType: def.styleType ?? 'marketplace',
      selectedFrames: opts.frames,
      storageJobId: opts.storageJobId,
      revisionInstruction: opts.revision,
    },
  })
  const dir = path.join(process.cwd(), 'public', '.uploads-dev', 'finals', USER_ID, opts.storageJobId ?? jobId)
  const files = await fs.readdir(dir).catch(() => [])
  console.log(`\n▸ ${setKey} bitti (${Math.round((Date.now() - started) / 1000)} sn) → ${dir}`)
  console.log(files.sort().join('\n'))
}

const [, , setKey, ...rest] = process.argv
const flags = Object.fromEntries(rest.map((r) => r.split('=') as [string, string]))
run(setKey, {
  frames: flags.frames ? flags.frames.split(',') : undefined,
  storageJobId: flags.storageJobId,
  revision: flags.revision,
  tag: flags.tag,
}).catch((err) => { console.error(err); process.exit(1) })
