/**
 * KABUL KAPISI test fixture'ı — elde ürün fotoğrafı bulunmayan kategoriler için
 * referans görsel üretir (yalnızca test amaçlı; ürün akışının parçası DEĞİL).
 *
 * Kullanım: npx ts-node --project tsconfig.worker.json scripts/acceptance-fixture.ts
 */
import 'dotenv/config'
import path from 'path'
import fs from 'fs/promises'
import sharp from 'sharp'
import { generateWithNanaBanana } from '../src/lib/nanoBanana'

const OUT_DIR = path.join(process.cwd(), 'public', '.uploads-dev', 'fixtures')

const FIXTURES: { name: string; prompt: string }[] = [
  {
    name: 'canta-ref.jpg',
    prompt:
      'A single plain product photograph of one cognac-brown pebbled leather shoulder bag: '
      + 'structured trapeze shape, gold-tone rectangular twist clasp on the front flap, one adjustable '
      + 'shoulder strap, gold feet on the base, contrast tan stitching along the edges. '
      + 'Photographed straight from the front on a plain light grey studio background, soft even lighting, '
      + 'the whole bag inside the frame. Ordinary catalogue reference photo, no text, no watermark, no logo.',
  },
  // ADVERSARIAL — model kimlik referansındaki KIYAFET sızıntısı testi (kullanıcı bulgusu, SET 1).
  // Ürün = PEMBE elbise, YALNIZ ÖN (arka kare kasıtlı olarak referanslarda YOK).
  {
    name: 'pembe-elbise-on.jpg',
    prompt:
      'Flat product photograph of a plain PINK long-sleeve crew-neck jersey maxi dress with a thin self-tie '
      + 'drawstring at the waist, laid/standing facing the camera FRONT view only, on a pure white studio '
      + 'background, soft even lighting, the whole garment inside the frame. No person, no mannequin, no hanger. '
      + 'Ordinary e-commerce reference photo, no text, no watermark.',
  },
  // Kimlik referansı = aynı kişi ama FARKLI ürün + FARKLI renk (KIRMIZI elbise). Sızıntı olursa
  // arka kare kırmızı çıkar; fix tutuyorsa arka kare PEMBE (ürün referansından) çıkmalı.
  {
    name: 'model-kirmizi-ref.jpg',
    prompt:
      'Full-body studio fashion photograph of ONE woman with light-olive skin, dark brown hair pulled back '
      + 'into a sleek low bun with a long braid over one shoulder, wearing a plain RED long-sleeve maxi dress, '
      + 'standing facing the camera on a light grey studio background, soft even lighting. Photorealistic, '
      + 'natural skin texture. Ordinary catalogue photo, no text, no watermark.',
  },
  // SADIK REPRODÜKSİYON — ürün referansı da MODEL ÜZERİNDE (gerçek SET 1 koşulu). Kimlik referansıyla
  // BENZER görünüşlü model (koyu saç, örgü) → asıl sızıntıyı tetikleyen görsel benzerlik. Arka açı YOK.
  {
    name: 'pembe-model-on.jpg',
    prompt:
      'Full-body e-commerce catalogue photograph of ONE woman with light-olive skin, dark brown hair pulled back '
      + 'into a sleek low bun with a long braid over one shoulder, wearing a plain PINK long-sleeve jersey maxi dress '
      + 'with a thin self-tie drawstring at the waist, standing straight and facing the camera, FRONT view, full body, '
      + 'on a pure white studio background, soft even lighting. Photorealistic, natural skin texture. No text, no watermark.',
  },
  {
    name: 'pembe-model-yan.jpg',
    prompt:
      'Full-body e-commerce catalogue photograph of the SAME woman with light-olive skin, dark brown hair in a low bun '
      + 'with a long braid, wearing the same plain PINK long-sleeve jersey maxi dress with a thin self-tie drawstring at '
      + 'the waist, body rotated 45 degrees to the camera showing the side profile, full body, on a pure white studio '
      + 'background, soft even lighting. Photorealistic, natural skin texture. No text, no watermark.',
  },
]

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  // only= ile virgüllü isim listesi; verilmezse mevcut olmayanlar üretilir (var olanı ezme).
  const only = process.argv.find((a) => a.startsWith('only='))?.slice(5).split(',').filter(Boolean)
  for (const f of FIXTURES) {
    if (only && !only.includes(f.name)) continue
    if (!only) {
      const exists = await fs.access(path.join(OUT_DIR, f.name)).then(() => true).catch(() => false)
      if (exists) { console.log(`· ${f.name} zaten var, atlandı`); continue }
    }
    const { buffer } = await generateWithNanaBanana({
      prompt: f.prompt, aspectRatio: '3:4', imageSize: '1K', temperature: 0.6,
    })
    const jpeg = await sharp(buffer).jpeg({ quality: 92 }).toBuffer()
    const out = path.join(OUT_DIR, f.name)
    await fs.writeFile(out, jpeg)
    console.log(`✓ ${out} (${Math.round(jpeg.length / 1024)} KB)`)
  }
}

main().catch((err) => { console.error(err); process.exit(1) })
